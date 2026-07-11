import React, { useState, useEffect, useRef } from 'react';
import { Dashboard } from './Dashboard.jsx';
import { AdminPanel } from './AdminPanel.jsx';
import { MobileApp } from './MobileApp.jsx';
import { useStaff } from './useStaff.js';
import {
  IconUser, IconSettings, IconCheck, IconRefresh,
} from './icons.jsx';

const MOBILE_BREAKPOINT = 768;

const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth <= MOBILE_BREAKPOINT
  );
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= MOBILE_BREAKPOINT);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return isMobile;
};

const headerStyles = {
  bar: {
    background: 'var(--brand)',
    color: 'var(--brand-ink)',
    padding: '14px 36px',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    borderBottom: '1px solid color-mix(in oklab, var(--brand) 80%, black 20%)',
    position: 'sticky', top: 0, zIndex: 100,
  },
  brand: { display: 'flex', alignItems: 'center', gap: 12 },
  brandName: { fontSize: 12, opacity: 0.72, letterSpacing: '0.08em', fontWeight: 500 },
  brandTitle: { fontSize: 18, fontWeight: 700, letterSpacing: '0.02em' },
  modeSwitch: {
    display: 'flex', padding: 3,
    background: 'rgba(255,255,255,0.08)', borderRadius: 10,
    border: '1px solid rgba(255,255,255,0.12)',
  },
  modeBtn: (active) => ({
    padding: '7px 16px', borderRadius: 7, border: 'none',
    background: active ? 'var(--brand-ink)' : 'transparent',
    color: active ? 'var(--brand)' : 'rgba(255,255,255,0.85)',
    fontWeight: 600, fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 7,
    cursor: 'pointer',
  }),
};

const Header = ({ mode, setMode, now }) => {
  const fmt = (d) => `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`;
  return (
    <header className="sd-app-header" style={headerStyles.bar}>
      <div style={headerStyles.brand}>
        <img src="/assets/sakurai-logo-mark.png" alt="桜井電装" className="sd-app-header-logo"
             style={{ height: 38, width: 'auto', filter: 'invert(1) brightness(1.05)' }} />
        <div>
          <div style={headerStyles.brandName} className="serif sd-app-header-brand-name">SAKURAI DENSO CO., LTD.</div>
          <div style={headerStyles.brandTitle} className="sd-app-header-title">
            <span className="serif" style={{ marginRight: 8 }}>株式会社 桜井電装</span>
            <span className="sd-app-header-title-sub" style={{ opacity: 0.7, fontWeight: 500, fontSize: 14 }}>｜所在ダッシュボード</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <span className="mono sd-app-header-date" style={{ fontSize: 12, opacity: 0.7 }}>{fmt(now)}</span>
        <div className="sd-mode-switch" style={headerStyles.modeSwitch}>
          <button onClick={() => setMode('dashboard')} className="sd-mode-btn" style={headerStyles.modeBtn(mode === 'dashboard')}>
            <IconUser size={14} stroke={1.8} /> <span className="sd-mode-btn-text">ダッシュボード</span>
          </button>
          <button onClick={() => setMode('admin')} className="sd-mode-btn" style={headerStyles.modeBtn(mode === 'admin')}>
            <IconSettings size={14} stroke={1.7} /> <span className="sd-mode-btn-text">管理画面</span>
          </button>
        </div>
      </div>
    </header>
  );
};

const AdminBanner = () => (
  <div style={{
    background: 'oklch(0.96 0.04 75)',
    borderBottom: '1px solid oklch(0.88 0.06 70)',
    padding: '10px 36px',
    fontSize: 13, color: 'oklch(0.4 0.08 60)',
    display: 'flex', alignItems: 'center', gap: 10,
  }}>
    <IconSettings size={14} stroke={1.7} />
    <strong>管理画面（スタッフマスタ）</strong>
    <span style={{ opacity: 0.7 }}>｜日々の所在・案件・戻り予定はダッシュボードから直接編集できます。</span>
  </div>
);

const Toast = ({ toast }) => {
  if (!toast) return null;
  const done = toast.kind === 'done';
  const clear = toast.kind === 'clear';
  const bg = done   ? 'oklch(0.42 0.13 150)'
           : clear  ? 'oklch(0.42 0.05 70)'
           : 'var(--brand)';
  const Icon = clear ? IconRefresh : IconCheck;
  return (
    <div style={{
      position: 'fixed', bottom: 26, left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 1000,
      padding: '12px 18px 12px 14px',
      borderRadius: 12,
      background: bg, color: '#fff',
      boxShadow: '0 18px 40px rgba(0,0,0,0.25), 0 2px 6px rgba(0,0,0,0.12)',
      display: 'flex', alignItems: 'center', gap: 12,
      animation: 'sd-toast-in 240ms cubic-bezier(0.2, 0.9, 0.3, 1.2)',
      maxWidth: 460,
    }}>
      <div style={{
        width: 30, height: 30, borderRadius: '50%',
        background: 'rgba(255,255,255,0.18)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}>
        <Icon size={16} stroke={2.4} />
      </div>
      <div>
        <div style={{ fontSize: 14, fontWeight: 700 }}>
          {done
            ? `${toast.name} さんが完了しました`
            : clear
              ? `${toast.name} さんの所在情報をクリアしました`
              : `${toast.name} さんの完了を取り消しました`}
        </div>
        {done && (
          <div style={{ fontSize: 12, opacity: 0.85, marginTop: 2 }}>
            <span className="mono">{toast.time}</span>
            {toast.client ? ` ・ ${toast.client}` : ''}
          </div>
        )}
      </div>
    </div>
  );
};

const useLocal = (key, initial) => {
  const [v, setV] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch { return initial; }
  });
  useEffect(() => { localStorage.setItem(key, JSON.stringify(v)); }, [key, v]);
  return [v, setV];
};

export const App = () => {
  const [mode, setMode] = useLocal('sd_mode', 'dashboard');
  const {
    staff, loaded, refresh, updateStaff, addStaff, deleteStaff,
    addAttach, removeAttach, addEvent, removeEvent, resetAll,
  } = useStaff();
  const [selectedId, setSelectedId] = useState(null);
  const isMobile = useIsMobile();

  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30 * 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const h = now.getHours();
    const isNight = h < 6 || h >= 20;
    document.documentElement.setAttribute('data-mode', isNight ? 'night' : 'day');
  }, [now]);

  const [lastUpdate, setLastUpdate] = useState(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  });

  const handleUpdate = (id, patch) => {
    updateStaff(id, patch);
    const d = new Date();
    setLastUpdate(`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`);
  };

  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const showToast = (payload) => {
    setToast(payload);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2800);
  };

  const onComplete = (id) => {
    const m = staff.find(s => s.id === id);
    if (!m) return;
    if (m.completedAt) {
      handleUpdate(id, { completedAt: null });
      showToast({ kind: 'undo', name: m.name });
    } else {
      const d = new Date();
      const t = `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
      handleUpdate(id, { completedAt: t });
      showToast({ kind: 'done', name: m.name, client: m.client, time: t });
    }
  };

  const onClear = (id) => {
    const m = staff.find(s => s.id === id);
    if (!m) return;
    if (!confirm(`${m.name} さんの本日の所在情報をクリアしますか？\n\n場所・お客様・案件・戻り予定・メモを空にします。\nスタッフマスタ・状態・添付はそのままです。`)) return;
    handleUpdate(id, {
      place: { pref: '', city: '' },
      client: '',
      back: { type: 'none' },
      memo: '',
      completedAt: null,
    });
    showToast({ kind: 'clear', name: m.name });
  };

  // 「更新する」は実際にサーバから取り直す。時刻ラベルだけ進めると、
  // 古いデータが新しく見えるだけで、むしろ誤解を強めてしまう。
  const onRefresh = async () => {
    try {
      await refresh();
    } catch (e) {
      console.error('refresh failed', e);
      alert('最新の情報を取得できませんでした。ネットワークを確認してください。');
      return;
    }
    const d = new Date();
    setLastUpdate(`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`);
  };

  const resetData = async () => {
    if (confirm(
      '全データを初期値に戻しますか？\n\n' +
      'スタッフ・所在情報・添付に加えて、登録済みの「予定カレンダー」もすべて削除されます。\n' +
      '予定は他に復元元がありません。この操作は取り消せません。'
    )) {
      await resetAll();
    }
  };

  // モバイル + ダッシュボード → MobileApp（独自のヘッダーを持つ・全画面）
  if (isMobile && mode === 'dashboard') {
    return (
      <div style={{ '--sd-header-height': '0px' }}>
        {!loaded ? (
          <div style={{ padding: '60px 24px', textAlign: 'center', color: 'var(--ink-3)' }}>
            読み込み中…
          </div>
        ) : (
          <MobileApp
            staff={staff} now={now}
            updateStaff={handleUpdate}
            addAttach={addAttach} removeAttach={removeAttach}
            addEvent={addEvent} removeEvent={removeEvent}
            onComplete={onComplete}
            onClear={onClear}
            onSwitchToAdmin={() => setMode('admin')}
          />
        )}
        <Toast toast={toast} />
      </div>
    );
  }

  return (
    <div style={{ '--sd-header-height': '68px' }}>
      <Header mode={mode} setMode={setMode} now={now} />
      {mode === 'admin' && <AdminBanner />}
      {!loaded ? (
        <div style={{ padding: '60px 36px', textAlign: 'center', color: 'var(--ink-3)' }}>
          読み込み中…
        </div>
      ) : mode === 'dashboard' ? (
        <Dashboard
          staff={staff} now={now}
          lastUpdate={lastUpdate} onRefresh={onRefresh}
          selectedId={selectedId} setSelectedId={setSelectedId}
          updateStaff={handleUpdate}
          addAttach={addAttach} removeAttach={removeAttach}
          addEvent={addEvent} removeEvent={removeEvent}
          onComplete={onComplete}
          onClear={onClear}
        />
      ) : (
        <AdminPanel
          staff={staff}
          addStaff={addStaff} deleteStaff={deleteStaff} updateStaff={handleUpdate}
          isMobile={isMobile}
        />
      )}

      <Toast toast={toast} />

      <div style={{
        position: 'fixed', bottom: 14, right: 16,
        fontSize: 11, color: 'var(--ink-3)',
        display: 'flex', alignItems: 'center', gap: 10,
      }}>
        <button onClick={resetData} style={{
          background: 'transparent', border: 'none', color: 'var(--ink-3)',
          fontSize: 11, textDecoration: 'underline', cursor: 'pointer',
        }}>サンプルデータを初期化</button>
      </div>
    </div>
  );
};
