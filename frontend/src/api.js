const BASE = '/api';

async function jsonOrThrow(res) {
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`${res.status} ${res.statusText}: ${t}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  listStaff: () => fetch(`${BASE}/staff`).then(jsonOrThrow),

  createStaff: (payload) => fetch(`${BASE}/staff`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).then(jsonOrThrow),

  patchStaff: (id, patch) => fetch(`${BASE}/staff/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  }).then(jsonOrThrow),

  deleteStaff: (id) => fetch(`${BASE}/staff/${id}`, { method: 'DELETE' }).then(jsonOrThrow),

  addAttachment: (id, payload) => fetch(`${BASE}/staff/${id}/attachments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).then(jsonOrThrow),

  removeAttachment: (staffId, attachId) =>
    fetch(`${BASE}/staff/${staffId}/attachments/${attachId}`, { method: 'DELETE' }).then(jsonOrThrow),

  addEvent: (staffId, payload) => fetch(`${BASE}/staff/${staffId}/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).then(jsonOrThrow),

  removeEvent: (staffId, eventId) =>
    fetch(`${BASE}/staff/${staffId}/events/${eventId}`, { method: 'DELETE' }).then(jsonOrThrow),

  reset: () => fetch(`${BASE}/reset`, { method: 'POST' }).then(jsonOrThrow),

  listAccessEmails: () => fetch(`${BASE}/access-emails`).then(jsonOrThrow),

  addAccessEmail: (email) => fetch(`${BASE}/access-emails`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  }).then(jsonOrThrow),

  removeAccessEmail: (email) => fetch(`${BASE}/access-emails/${encodeURIComponent(email)}`, {
    method: 'DELETE',
  }).then(jsonOrThrow),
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
