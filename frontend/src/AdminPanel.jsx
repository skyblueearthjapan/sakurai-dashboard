import React, { useState, useEffect } from 'react';
import { IconPlus, IconPencil, IconCheck, IconTrash } from './icons.jsx';
import { ROLE_OPTIONS } from './data.js';
import { Avatar } from './Dashboard.jsx';
import { api } from './api.js';

const adminStyles = {
  page: { padding: '28px 36px 60px', maxWidth: 1200, margin: '0 auto' },
  card: {
    background: 'var(--surface)', borderRadius: 'var(--radius)',
    border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)',
  },
  field: {
    width: '100%', padding: '8px 12px',
    border: '1px solid var(--border-strong)', borderRadius: 8,
    background: 'var(--surface)', fontSize: 13.5, color: 'var(--ink)',
    outline: 'none',
  },
  primaryBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    padding: '9px 16px', borderRadius: 8,
    background: 'var(--brand)', color: 'var(--brand-ink)',
    border: 'none', fontSize: 13.5, fontWeight: 600, cursor: 'pointer',
  },
  iconBtn: {
    width: 30, height: 30, borderRadius: 7,
    background: 'var(--surface)', color: 'var(--ink-2)',
    border: '1px solid var(--border)',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer',
  },
  tableHead: {
    background: 'var(--surface-2)',
    borderBottom: '1px solid var(--border)',
    fontSize: 12, fontWeight: 600, color: 'var(--ink-2)',
    letterSpacing: '0.02em',
  },
};

const Field = ({ label, children, style }) => (
  <label style={{ display: 'flex', flexDirection: 'column', gap: 6, ...style }}>
    <span style={{ fontSize: 12, color: 'var(--ink-2)', fontWeight: 600 }}>{label}</span>
    {children}
  </label>
);

const Select = ({ value, onChange, options, style }) => (
  <select value={value} onChange={(e) => onChange(e.target.value)}
    style={{ ...adminStyles.field,
             appearance: 'none',
             backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2710%27 height=%276%27 viewBox=%270 0 10 6%27%3E%3Cpath d=%27M1 1l4 4 4-4%27 stroke=%27%238c8a82%27 stroke-width=%271.4%27 fill=%27none%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E")',
             backgroundRepeat: 'no-repeat',
             backgroundPosition: 'right 10px center',
             paddingRight: 30,
             cursor: 'pointer',
             ...style }}>
    {options.map(o => (
      <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>
    ))}
  </select>
);

const AccessEmailSection = () => {
  const [emails, setEmails] = useState([]);
  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newEmail, setNewEmail] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listAccessEmails();
      setEmails(res.emails || []);
      setEnabled(res.enabled);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { refresh(); }, []);

  const onAdd = async () => {
    const email = newEmail.trim().toLowerCase();
    if (!email || !email.includes('@')) return;
    setBusy(true);
    try {
      const res = await api.addAccessEmail(email);
      setEmails(res.emails || []);
      setNewEmail('');
    } catch (e) {
      alert(`追加に失敗しました：${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  const onRemove = async (email) => {
    if (!confirm(`${email} を許可リストから削除しますか？\n削除後、このメールではログインできなくなります。`)) return;
    setBusy(true);
    try {
      const res = await api.removeAccessEmail(email);
      setEmails(res.emails || []);
    } catch (e) {
      alert(`削除に失敗しました：${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ marginTop: 28 }}>
      <div className="serif" style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>アクセス許可メール</div>
      <div style={{ fontSize: 13, color: 'var(--ink-2)', marginBottom: 16 }}>
        ダッシュボードにログインできるメールアドレスを管理します。<br/>
        ログイン時、Cloudflare から6桁の確認コードがこのメールアドレスに送信されます。
      </div>

      {!enabled && (
        <div style={{
          padding: '10px 14px', borderRadius: 10,
          background: 'oklch(0.96 0.05 60)',
          border: '1px solid oklch(0.85 0.08 60)',
          color: 'oklch(0.40 0.10 50)',
          fontSize: 13, marginBottom: 16,
        }}>
          ⚠ Cloudflare API トークンが設定されていません。VPS の .env を確認してください。
        </div>
      )}

      <div style={{ ...adminStyles.card, padding: 20 }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <input
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') onAdd(); }}
            placeholder="追加するメールアドレス（例：tanaka@example.com）"
            disabled={busy || !enabled}
            spellCheck={false} autoComplete="off"
            style={{ ...adminStyles.field, flex: 1 }}
          />
          <button onClick={onAdd} disabled={busy || !enabled || !newEmail.trim()}
                  style={{ ...adminStyles.primaryBtn,
                           opacity: (busy || !enabled || !newEmail.trim()) ? 0.5 : 1 }}>
            <IconPlus size={14} stroke={2} /> 追加
          </button>
        </div>

        {loading ? (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--ink-3)', fontSize: 13 }}>
            読み込み中…
          </div>
        ) : error ? (
          <div style={{ padding: '12px 14px', borderRadius: 8,
                        background: 'oklch(0.96 0.04 30)',
                        color: 'var(--accent)', fontSize: 13 }}>
            読み込みエラー：{error}
          </div>
        ) : emails.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--ink-3)', fontSize: 13,
                        border: '1px dashed var(--border)', borderRadius: 8 }}>
            許可メールがありません。上のフォームから追加してください。
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {emails.map(email => (
              <div key={email} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '10px 14px', borderRadius: 8,
                border: '1px solid var(--border)', background: 'var(--surface-2)',
              }}>
                <span style={{ flex: 1, fontSize: 14, fontWeight: 500 }} className="mono">{email}</span>
                <button onClick={() => onRemove(email)} disabled={busy}
                        title="削除"
                        style={{ ...adminStyles.iconBtn, color: 'var(--accent)' }}>
                  <IconTrash size={13} stroke={1.7} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div style={{ marginTop: 14, fontSize: 11.5, color: 'var(--ink-3)', lineHeight: 1.6 }}>
          • 追加・削除は即座に Cloudflare に反映されます<br/>
          • 1つのメールを複数人で共有することも可能（社内共有メール等）<br/>
          • 削除した場合、そのメールのアクティブセッションは最長24時間以内に切断
        </div>
      </div>
    </div>
  );
};

export const AdminPanel = ({ staff, addStaff, deleteStaff, updateStaff }) => {
  const [editing, setEditing] = useState(null);
  const [newStaff, setNewStaff] = useState({ name: '', role: '営業' });

  const onAdd = () => {
    if (!newStaff.name.trim()) return;
    addStaff(newStaff);
    setNewStaff({ name: '', role: '営業' });
  };

  return (
    <div style={adminStyles.page}>
      <div style={{ marginBottom: 20 }}>
        <div className="serif" style={{ fontSize: 22, fontWeight: 700 }}>スタッフマスタ</div>
        <div style={{ fontSize: 13, color: 'var(--ink-2)', marginTop: 4 }}>
          ダッシュボードに表示するスタッフの登録・編集・削除を行います。<br/>
          所在・案件・戻り予定などの日々の情報は、ダッシュボード上で直接編集してください。
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 20 }}>
        <div style={{ ...adminStyles.card, padding: 20, height: 'fit-content' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <div style={{
              width: 30, height: 30, borderRadius: 8,
              background: 'var(--brand)', color: 'var(--brand-ink)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <IconPlus size={16} stroke={2} />
            </div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>スタッフを追加</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Field label="氏名">
              <input value={newStaff.name}
                     onChange={(e) => setNewStaff({...newStaff, name: e.target.value})}
                     placeholder="例：山田 太郎"
                     style={adminStyles.field} />
            </Field>
            <Field label="役職・職種">
              <Select value={newStaff.role}
                      onChange={(v) => setNewStaff({...newStaff, role: v})}
                      options={ROLE_OPTIONS} />
            </Field>
            <button onClick={onAdd}
                    style={{ ...adminStyles.primaryBtn, justifyContent: 'center',
                             width: '100%', padding: '10px 16px' }}>
              <IconPlus size={14} stroke={2} /> マスタに登録
            </button>
          </div>
        </div>

        <div style={{ ...adminStyles.card, overflow: 'hidden', height: 'fit-content' }}>
          <div style={{
            padding: '14px 20px', borderBottom: '1px solid var(--border)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700 }}>登録スタッフ一覧</div>
              <div style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 2 }}>登録済み {staff.length} 名</div>
            </div>
          </div>
          <div style={{
            ...adminStyles.tableHead,
            display: 'grid',
            gridTemplateColumns: '90px 1.4fr 1fr 120px',
            gap: 12, padding: '12px 20px',
          }}>
            <div>社員 ID</div>
            <div>氏名</div>
            <div>役職・職種</div>
            <div style={{ textAlign: 'right' }}>操作</div>
          </div>

          {staff.map(m => {
            const isEdit = editing === m.id;
            return (
              <div key={m.id} style={{
                display: 'grid',
                gridTemplateColumns: '90px 1.4fr 1fr 120px',
                gap: 12, padding: '10px 20px',
                alignItems: 'center',
                borderBottom: '1px solid var(--border)',
                background: isEdit ? 'var(--surface-2)' : 'transparent',
              }}>
                <div className="mono" style={{ fontSize: 12.5, color: 'var(--ink-3)' }}>{m.id}</div>
                {isEdit ? (
                  <input value={m.name} onChange={(e) => updateStaff(m.id, { name: e.target.value })}
                         style={adminStyles.field} />
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Avatar name={m.name} status={m.status} />
                    <span style={{ fontSize: 13.5, fontWeight: 600 }}>{m.name}</span>
                  </div>
                )}
                {isEdit ? (
                  <Select value={m.role} onChange={(v) => updateStaff(m.id, { role: v })}
                          options={ROLE_OPTIONS} />
                ) : (
                  <span style={{ fontSize: 13, color: 'var(--ink-2)' }}>{m.role}</span>
                )}
                <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                  {isEdit ? (
                    <button onClick={() => setEditing(null)}
                            style={{ ...adminStyles.iconBtn, color: '#3aa86b', borderColor: '#3aa86b' }}>
                      <IconCheck size={14} stroke={2} />
                    </button>
                  ) : (
                    <button onClick={() => setEditing(m.id)} style={adminStyles.iconBtn} title="編集">
                      <IconPencil size={13} stroke={1.7} />
                    </button>
                  )}
                  <button onClick={() => {
                    if (confirm(`${m.name} さんをマスタから削除しますか？`)) deleteStaff(m.id);
                  }} style={{ ...adminStyles.iconBtn, color: 'var(--accent)' }} title="削除">
                    <IconTrash size={13} stroke={1.7} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <AccessEmailSection />
    </div>
  );
};
