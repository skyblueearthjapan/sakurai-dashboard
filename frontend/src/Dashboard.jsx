import React, { useState, useEffect, useRef } from 'react';
import {
  ICONS,
  IconClock, IconCalendar, IconPin, IconCar, IconHome, IconUser, IconBriefcase,
  IconSun, IconCloud, IconRain, IconRefresh, IconCheck, IconPaperclip, IconX,
  IconUpload, IconDownload, IconTrash, IconLaptop, IconBed,
} from './icons.jsx';
import {
  STATUS_LIST, STATUS_MAP, PREFECTURES, HQ,
  lookupWeather, placeLabel, backLabel,
} from './data.js';
import { Avatar } from './Avatar.jsx';
import { TeamCalendar, MemberCalendarPanel, MemberCalendarModal } from './Calendar.jsx';
import { calIsoOf } from './calendarCore.js';

export const StatusBadge = ({ status }) => {
  const s = STATUS_MAP[status];
  if (!s) return null;
  const IconCmp = ICONS[s.icon] || IconUser;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      padding: '5px 12px', borderRadius: 999, fontSize: 13, fontWeight: 600,
      color: `var(--${s.tone})`, background: `var(--${s.tone}-bg)`,
      lineHeight: 1, whiteSpace: 'nowrap',
    }}>
      <IconCmp size={13} stroke={1.8} />
      {status}
    </span>
  );
};

function timeContext(now) {
  const h = now.getHours();
  if (h >= 6 && h < 20) {
    return { icon: IconBriefcase, label: '業務中',   tone: 'oklch(0.52 0.12 240)' };
  }
  return     { icon: IconBed,       label: '就寝時間', tone: 'oklch(0.55 0.12 280)' };
}

const WeatherIcon = ({ kind, size = 22 }) => {
  if (kind === 'sun')   return <IconSun   size={size} stroke={1.5} style={{ color: '#e0a23a' }} />;
  if (kind === 'cloud') return <IconCloud size={size} stroke={1.5} style={{ color: '#8c95a3' }} />;
  if (kind === 'rain')  return <IconRain  size={size} stroke={1.5} style={{ color: '#5a86b8' }} />;
  return null;
};

const useOutside = (open, onClose, ref) => {
  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    const t = setTimeout(() => document.addEventListener('mousedown', h), 0);
    return () => { clearTimeout(t); document.removeEventListener('mousedown', h); };
  }, [open]);
};

const InlineStatusSelect = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useOutside(open, () => setOpen(false), ref);
  const s = STATUS_MAP[value];
  const Cmp = ICONS[s.icon] || IconUser;
  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block' }}
         onClick={(e) => e.stopPropagation()}>
      <button onClick={() => setOpen(o => !o)}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          padding: '5px 10px 5px 11px',
          borderRadius: 999, border: 'none',
          background: `var(--${s.tone}-bg)`,
          color: `var(--${s.tone})`,
          fontWeight: 600, fontSize: 13, fontFamily: 'inherit',
          cursor: 'pointer', lineHeight: 1, whiteSpace: 'nowrap',
        }}>
        <Cmp size={13} stroke={1.8} />
        {value}
        <svg width="8" height="5" viewBox="0 0 10 6" style={{ marginLeft: 2, opacity: 0.7 }}>
          <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0,
          zIndex: 60, minWidth: 140,
          background: 'var(--surface)', border: '1px solid var(--border-strong)',
          borderRadius: 10, boxShadow: '0 12px 32px rgba(28,28,26,0.18)',
          padding: 4,
        }}>
          {STATUS_LIST.map(opt => {
            const OptIcon = ICONS[opt.icon] || IconUser;
            const active = opt.key === value;
            return (
              <button key={opt.key}
                onClick={() => { onChange(opt.key); setOpen(false); }}
                onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = 'var(--surface-2)'; }}
                onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = 'transparent'; }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  width: '100%', padding: '7px 10px',
                  borderRadius: 7, border: 'none', cursor: 'pointer',
                  background: active ? `var(--${opt.tone}-bg)` : 'transparent',
                  color: active ? `var(--${opt.tone})` : 'var(--ink)',
                  fontFamily: 'inherit', fontSize: 13,
                  fontWeight: active ? 600 : 500, textAlign: 'left',
                }}>
                <span style={{ display: 'inline-flex', color: `var(--${opt.tone})` }}>
                  <OptIcon size={13} stroke={1.8} />
                </span>
                {opt.key}
                {active && <IconCheck size={12} stroke={2.2}
                  style={{ marginLeft: 'auto', color: `var(--${opt.tone})` }} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

const InlinePlace = ({ value, onChange, fontSize = 13 }) => {
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const showChrome = hover || focus;
  const special = value?.special;
  const setPref = (pref) => {
    if (pref === '__office') onChange({ special: 'office' });
    else if (pref === '__off') onChange({ special: 'off' });
    else onChange({ pref, city: value?.city || '' });
  };
  const setCity = (city) => onChange({ pref: value?.pref || '', city });

  const prefValue = special === 'office' ? '__office'
                  : special === 'off'    ? '__off'
                  : (value?.pref || '');

  const arrowSvg = `url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2710%27 height=%276%27 viewBox=%270 0 10 6%27%3E%3Cpath d=%27M1 1l4 4 4-4%27 stroke=%27%238c8a82%27 stroke-width=%271.4%27 fill=%27none%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E")`;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}
         onClick={(e) => e.stopPropagation()}
         onMouseEnter={() => setHover(true)}
         onMouseLeave={() => setHover(false)}>
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <select value={prefValue} onChange={(e) => setPref(e.target.value)}
          onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          className={prefValue ? '' : 'sd-empty-placeholder'}
          style={{
            appearance: 'none',
            padding: showChrome ? '5px 22px 5px 8px' : '5px 8px',
            border: `1px solid ${showChrome ? 'var(--border-strong)' : 'transparent'}`,
            background: showChrome ? 'var(--surface-2)' : 'transparent',
            borderRadius: 6, fontSize, fontFamily: 'inherit',
            color: prefValue ? 'var(--ink)' : undefined,
            cursor: 'pointer', outline: 'none',
            backgroundImage: showChrome ? arrowSvg : 'none',
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'right 6px center',
            transition: 'background 120ms, border-color 120ms, padding 120ms',
          }}>
          <option value="">— 県を選択 —</option>
          <option value="__office">社内</option>
          <option value="__off">休み（場所なし）</option>
          {PREFECTURES.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      {special ? null : (
        <InlineText value={value?.city || ''} onChange={setCity}
                    placeholder="市区町村"
                    textStyle={{ fontSize }} />
      )}
    </div>
  );
};

const InlineText = ({ value, onChange, placeholder, mono, leadingIcon, minWidth = 60, textStyle, decorationStyle }) => {
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const active = hover || focus;
  const deco = (decorationStyle && !focus) ? decorationStyle : null;
  return (
    <div onClick={(e) => e.stopPropagation()}
         onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
         style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: 1 }}>
      {leadingIcon && (
        <span style={{ color: 'var(--ink-3)', flexShrink: 0, opacity: value ? 1 : 0 }}>{leadingIcon}</span>
      )}
      <input
        value={value || ''} placeholder={placeholder}
        spellCheck={false} autoComplete="off" autoCorrect="off" autoCapitalize="off"
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
        style={{
          flex: 1, minWidth, padding: '5px 8px',
          border: `1px solid ${active ? 'var(--border-strong)' : 'transparent'}`,
          background: focus ? 'var(--surface)' : (hover ? 'var(--surface-2)' : 'transparent'),
          borderRadius: 6, fontSize: 13.5, color: 'var(--ink)',
          outline: 'none',
          fontFamily: mono ? '"JetBrains Mono", ui-monospace, monospace' : 'inherit',
          transition: 'background 120ms, border-color 120ms',
          ...(textStyle || {}),
          ...(deco || {}),
        }}
      />
    </div>
  );
};

const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const nextMonday = (d) => {
  const day = d.getDay();
  const diff = (1 - day + 7) % 7 || 7;
  return addDays(d, diff);
};

const popStyles = {
  field: {
    padding: '7px 10px', borderRadius: 7,
    border: '1px solid var(--border-strong)',
    background: 'var(--surface)', fontSize: 13, color: 'var(--ink)',
    fontFamily: 'inherit', outline: 'none',
  },
  chip: {
    padding: '4px 10px', borderRadius: 999,
    border: '1px solid var(--border)', background: 'var(--surface-2)',
    color: 'var(--ink-2)', fontSize: 11.5, fontWeight: 500,
    cursor: 'pointer', fontFamily: 'inherit',
  },
};

const InlineReturn = ({ value, onChange, now, fontSize = 13.5 }) => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value || { type: 'undecided' });
  const ref = useRef(null);
  useOutside(open, () => setOpen(false), ref);

  useEffect(() => { if (open) setDraft(value || { type: 'undecided' }); }, [open]);

  const v = value || { type: 'undecided' };
  const lab = backLabel(v, now);
  const isObj = typeof lab === 'object';

  const save = () => { onChange(draft); setOpen(false); };
  const cancel = () => { setOpen(false); };

  const display = (
    <button onClick={(e) => { e.stopPropagation(); setOpen(o => !o); }}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '6px 12px', borderRadius: 8,
        border: `1px solid ${open ? 'var(--border-strong)' : 'transparent'}`,
        background: open ? 'var(--surface-2)' : 'transparent',
        cursor: 'pointer', fontFamily: 'inherit',
        color: 'var(--ink)', fontSize,
        fontWeight: 600,
      }}
      onMouseEnter={(e) => { if (!open) { e.currentTarget.style.background = 'var(--surface-2)'; e.currentTarget.style.borderColor = 'var(--border)'; } }}
      onMouseLeave={(e) => { if (!open) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; } }}
    >
      {v.type === 'jikitatsu' && <IconCar size={fontSize > 14 ? 16 : 13} stroke={1.6} style={{ color: 'var(--ink-3)' }} />}
      {v.type === 'today' && <IconClock size={fontSize > 14 ? 16 : 13} stroke={1.6} style={{ color: 'var(--ink-3)' }} />}
      {v.type === 'after_today' && <IconCalendar size={fontSize > 14 ? 16 : 13} stroke={1.6} style={{ color: 'var(--accent)' }} />}
      {v.type === 'undecided' && <IconClock size={fontSize > 14 ? 16 : 13} stroke={1.6} style={{ color: 'var(--ink-3)' }} />}
      {v.type === 'none' && <span style={{ color: 'var(--ink-3)' }}>—</span>}
      {isObj ? (
        <>
          <span className="mono" style={{ fontWeight: 700 }}>{lab.label}</span>
          {lab.time && <span className="mono" style={{ color: 'var(--ink-2)', fontWeight: 600 }}>{lab.time}</span>}
          {lab.badge && (
            <span style={{
              padding: '2px 8px', borderRadius: 999,
              background: 'oklch(0.96 0.04 75)', color: 'oklch(0.45 0.10 60)',
              fontSize: Math.max(11, fontSize - 4), fontWeight: 700,
            }}>{lab.badge}</span>
          )}
        </>
      ) : (
        <span className={v.type === 'today' ? 'mono' : ''}
              style={{ fontWeight: 700,
                       color: v.type === 'none' ? 'var(--ink-3)' : 'var(--ink)' }}>{lab}</span>
      )}
    </button>
  );

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block' }}>
      {display}
      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 6px)', left: 0,
          width: 320, zIndex: 50,
          background: 'var(--surface)', border: '1px solid var(--border-strong)',
          borderRadius: 12, boxShadow: '0 12px 36px rgba(28,28,26,0.18), 0 2px 4px rgba(28,28,26,0.06)',
        }}>
          <div style={{ padding: '14px 16px 0', fontSize: 12, color: 'var(--ink-2)', fontWeight: 600 }}>戻り予定</div>

          <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
              {[
                { id: 'today', label: '本日中' },
                { id: 'after_today', label: '後日' },
                { id: 'jikitatsu', label: '直帰' },
                { id: 'undecided', label: '未定' },
              ].map(t => {
                const active = draft.type === t.id;
                return (
                  <button key={t.id} onClick={() => {
                    if (t.id === 'today')        setDraft(d => ({ type: 'today', time: d.time || '17:00' }));
                    else if (t.id === 'after_today') setDraft(d => ({ type: 'after_today', date: d.date || isoDate(addDays(now, 1)), time: d.time }));
                    else                          setDraft({ type: t.id });
                  }} style={{
                    padding: '7px 10px', borderRadius: 8,
                    border: `1px solid ${active ? 'var(--brand)' : 'var(--border)'}`,
                    background: active ? 'var(--brand)' : 'var(--surface)',
                    color: active ? 'var(--brand-ink)' : 'var(--ink)',
                    fontSize: 12.5, fontWeight: 600, cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}>{t.label}</button>
                );
              })}
            </div>

            {draft.type === 'today' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 11, color: 'var(--ink-2)', fontWeight: 600 }}>戻り時刻</label>
                <input type="time" value={draft.time || ''}
                       onChange={(e) => setDraft({ type: 'today', time: e.target.value })}
                       style={popStyles.field} />
              </div>
            )}

            {draft.type === 'after_today' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label style={{ fontSize: 11, color: 'var(--ink-2)', fontWeight: 600 }}>戻り日</label>
                <input type="date" value={draft.date || ''}
                       min={isoDate(now)}
                       onChange={(e) => setDraft(d => ({ ...d, type: 'after_today', date: e.target.value }))}
                       style={popStyles.field} />
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {[
                    { lab: '明日', d: addDays(now, 1) },
                    { lab: '明後日', d: addDays(now, 2) },
                    { lab: '来週月曜', d: nextMonday(now) },
                    { lab: '1週間後', d: addDays(now, 7) },
                  ].map(q => (
                    <button key={q.lab} onClick={() => setDraft(d => ({ ...d, type: 'after_today', date: isoDate(q.d) }))}
                      style={popStyles.chip}>{q.lab}</button>
                  ))}
                </div>
                <label style={{ fontSize: 11, color: 'var(--ink-2)', fontWeight: 600, marginTop: 4 }}>戻り時刻（任意）</label>
                <input type="time" value={draft.time || ''}
                       onChange={(e) => setDraft(d => ({ ...d, type: 'after_today', time: e.target.value }))}
                       style={popStyles.field} />
              </div>
            )}

            <button onClick={() => setDraft({ type: 'none' })}
              style={{ ...popStyles.chip, alignSelf: 'flex-start', color: 'var(--ink-3)' }}>クリア（—）</button>
          </div>

          <div style={{
            padding: '10px 14px',
            borderTop: '1px solid var(--border)',
            background: 'var(--surface-2)',
            borderBottomLeftRadius: 12, borderBottomRightRadius: 12,
            display: 'flex', justifyContent: 'flex-end', gap: 8,
          }}>
            <button onClick={cancel} style={{
              padding: '7px 14px', borderRadius: 8,
              border: '1px solid var(--border-strong)', background: 'var(--surface)',
              color: 'var(--ink-2)', fontSize: 12.5, fontWeight: 600,
              cursor: 'pointer', fontFamily: 'inherit',
            }}>キャンセル</button>
            <button onClick={save} style={{
              padding: '7px 16px', borderRadius: 8, border: 'none',
              background: 'var(--brand)', color: 'var(--brand-ink)',
              fontSize: 12.5, fontWeight: 700,
              display: 'inline-flex', alignItems: 'center', gap: 6,
              cursor: 'pointer', fontFamily: 'inherit',
            }}><IconCheck size={13} stroke={2.2} /> 保存</button>
          </div>
        </div>
      )}
    </div>
  );
};

const fileIcon = (type) => {
  const c = type === 'pdf' ? '#c25b3f'
          : type === 'jpg' || type === 'png' ? '#5a86b8'
          : type === 'xlsx' || type === 'csv' ? '#3a8a5a'
          : type === 'docx' ? '#3a5b8a'
          : '#8c8a82';
  return (
    <div style={{
      width: 32, height: 36, borderRadius: 4,
      background: `color-mix(in oklab, ${c} 12%, white)`,
      border: `1px solid color-mix(in oklab, ${c} 25%, transparent)`,
      display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
      padding: 3, position: 'relative', flexShrink: 0,
    }}>
      <div style={{
        position: 'absolute', top: 0, right: 0,
        width: 0, height: 0,
        borderLeft: '6px solid transparent',
        borderBottom: `6px solid color-mix(in oklab, ${c} 25%, white)`,
      }} />
      <span className="mono" style={{
        fontSize: 9, fontWeight: 700, color: c, textTransform: 'uppercase',
        letterSpacing: '0.02em',
      }}>{(type || '').slice(0, 4) || 'file'}</span>
    </div>
  );
};

const fmtSize = (n) => {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
};

const AttachButton = ({ count, onClick }) => (
  <button onClick={(e) => { e.stopPropagation(); onClick(); }}
    title="添付資料"
    style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4,
      width: 44, height: 32, borderRadius: 8,
      border: `1px solid ${count > 0 ? 'var(--border-strong)' : 'var(--border)'}`,
      background: count > 0 ? 'var(--surface-2)' : 'transparent',
      color: count > 0 ? 'var(--ink)' : 'var(--ink-3)',
      fontSize: 12, fontWeight: 700, cursor: 'pointer',
      fontFamily: 'inherit',
    }}>
    <IconPaperclip size={13} stroke={1.7} />
    {count > 0 && <span className="mono">{count}</span>}
  </button>
);

const CalendarButton = ({ count, onClick }) => (
  <button onClick={(e) => { e.stopPropagation(); onClick(); }}
    title="予定カレンダー"
    style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4,
      width: 44, height: 32, borderRadius: 8,
      border: `1px solid ${count > 0 ? 'var(--border-strong)' : 'var(--border)'}`,
      background: count > 0 ? 'var(--surface-2)' : 'transparent',
      color: count > 0 ? 'var(--ink)' : 'var(--ink-3)',
      fontSize: 12, fontWeight: 700, cursor: 'pointer',
      fontFamily: 'inherit',
    }}>
    <IconCalendar size={13} stroke={1.7} />
    {count > 0 && <span className="mono">{count}</span>}
  </button>
);

const iconBtnSm = {
  width: 28, height: 28, borderRadius: 6,
  background: 'var(--surface)', color: 'var(--ink-2)',
  border: '1px solid var(--border)',
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  cursor: 'pointer',
};

const AttachModal = ({ member, onClose, addAttach, removeAttach }) => {
  const fileRef = useRef(null);
  if (!member) return null;
  const onPick = (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach(f => {
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      addAttach(member.id, {
        name: f.name, size: f.size, type: ext,
        date: new Date().toISOString().slice(0, 10),
      });
    });
    e.target.value = '';
  };
  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, background: 'rgba(28,28,26,0.36)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 200, backdropFilter: 'blur(2px)',
    }}>
      <div onClick={(e) => e.stopPropagation()} style={{
        width: 540, maxHeight: '80vh', overflow: 'auto',
        background: 'var(--surface)', borderRadius: 14,
        boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
        border: '1px solid var(--border)',
      }}>
        <div style={{ padding: '18px 22px', borderBottom: '1px solid var(--border)',
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>添付資料</div>
            <div style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 2 }}>
              {member.name} さん（{member.role}）
            </div>
          </div>
          <button onClick={onClose} style={{
            width: 32, height: 32, borderRadius: 8, border: 'none',
            background: 'var(--surface-2)', color: 'var(--ink-2)', cursor: 'pointer',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          }}><IconX size={16} stroke={1.8} /></button>
        </div>

        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {member.attachments?.length ? member.attachments.map(a => (
            <div key={a.id} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '10px 12px', borderRadius: 10,
              border: '1px solid var(--border)', background: 'var(--surface-2)',
            }}>
              {fileIcon(a.type)}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.name}</div>
                <div style={{ fontSize: 11, color: 'var(--ink-3)', marginTop: 2 }} className="mono">
                  {fmtSize(a.size)} · {a.date}
                </div>
              </div>
              <button title="プレビュー（プロトタイプ）"
                      onClick={() => alert('閲覧プレビュー（プロトタイプのためダミー）')}
                      style={iconBtnSm}><IconDownload size={13} stroke={1.7} /></button>
              <button title="削除"
                      onClick={() => { if (confirm(`${a.name} を削除しますか？`)) removeAttach(member.id, a.id); }}
                      style={{ ...iconBtnSm, color: 'var(--accent)' }}><IconTrash size={13} stroke={1.7} /></button>
            </div>
          )) : (
            <div style={{
              padding: '24px 12px', textAlign: 'center', color: 'var(--ink-3)',
              fontSize: 13, border: '1px dashed var(--border)', borderRadius: 10,
            }}>添付ファイルはありません</div>
          )}

          <button onClick={() => fileRef.current?.click()} style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            padding: '10px 14px', borderRadius: 8,
            border: '1px dashed var(--border-strong)', background: 'var(--surface)',
            color: 'var(--ink-2)', fontSize: 13, fontWeight: 600, cursor: 'pointer',
            fontFamily: 'inherit',
          }}>
            <IconUpload size={14} stroke={1.8} /> ファイルをアップロード
          </button>
          <input ref={fileRef} type="file" multiple style={{ display: 'none' }} onChange={onPick} />
          <div style={{ fontSize: 11, color: 'var(--ink-3)', textAlign: 'center' }}>
            プロトタイプではファイル名・サイズのみを保存します
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ tone, icon: IconCmp, label, count, total, className }) => {
  const pct = total ? Math.round((count / total) * 100) : 0;
  return (
    <div className={className} style={{
      background: 'var(--surface)', borderRadius: 'var(--radius)',
      border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)',
      padding: '18px 20px',
      display: 'flex', flexDirection: 'column', gap: 14,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 32, height: 32, borderRadius: 10,
          background: `var(--${tone}-bg)`, color: `var(--${tone})`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}><IconCmp size={18} stroke={1.7} /></div>
        <span style={{ fontSize: 14, color: 'var(--ink-2)', fontWeight: 500 }}>{label}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
        <span className="serif" style={{ fontSize: 38, fontWeight: 700, lineHeight: 1, letterSpacing: '-0.01em' }}>{count}</span>
        <span style={{ fontSize: 13, color: 'var(--ink-3)', fontWeight: 500 }}>名</span>
      </div>
      <div style={{ height: 4, background: 'var(--bg-2)', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: `var(--${tone})`, borderRadius: 4 }} />
      </div>
    </div>
  );
};

const DateCard = ({ now, className }) => {
  const days = ['日','月','火','水','木','金','土'];
  const week = days[now.getDay()];
  const hh = String(now.getHours()).padStart(2, '0');
  const mi = String(now.getMinutes()).padStart(2, '0');
  const ctx = timeContext(now);
  const Cmp = ctx.icon;
  return (
    <div className={className} style={{
      background: 'var(--surface)', borderRadius: 'var(--radius)',
      border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)',
      padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 8,
    }}>
      <div style={{ fontSize: 13, color: 'var(--ink-2)', fontWeight: 500 }}>
        {now.getFullYear()}年 {now.getMonth()+1}月 {now.getDate()}日（{week}）
      </div>
      <div className="serif mono" style={{ fontSize: 40, fontWeight: 700, lineHeight: 1, letterSpacing: '-0.02em' }}>
        {hh}<span style={{ color: 'var(--ink-3)' }}>:</span>{mi}
      </div>
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '4px 10px', borderRadius: 999,
        background: `color-mix(in oklab, ${ctx.tone} 12%, white)`,
        color: ctx.tone, alignSelf: 'flex-start',
        fontSize: 12, fontWeight: 600,
      }}>
        <Cmp size={13} stroke={1.8} /> {ctx.label}
      </div>
    </div>
  );
};

const WeatherCard = ({ pref = HQ.pref, label = HQ.label, compact = false, className }) => {
  const w = lookupWeather(pref);
  if (!w) return null;

  const tone = w.kind === 'rain'
    ? { from: 'var(--weather-rain-from)',  to: 'var(--weather-rain-to)',  border: 'var(--weather-rain-border)' }
    : w.kind === 'cloud'
      ? { from: 'var(--weather-cloud-from)', to: 'var(--weather-cloud-to)', border: 'var(--weather-cloud-border)' }
      : { from: 'var(--weather-sun-from)',   to: 'var(--weather-sun-to)',   border: 'var(--weather-sun-border)' };

  if (compact) {
    return (
      <div style={{
        background: `linear-gradient(135deg, ${tone.from} 0%, ${tone.to} 100%)`,
        borderRadius: 'var(--radius)',
        border: `1px solid ${tone.border}`,
        boxShadow: 'var(--shadow-sm)',
        padding: '14px 16px',
        width: 232,
        display: 'flex', flexDirection: 'column', gap: 10,
      }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12.5, color: 'var(--ink-2)', fontWeight: 600 }}>
          <IconPin size={13} stroke={1.7} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <WeatherIcon kind={w.kind} size={36} />
          <div>
            <div className="serif" style={{ fontSize: 30, fontWeight: 700, lineHeight: 1 }}>
              {w.temp}<span style={{ fontSize: 14, color: 'var(--ink-2)' }}>℃</span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--ink-2)', marginTop: 4 }}>{w.condition}</div>
          </div>
        </div>
        <div style={{
          marginTop: 2, paddingTop: 10,
          borderTop: '1px dashed color-mix(in oklab, var(--ink-3) 25%, transparent)',
          fontSize: 11.5, color: 'var(--ink-2)',
          display: 'grid', gridTemplateColumns: 'auto 1fr auto 1fr', columnGap: 6, rowGap: 4,
        }}>
          <span>最高</span><span className="mono" style={{ textAlign: 'right' }}>{w.hi}℃</span>
          <span>最低</span><span className="mono" style={{ textAlign: 'right' }}>{w.lo}℃</span>
          <span>降水</span><span className="mono" style={{ textAlign: 'right' }}>{w.rain}%</span>
          <span>湿度</span><span className="mono" style={{ textAlign: 'right' }}>{w.humidity}%</span>
        </div>
      </div>
    );
  }

  return (
    <div className={className} style={{
      background: `linear-gradient(135deg, ${tone.from} 0%, ${tone.to} 100%)`,
      borderRadius: 'var(--radius)',
      border: `1px solid ${tone.border}`,
      boxShadow: 'var(--shadow-sm)',
      padding: '18px 20px',
      display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'center',
      transition: 'background 240ms, border-color 240ms',
    }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--ink-2)', fontWeight: 500, maxWidth: '100%' }}>
          <IconPin size={12} stroke={1.7} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
          <WeatherIcon kind={w.kind} size={36} />
          <div className="serif" style={{ fontSize: 32, fontWeight: 700, lineHeight: 1 }}>
            {w.temp}<span style={{ fontSize: 14, color: 'var(--ink-2)' }}>℃</span>
          </div>
        </div>
        <div style={{ marginTop: 6, fontSize: 12, color: 'var(--ink-2)' }}>{w.condition}</div>
      </div>
      <div style={{ fontSize: 11.5, color: 'var(--ink-2)', display: 'grid', gridTemplateColumns: 'auto auto', gap: '4px 14px' }}>
        <span>最高</span><span className="mono" style={{ textAlign: 'right' }}>{w.hi}℃</span>
        <span>最低</span><span className="mono" style={{ textAlign: 'right' }}>{w.lo}℃</span>
        <span>降水確率</span><span className="mono" style={{ textAlign: 'right' }}>{w.rain}%</span>
        <span>湿度</span><span className="mono" style={{ textAlign: 'right' }}>{w.humidity}%</span>
      </div>
    </div>
  );
};

const ROW_TINT = {
  '外出中': { base: 'var(--tint-gaisyutsu)', hover: 'var(--tint-gaisyutsu-hover)' },
  '移動中': { base: 'var(--tint-idou)',      hover: 'var(--tint-idou-hover)' },
  '在席':   { base: 'var(--tint-zaiseki)',   hover: 'var(--tint-zaiseki-hover)' },
  '休み':   { base: 'var(--tint-yasumi)',    hover: 'var(--tint-yasumi-hover)' },
  '直帰':   { base: 'var(--tint-jikitatsu)', hover: 'var(--tint-jikitatsu-hover)' },
};

const MemberRow = ({ m, isOpen, onOpenDetail, updateStaff, openAttach, openCal, now }) => {
  const tint = ROW_TINT[m.status] || ROW_TINT['在席'];
  const [hovering, setHovering] = useState(false);
  const completed = !!m.completedAt;
  const bg = hovering ? tint.hover : tint.base;
  // 今日以降の予定件数（カレンダーボタンのバッジ）
  const todayIso = calIsoOf(now);
  const upcoming = (m.events || []).filter(e => (e.endDate || e.date) >= todayIso).length;
  return (
    <div
      onClick={() => onOpenDetail(m.id)}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      className="sd-table-row"
      style={{
        position: 'relative',
        display: 'grid',
        gridTemplateColumns: '180px 100px 200px 2.2fr 200px 1.2fr 100px',
        alignItems: 'center', gap: 14,
        padding: '12px 20px',
        borderBottom: '1px solid var(--border)',
        cursor: 'pointer',
        background: bg,
        borderLeft: `3px solid ${isOpen ? 'var(--accent)' : 'transparent'}`,
        paddingLeft: isOpen ? 17 : 20,
        boxShadow: isOpen ? 'inset 0 0 0 1px color-mix(in oklab, var(--accent) 40%, transparent)' : 'none',
        transition: 'background 140ms, border-color 140ms, box-shadow 140ms',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Avatar name={m.name} status={m.status} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 14.5 }}>{m.name}</div>
          <div style={{ fontSize: 11.5, color: 'var(--ink-3)', marginTop: 2 }}>{m.role}</div>
        </div>
      </div>

      <div>
        <InlineStatusSelect value={m.status} onChange={(v) => {
          const patch = { status: v };
          if (v === '在席')       patch.place = { special: 'office' };
          else if (v === '休み')   patch.place = { special: 'off' };
          else if (m.place?.special) patch.place = { pref: '', city: '' };
          updateStaff(m.id, patch);
        }} />
      </div>

      <InlinePlace value={m.place} onChange={(v) => updateStaff(m.id, { place: v })} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <InlineText
            value={m.client}
            onChange={(v) => updateStaff(m.id, { client: v })}
            placeholder="例：A社 / 定例訪問 / 打合せ"
            textStyle={{ fontWeight: 700, fontSize: 14.5 }}
            decorationStyle={completed ? { textDecoration: 'line-through', color: 'var(--ink-3)', fontWeight: 500 } : null}
          />
        </div>
        {completed && (
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 4,
            padding: '3px 8px', borderRadius: 999, flexShrink: 0,
            background: 'oklch(0.93 0.06 150)',
            color: 'oklch(0.40 0.14 150)',
            fontSize: 11, fontWeight: 700,
            border: '1px solid color-mix(in oklab, oklch(0.55 0.15 150) 30%, transparent)',
          }}>
            <IconCheck size={11} stroke={2.4} />
            <span className="mono">{m.completedAt}</span>完了
          </span>
        )}
      </div>

      <InlineReturn value={m.back} onChange={(v) => updateStaff(m.id, { back: v })} now={now} />

      <InlineText value={m.memo} onChange={(v) => updateStaff(m.id, { memo: v })}
                  placeholder="ひとことメモ" />

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}
           onClick={(e) => e.stopPropagation()}>
        <CalendarButton count={upcoming} onClick={() => openCal(m.id)} />
        <AttachButton count={m.attachments?.length || 0} onClick={() => openAttach(m.id)} />
      </div>
    </div>
  );
};

const ShareSection = ({ label, accent, children }) => (
  <div style={{
    paddingLeft: 14,
    borderLeft: `3px solid ${accent}`,
  }}>
    <div style={{
      fontSize: 12, fontWeight: 700, color: 'var(--ink-3)',
      letterSpacing: '0.08em', marginBottom: 6,
    }}>{label}</div>
    {children}
  </div>
);

const MemberDetailModal = ({ member, onClose, openAttach, updateStaff, addEvent, removeEvent, onComplete, onClear, now }) => {
  if (!member) return null;
  const s = STATUS_MAP[member.status] || STATUS_MAP['在席'];
  const completed = !!member.completedAt;

  const isOutside = member.place?.pref && !member.place.special;
  const wPref  = isOutside ? member.place.pref : HQ.pref;
  const wLabel = isOutside ? placeLabel(member.place) : HQ.label;
  const placeText = placeLabel(member.place);
  const week = ['日','月','火','水','木','金','土'][now.getDay()];

  const setStatus = (v) => {
    const patch = { status: v };
    if (v === '在席')       patch.place = { special: 'office' };
    else if (v === '休み')   patch.place = { special: 'off' };
    else if (member.place?.special) patch.place = { pref: '', city: '' };
    updateStaff(member.id, patch);
  };

  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, background: 'rgba(28,28,26,0.50)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 300, backdropFilter: 'blur(3px)',
      animation: 'sd-fade-in 180ms ease-out',
    }}>
      <div onClick={(e) => e.stopPropagation()} style={{
        width: '94vw', maxWidth: 1800, maxHeight: '94vh', overflow: 'auto',
        background: 'var(--surface)', borderRadius: 18,
        boxShadow: '0 32px 80px rgba(0,0,0,0.30)',
        border: '1px solid var(--border)',
        animation: 'sd-modal-in 240ms cubic-bezier(0.2, 0.9, 0.3, 1.05)',
        transformOrigin: 'center',
      }}>
        <div style={{
          position: 'relative',
          padding: '32px 36px 28px',
          background: `linear-gradient(165deg, var(--${s.tone}-bg) 0%, color-mix(in oklab, var(--${s.tone}-bg) 50%, var(--surface)) 65%, var(--surface) 100%)`,
          borderTopLeftRadius: 18, borderTopRightRadius: 18,
          borderBottom: '1px solid var(--border)',
        }}>
          <div style={{
            position: 'absolute', left: 0, top: 0, bottom: 0, width: 6,
            background: `var(--${s.tone})`,
            borderTopLeftRadius: 18,
          }} />

          <button onClick={onClose} style={{
            position: 'absolute', top: 18, right: 18,
            width: 36, height: 36, borderRadius: 10, border: '1px solid var(--border)',
            background: 'var(--surface)', color: 'var(--ink-2)', cursor: 'pointer',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: 'var(--shadow-sm)',
          }}><IconX size={16} stroke={1.8} /></button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
            <div style={{
              width: 76, height: 76, borderRadius: '50%',
              background: 'var(--surface)',
              color: `var(--${s.tone})`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 30, fontWeight: 700,
              border: `3px solid var(--${s.tone})`,
              flexShrink: 0,
              boxShadow: 'var(--shadow-sm)',
            }}>{member.name.charAt(0)}</div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 12, color: 'var(--ink-3)', fontWeight: 600, letterSpacing: '0.08em', marginBottom: 4 }}>
                {member.role}・<span className="mono">{member.id}</span>
              </div>
              <div className="serif" style={{ fontSize: 32, fontWeight: 700, lineHeight: 1.1, letterSpacing: '0.02em' }}>
                {member.name}
                <span style={{ fontSize: 18, fontWeight: 500, color: 'var(--ink-2)', marginLeft: 6 }}>さん</span>
              </div>
            </div>
          </div>

          <div style={{ marginTop: 20, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <InlineStatusSelect value={member.status} onChange={setStatus} />
            </div>
            <span style={{ fontSize: 18, color: 'var(--ink-2)' }}>·</span>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '6px 14px 6px 12px', borderRadius: 999,
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              fontSize: 16, fontWeight: 600,
              color: placeText === '—' ? 'var(--ink-3)' : 'var(--ink)',
              boxShadow: 'var(--shadow-sm)',
            }}>
              <IconPin size={15} stroke={1.8} style={{ color: 'var(--ink-3)' }} />
              {placeText === '—' ? '未設定' : placeText}
            </div>
            {completed && (
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                padding: '6px 14px', borderRadius: 999,
                background: 'oklch(0.93 0.06 150)',
                color: 'oklch(0.38 0.14 150)',
                fontSize: 13, fontWeight: 700,
                border: '1px solid color-mix(in oklab, oklch(0.55 0.15 150) 30%, transparent)',
              }}>
                <IconCheck size={13} stroke={2.5} />
                <span className="mono">{member.completedAt}</span>完了
              </span>
            )}
          </div>
        </div>

        {/* 左：本日の所在情報 / 右：予定カレンダー */}
        <div style={{
          padding: '20px 28px 18px',
          display: 'grid', gridTemplateColumns: '360px 1fr', gap: 24,
          alignItems: 'stretch',
        }}>
          <div style={{
            border: '1px solid var(--border)', borderRadius: 14,
            background: 'var(--surface)', overflow: 'hidden',
            boxShadow: 'var(--shadow-sm)',
          }}>
            <div style={{
              padding: '12px 16px', borderBottom: '1px solid var(--border)',
              background: `color-mix(in oklab, var(--${s.tone}) 7%, var(--surface))`,
              display: 'flex', alignItems: 'center', gap: 9,
            }}>
              <span style={{
                padding: '3px 10px', borderRadius: 999,
                background: 'var(--brand)', color: 'var(--brand-ink)',
                fontSize: 11, fontWeight: 700, flexShrink: 0, lineHeight: 1.5,
              }}>今日</span>
              <span className="serif" style={{ fontSize: 15, fontWeight: 700 }}>
                {now.getMonth() + 1}月{now.getDate()}日（{week}）の予定
              </span>
              <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--ink-3)', fontWeight: 500 }}>
                本日の所在・用件
              </span>
            </div>

            <div style={{ padding: '16px 18px 18px', display: 'flex', flexDirection: 'column', gap: 18 }}>
              <ShareSection label="いま何をしている" accent={`var(--${s.tone})`}>
                <InlineText
                  value={member.client}
                  onChange={(v) => updateStaff(member.id, { client: v })}
                  placeholder="例：A社 / 定例訪問 / 打合せ"
                  textStyle={{ fontSize: 19, fontWeight: 700, padding: '8px 10px', lineHeight: 1.35 }}
                  decorationStyle={completed ? { textDecoration: 'line-through', color: 'var(--ink-3)', fontWeight: 500 } : null}
                />
              </ShareSection>

              <ShareSection label="いつ戻る" accent={`var(--${s.tone})`}>
                <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                  <InlineReturn value={member.back}
                                onChange={(v) => updateStaff(member.id, { back: v })}
                                now={now}
                                fontSize={17} />
                </div>
              </ShareSection>

              <ShareSection label="メモ" accent={`var(--${s.tone})`}>
                <InlineText
                  value={member.memo}
                  onChange={(v) => updateStaff(member.id, { memo: v })}
                  placeholder="ひとことメモ"
                  textStyle={{ fontSize: 16, padding: '7px 10px' }}
                />
              </ShareSection>

              <div style={{
                padding: '10px 12px', borderRadius: 12,
                background: 'var(--surface-2)', border: '1px solid var(--border)',
              }}>
                <div style={{
                  fontSize: 11, fontWeight: 700, color: 'var(--ink-3)',
                  letterSpacing: '0.06em', marginBottom: 4,
                }}>場所を変更</div>
                <InlinePlace value={member.place}
                             onChange={(v) => updateStaff(member.id, { place: v })}
                             fontSize={14} />
              </div>

              <WeatherCard pref={wPref} label={wLabel} compact />

              <button onClick={() => { onClose(); openAttach(member.id); }}
                style={{
                  alignSelf: 'flex-start',
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                  padding: '10px 16px', borderRadius: 10,
                  border: '1px solid var(--border-strong)', background: 'var(--surface)',
                  color: 'var(--ink)', fontSize: 13.5, fontWeight: 600, cursor: 'pointer',
                  fontFamily: 'inherit',
                }}>
                <IconPaperclip size={15} stroke={1.8} />
                添付資料{member.attachments?.length ? `（${member.attachments.length}件）` : ''}を開く
              </button>
            </div>
          </div>

          <div style={{
            border: '1px solid var(--border)', borderRadius: 14,
            background: 'var(--surface)', overflow: 'hidden',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex', flexDirection: 'column',
          }}>
            <MemberCalendarPanel key={member.id} member={member} now={now}
                                 addEvent={addEvent} removeEvent={removeEvent} radius={13} />
          </div>
        </div>

        <div style={{
          padding: '14px 22px',
          borderTop: '1px solid var(--border)',
          background: 'var(--surface-2)',
          borderBottomLeftRadius: 18, borderBottomRightRadius: 18,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
        }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => onComplete(member.id)}
              title={completed ? '完了を取り消し' : '作業を完了にする'}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '9px 16px', borderRadius: 8,
                border: '1px solid color-mix(in oklab, oklch(0.55 0.15 150) 35%, transparent)',
                background: completed ? 'oklch(0.94 0.06 150)' : 'oklch(0.42 0.13 150)',
                color: completed ? 'oklch(0.40 0.14 150)' : '#fff',
                fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
              }}>
              <IconCheck size={14} stroke={2.4} />
              {completed ? '完了を取消' : '完了にする'}
            </button>
            <button
              onClick={() => onClear(member.id)}
              title="場所・お客様・案件・戻り予定・メモをクリア"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '9px 14px', borderRadius: 8,
                border: '1px solid var(--border-strong)',
                background: 'var(--surface)',
                color: 'var(--ink-2)',
                fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--accent)'; e.currentTarget.style.borderColor = 'color-mix(in oklab, var(--accent) 40%, transparent)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--ink-2)'; e.currentTarget.style.borderColor = 'var(--border-strong)'; }}
              >
              <IconRefresh size={13} stroke={1.9} />
              クリア
            </button>
          </div>
          <button onClick={onClose} style={{
            padding: '9px 18px', borderRadius: 8,
            border: '1px solid var(--border-strong)',
            background: 'var(--surface)',
            color: 'var(--ink)', fontSize: 13, fontWeight: 600,
            cursor: 'pointer', fontFamily: 'inherit',
          }}>
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
};

export const Dashboard = ({ staff, now, lastUpdate, onRefresh, selectedId, setSelectedId, updateStaff, addAttach, removeAttach, addEvent, removeEvent, onComplete, onClear }) => {
  const counts = Object.fromEntries(STATUS_LIST.map(s => [s.key,
    staff.filter(m => m.status === s.key).length
  ]));
  const total = staff.length;
  const detail = staff.find(m => m.id === selectedId) || null;

  const [attachOpen, setAttachOpen] = useState(null);
  const attachMember = staff.find(m => m.id === attachOpen) || null;

  const [calOpen, setCalOpen] = useState(null);   // カレンダーを開いているメンバー id
  const [calInit, setCalInit] = useState(null);   // 初期選択日（統合カレンダーから飛んだとき）
  const calMember = staff.find(m => m.id === calOpen) || null;
  const openCal = (id, dateIso) => { setCalInit(dateIso || null); setCalOpen(id); };

  return (
    <div className="sd-page" style={{ padding: '0 36px 60px', maxWidth: 1480, margin: '0 auto' }}>
      <div className="sd-sticky-top" style={{
        position: 'sticky',
        top: 'var(--sd-header-height, 68px)',
        zIndex: 20,
        background: 'var(--bg)',
        paddingTop: 28,
      }}>
        <div className="sd-title-row" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 18 }}>
          <div>
            <div className="serif sd-title-text" style={{ fontSize: 22, fontWeight: 700, letterSpacing: '0.02em' }}>本日の所在ボード</div>
            <div className="sd-title-sub" style={{ fontSize: 13, color: 'var(--ink-2)', marginTop: 4 }}>
              誰がどこにいて、いつ戻るのかを社内で共有するボードです
            </div>
          </div>
          <div className="sd-title-actions" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span className="sd-refresh-info" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--ink-2)' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#3aa86b', boxShadow: '0 0 0 3px rgba(58,168,107,0.18)' }} />
              最終更新 <span className="mono" style={{ color: 'var(--ink)' }}>{lastUpdate}</span>
            </span>
            <button onClick={onRefresh} className="sd-refresh-btn" style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '8px 14px', borderRadius: 8,
              border: '1px solid var(--border-strong)', background: 'var(--surface)',
              color: 'var(--ink)', fontSize: 13, fontWeight: 600, cursor: 'pointer',
            }}><IconRefresh size={14} stroke={1.8} /> <span className="sd-refresh-btn-text">更新する</span></button>
          </div>
        </div>

        <div className="sd-stats-grid" style={{ display: 'grid',
          gridTemplateColumns: '200px 1fr 1fr 1fr 1fr 1fr 260px',
          gap: 14, marginBottom: 22 }}>
          <DateCard now={now} className="sd-date-card" />
          <div className="sd-stat-cards-wrap" style={{ display: 'contents' }}>
            <StatCard className="sd-stat-card" tone="gaisyutsu" icon={IconBriefcase} label="外出中" count={counts['外出中']} total={total} />
            <StatCard className="sd-stat-card" tone="idou"      icon={IconCar}       label="移動中" count={counts['移動中']} total={total} />
            <StatCard className="sd-stat-card" tone="zaiseki"   icon={IconLaptop}    label="在席"   count={counts['在席']}   total={total} />
            <StatCard className="sd-stat-card" tone="yasumi"    icon={IconHome}      label="休み"   count={counts['休み']}   total={total} />
            <StatCard className="sd-stat-card" tone="jikitatsu" icon={IconCar}       label="直帰"   count={counts['直帰']}   total={total} />
          </div>
          <WeatherCard className="sd-weather-card" />
        </div>

        <div className="sd-table-header" style={{
          display: 'grid',
          gridTemplateColumns: '180px 100px 200px 2.2fr 200px 1.2fr 100px',
          gap: 14, padding: '14px 20px',
          background: 'var(--surface-2)',
          border: '1px solid var(--border)',
          borderBottom: '1px solid var(--border)',
          fontSize: 12, fontWeight: 600, color: 'var(--ink-2)',
          letterSpacing: '0.02em',
          borderTopLeftRadius: 'var(--radius)', borderTopRightRadius: 'var(--radius)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <IconUser size={14} stroke={1.7} />
            メンバー一覧 <span className="mono" style={{ color: 'var(--ink-3)', fontWeight: 500 }}>{staff.length} 名</span>
          </div>
          <div>状態</div>
          <div>場所</div>
          <div>お客様・案件・用件</div>
          <div>戻り予定</div>
          <div>メモ</div>
          <div style={{ textAlign: 'right' }}>予定・添付</div>
        </div>
      </div>

      <div style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderTop: 'none',
        borderBottomLeftRadius: 'var(--radius)',
        borderBottomRightRadius: 'var(--radius)',
        boxShadow: 'var(--shadow-sm)',
        overflow: 'visible',
      }}>
        {staff.map(m => (
          <MemberRow
            key={m.id} m={m}
            isOpen={selectedId === m.id}
            onOpenDetail={(id) => setSelectedId(id)}
            updateStaff={updateStaff}
            openAttach={setAttachOpen}
            openCal={openCal}
            now={now}
          />
        ))}
        {staff.length === 0 && (
          <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--ink-3)' }}>
            スタッフが登録されていません。「管理画面」から追加してください。
          </div>
        )}
      </div>

      <TeamCalendar staff={staff} now={now} onOpenMember={openCal} />

      <div style={{ marginTop: 18, textAlign: 'center', fontSize: 12, color: 'var(--ink-3)' }}>
        メンバー行をクリックすると詳細カードが開きます。行末のカレンダーボタンから各自の予定（1〜2ヶ月先も可）を入力できます。
      </div>

      <AttachModal member={attachMember}
                   onClose={() => setAttachOpen(null)}
                   addAttach={addAttach} removeAttach={removeAttach} />
      <MemberDetailModal member={detail}
                         onClose={() => setSelectedId(null)}
                         openAttach={setAttachOpen}
                         updateStaff={updateStaff}
                         addEvent={addEvent} removeEvent={removeEvent}
                         onComplete={onComplete}
                         onClear={onClear}
                         now={now} />
      {calMember && (
        <MemberCalendarModal
          key={calMember.id + ':' + (calInit || '')}
          member={calMember} now={now} initDate={calInit}
          onClose={() => setCalOpen(null)}
          addEvent={addEvent} removeEvent={removeEvent}
        />
      )}
    </div>
  );
};
