import React, { useEffect, useState } from 'react';
import { fetchMe, getStoredKey, submitAccessKey } from './api.js';

// 配布リンクは `https://.../#k=<キー>`。`#a=1&k=<キー>` のような並びも一応拾う。
const HASH_KEY_RE = /(?:^|[#&])k=([A-Za-z0-9_-]+)/;

function readHashKey() {
  const m = HASH_KEY_RE.exec(window.location.hash || '');
  return m ? m[1] : null;
}

const BlockedScreen = () => (
  <div style={{
    minHeight: '100vh',
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center',
    padding: '40px 24px', textAlign: 'center',
    background: 'var(--bg)', color: 'var(--ink)',
    animation: 'sd-fade-in 300ms ease',
  }}>
    <img src="/assets/sakurai-logo-mark.png" alt="桜井電装"
         style={{ height: 44, width: 'auto', opacity: 0.5, marginBottom: 28 }} />
    <div className="serif" style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.5 }}>
      このリンクからは使えません
    </div>
    <div style={{ fontSize: 14, color: 'var(--ink-2)', marginTop: 12, lineHeight: 1.8 }}>
      配られた所在ダッシュボードのリンクを開いてください。
    </div>
  </div>
);

/**
 * 共有リンク（合言葉）方式のアクセス判定。
 *
 * ログイン画面は出さない。入力欄を置くと総当たりの的になるうえ、
 * 「キーを知っていれば誰でも入れる」以上の意味が生まれないため。
 * 判定は 1 回だけで、結果が出るまでは何も描かない（中身が一瞬見えるのを防ぐ）。
 */
export const AccessGate = ({ children }) => {
  const [state, setState] = useState('checking');

  useEffect(() => {
    let cancelled = false;
    const settle = (next) => { if (!cancelled) setState(next); };

    (async () => {
      // 1. リンクを開いた直後。ハッシュは消さずに残す（ブックマークしても再入場できる）。
      const hashKey = readHashKey();
      if (hashKey) {
        try {
          await submitAccessKey(hashKey);
          settle('ok');
          return;
        } catch { /* 古い・無効なリンク。下の経路で救えるか見る */ }
      }

      // 2. すでに Cookie を持っている端末。
      try {
        await fetchMe();
        settle('ok');
        return;
      } catch { /* Cookie 無し or 期限切れ */ }

      // 3. Cookie だけ消えた端末を localStorage のキーで復帰させる。
      //    これが無いと、ブラウザの掃除のたびに配布リンクを配り直すことになる。
      const stored = getStoredKey();
      if (stored) {
        try {
          await submitAccessKey(stored);
          settle('ok');
          return;
        } catch { /* キー自体が入れ替わった */ }
      }

      settle('blocked');
    })();

    return () => { cancelled = true; };
  }, []);

  if (state === 'checking') return null;
  if (state === 'blocked') return <BlockedScreen />;
  return children;
};
