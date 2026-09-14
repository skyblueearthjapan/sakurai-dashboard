const BASE = '/api';

const KEY_STORAGE = 'sd_access_key';

export function getStoredKey() {
  try { return localStorage.getItem(KEY_STORAGE) || null; } catch { return null; }
}

function storeKey(key) {
  try { localStorage.setItem(KEY_STORAGE, key); } catch { /* プライベートモード等。Cookie だけで動く */ }
}

async function jsonOrThrow(res) {
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`${res.status} ${res.statusText}: ${t}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

/**
 * API 共通のリクエスト。
 *
 * 本命の認証は HttpOnly Cookie（`sd_key`）で、これは SSE も含め自動で付く。
 * X-App-Key はその保険。Cookie が落ちた・ブロックされた端末でも、
 * localStorage のキーで通常の API だけは動き続ける。
 */
function req(path, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  const key = getStoredKey();
  if (key) headers['X-App-Key'] = key;
  return fetch(`${BASE}${path}`, { ...opts, headers, credentials: 'same-origin' }).then(jsonOrThrow);
}

const jsonBody = (method, body) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

/** 配布リンクのキーを長期 Cookie に引き換える。成功したら localStorage にも残す。 */
export async function submitAccessKey(key) {
  const res = await fetch(`${BASE}/key`, {
    ...jsonBody('POST', { key }),
    credentials: 'same-origin',
  }).then(jsonOrThrow);
  storeKey(key);
  return res;
}

/** 現在のセッションが有効か確かめる。無効なら throw。 */
export function fetchMe() {
  return req('/me');
}

export const api = {
  listStaff: () => req('/staff'),

  createStaff: (payload) => req('/staff', jsonBody('POST', payload)),

  patchStaff: (id, patch) => req(`/staff/${id}`, jsonBody('PATCH', patch)),

  deleteStaff: (id) => req(`/staff/${id}`, { method: 'DELETE' }),

  addAttachment: (id, payload) => req(`/staff/${id}/attachments`, jsonBody('POST', payload)),

  removeAttachment: (staffId, attachId) =>
    req(`/staff/${staffId}/attachments/${attachId}`, { method: 'DELETE' }),

  addEvent: (staffId, payload) => req(`/staff/${staffId}/events`, jsonBody('POST', payload)),

  removeEvent: (staffId, eventId) =>
    req(`/staff/${staffId}/events/${eventId}`, { method: 'DELETE' }),

  reset: () => req('/reset', { method: 'POST' }),

  listAccessEmails: () => req('/access-emails'),

  addAccessEmail: (email) => req('/access-emails', jsonBody('POST', { email })),

  removeAccessEmail: (email) =>
    req(`/access-emails/${encodeURIComponent(email)}`, { method: 'DELETE' }),
};

const RECONNECT_DELAY_MS = 3000;

/**
 * 所在情報のリアルタイム受信。切断に強い作りにしてある。
 *
 * ブラウザ標準の EventSource は自動再接続するが、再接続時のレスポンスが
 * text/event-stream でないと「恒久的な失敗」として二度と繋ぎに行かない。
 * API コンテナの再起動中は nginx が 502 を HTML で返すため、まさにこれを踏む。
 * つまり放置すると、デプロイした瞬間に開いている全ダッシュボードが
 * 更新を受け取らなくなり、しかも時計だけ動くので生きているように見える。
 * そこで CLOSED を検知したら自分で張り直す。
 *
 * また、切れている間の更新は誰も届けてくれない（サーバは購読キューを捨てる）。
 * サーバは接続のたびに hello を送るので、2 回目以降の hello ＝ 再接続とみなして
 * 全件取り直す。
 */
export function openEventStream({ onUpdated, onCreated, onDeleted, onReset, onResync }) {
  let es = null;
  let timer = null;
  let stopped = false;
  let everConnected = false;

  const scheduleReconnect = () => {
    if (stopped || timer) return;
    timer = setTimeout(() => {
      timer = null;
      if (stopped) return;
      try { es?.close(); } catch { /* noop */ }
      connect();
    }, RECONNECT_DELAY_MS);
  };

  const connect = () => {
    es = new EventSource(`${BASE}/events`);

    es.addEventListener('hello', () => {
      if (everConnected) onResync?.();
      everConnected = true;
    });
    es.addEventListener('staff.updated', (e) => onUpdated?.(JSON.parse(e.data)));
    es.addEventListener('staff.created', (e) => onCreated?.(JSON.parse(e.data)));
    es.addEventListener('staff.deleted', (e) => onDeleted?.(JSON.parse(e.data)));
    es.addEventListener('staff.reset',   (e) => onReset?.(JSON.parse(e.data)));
    // サーバ側で更新を取りこぼしたときの合図。全部取り直す。
    es.addEventListener('staff.resync',  () => onResync?.());

    es.onerror = () => {
      // CONNECTING ならブラウザが自動再接続中なので任せる。
      // CLOSED はブラウザが諦めた状態なので、こちらで張り直す。
      if (es.readyState === EventSource.CLOSED) scheduleReconnect();
    };
  };

  connect();

  return {
    close: () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      try { es?.close(); } catch { /* noop */ }
    },
  };
}
