import React, { useState, useEffect, useRef } from 'react';
import {
  ICONS,
  IconBriefcase, IconBed, IconSun, IconCloud, IconRain, IconUser,
  IconCheck, IconCalendar, IconCar, IconClock, IconPin, IconPaperclip,
  IconX, IconRefresh, IconPencil, IconChat, IconFile, IconUpload, IconTrash,
  IconSettings,
} from './icons.jsx';
import {
  STATUS_LIST, STATUS_MAP, PREFECTURES,
  lookupWeather, placeLabel, backLabel,
} from './data.js';
import { MemberCalendarSectionM, TeamCalendarViewM } from './MobileCalendar.jsx';
import { calIsoOf, calEventsOn, calKind, calMD, calSpanDays } from './calendarCore.js';

// 今日にかかっているカレンダー予定のチップ（案件欄の下に出す）
const TodayEventChipsM = ({ events, now }) => {
  const todays = calEventsOn(events, calIsoOf(now));
  if (!todays.length) return null;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 8 }}>
      {todays.map(e => {
        const k = calKind(e.kind);
        const days = calSpanDays(e);
        return (
          <span key={e.id} style={{
            display: 'inline-flex', alignItems: 'center', gap: 4,
            maxWidth: '100%', minWidth: 0,
            padding: '3px 9px', borderRadius: 999,
            background: `var(--${k.tone}-bg)`, color: `var(--${k.tone})`,
            border: `1px solid color-mix(in oklab, var(--${k.tone}) 22%, transparent)`,
            fontSize: 12, fontWeight: 700, lineHeight: 1.5,
            whiteSpace: 'nowrap', overflow: 'hidden',
          }}>
            <IconCalendar size={11} stroke={1.9} style={{ flexShrink: 0 }} />
            {e.time && <span className="mono" style={{ fontWeight: 600, opacity: 0.85 }}>{e.time}</span>}
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.title}</span>
            {days > 1 && <span style={{ fontSize: 10, fontWeight: 700, opacity: 0.8, flexShrink: 0 }}>{days}日間</span>}
          </span>
        );
      })}
    </div>
  );
};

const pad2 = (n) => String(n).padStart(2, '0');
const isoDate = (d) => `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const nextMonday = (d) => { const day = d.getDay(); const diff = (1 - day + 7) % 7 || 7; return addDays(d, diff); };

function timeContextM(now) {
  const h = now.getHours();
  if (h >= 6 && h < 20) return { icon: IconBriefcase, label: '業務中',   tone: 'oklch(0.52 0.12 240)' };
  return                       { icon: IconBed,       label: '就寝時間', tone: 'oklch(0.62 0.12 280)' };
}

const WX = ({ kind, size = 22 }) => {
  if (kind === 'sun')   return <IconSun   size={size} stroke={1.5} style={{ color: '#e0a23a' }} />;
  if (kind === 'cloud') return <IconCloud size={size} stroke={1.5} style={{ color: '#8c95a3' }} />;
  if (kind === 'rain')  return <IconRain  size={size} stroke={1.5} style={{ color: '#5a86b8' }} />;
  return null;
};

const StatusPill = ({ status, size = 'md' }) => {
  const s = STATUS_MAP[status];
  if (!s) return null;
  const Icon = ICONS[s.icon] || IconUser;
  const big = size === 'lg';
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: big ? 7 : 5,
      padding: big ? '7px 15px' : '5px 11px',
      borderRadius: 999, fontWeight: 700,
      fontSize: big ? 15 : 13,
      color: `var(--${s.tone})`, background: `var(--${s.tone}-bg)`,
      lineHeight: 1, whiteSpace: 'nowrap',
    }}>
      <Icon size={big ? 16 : 13} stroke={1.9} />
      {status}
    </span>
  );
};

const ReturnChip = ({ back, now, big }) => {
  const lab = backLabel(back, now);
  const obj = typeof lab === 'object';
  const t = back?.type;
  const Icon = (t === 'after_today') ? IconCalendar : (t === 'jikitatsu') ? IconCar : IconClock;
  const accent = t === 'after_today';
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      fontSize: big ? 17 : 14, fontWeight: 700,
      color: (lab === '—') ? 'var(--ink-3)' : 'var(--ink)',
    }}>
      <Icon size={big ? 16 : 14} stroke={1.7} style={{ color: accent ? 'var(--accent)' : 'var(--ink-3)' }} />
      {obj ? (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span className="mono">{lab.label}</span>
          {lab.time && <span className="mono" style={{ color: 'var(--ink-2)' }}>{lab.time}</span>}
          {lab.badge && (
            <span style={{
              padding: '2px 8px', borderRadius: 999,
              background: 'oklch(0.96 0.04 75)', color: 'oklch(0.45 0.10 60)',
              fontSize: 12, fontWeight: 700,
            }}>{lab.badge}</span>
          )}
        </span>
      ) : (
        <span className={t === 'today' ? 'mono' : ''}>{lab}</span>
      )}
    </span>
  );
};

const MemberCard = ({ m, now, onOpen }) => {
  const s = STATUS_MAP[m.status] || STATUS_MAP['在席'];
  const completed = !!m.completedAt;
  const placeText = placeLabel(m.place);
  const isOutside = m.place?.pref && !m.place.special;
  const w = isOutside ? lookupWeather(m.place.pref) : null;

  return (
    <button onClick={() => onOpen(m.id)}
      style={{
        display: 'block', width: '100%', textAlign: 'left',
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderLeft: `6px solid var(--${s.tone})`,
        borderRadius: 16,
        padding: '16px',
        boxShadow: 'var(--shadow-sm)',
        cursor: 'pointer', fontFamily: 'inherit', color: 'var(--ink)',
      }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 46, height: 46, borderRadius: '50%',
          background: `var(--${s.tone}-bg)`, color: `var(--${s.tone})`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 700, fontSize: 19, flexShrink: 0,
          border: `1.5px solid color-mix(in oklab, var(--${s.tone}) 30%, transparent)`,
        }}>{m.name.charAt(0)}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 20, fontWeight: 700, lineHeight: 1.15 }}>{m.name}</div>
          <div style={{ fontSize: 12.5, color: 'var(--ink-3)', marginTop: 2 }}>{m.role}</div>
        </div>
        <StatusPill status={m.status} size="lg" />
      </div>

      <div style={{
        marginTop: 14, fontSize: 18, fontWeight: 700, lineHeight: 1.4,
        color: completed ? 'var(--ink-3)' : 'var(--ink)',
        textDecoration: completed ? 'line-through' : 'none',
        wordBreak: 'break-word',
      }}>
        {m.client || <span style={{ color: 'var(--ink-3)', fontWeight: 500 }}>予定なし</span>}
        {completed && (
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 3, marginLeft: 8,
            padding: '2px 9px', borderRadius: 999, verticalAlign: 'middle',
            background: 'oklch(0.93 0.06 150)', color: 'oklch(0.40 0.14 150)',
            fontSize: 12, fontWeight: 700,
          }}>
            <IconCheck size={11} stroke={2.6} /><span className="mono">{m.completedAt}</span>完了
          </span>
        )}
        <TodayEventChipsM events={m.events} now={now} />
      </div>

      <div style={{
        marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <IconPin size={16} stroke={1.7} style={{ color: 'var(--ink-3)', flexShrink: 0 }} />
          <span style={{
            fontSize: 15, fontWeight: 600,
            color: placeText === '—' ? 'var(--ink-3)' : 'var(--ink)',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>{placeText === '—' ? '—' : placeText}</span>
          {w && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, marginLeft: 2, flexShrink: 0 }}>
              <WX kind={w.kind} size={16} />
              <span className="mono" style={{ fontSize: 13, color: 'var(--ink-2)' }}>{w.temp}℃</span>
            </span>
          )}
        </div>
        <ReturnChip back={m.back} now={now} big />
      </div>
    </button>
  );
};

const SummaryStrip = ({ staff }) => {
  const counts = Object.fromEntries(STATUS_LIST.map(s => [s.key, staff.filter(m => m.status === s.key).length]));
  return (
    <div style={{ display: 'flex', gap: 7, overflowX: 'auto', padding: '0 16px 2px', WebkitOverflowScrolling: 'touch' }}>
      {STATUS_LIST.map(s => {
        const Icon = ICONS[s.icon] || IconUser;
        const n = counts[s.key];
        return (
          <div key={s.key} style={{
            flex: '0 0 auto',
            display: 'flex', alignItems: 'center', gap: 7,
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 999, padding: '6px 12px',
            boxShadow: 'var(--shadow-sm)',
          }}>
            <Icon size={14} stroke={1.9} style={{ color: `var(--${s.tone})` }} />
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-2)' }}>{s.key}</span>
            <span className="serif" style={{ fontSize: 18, fontWeight: 700, lineHeight: 1, color: n ? `var(--${s.tone})` : 'var(--ink-3)' }}>
              {n}
            </span>
          </div>
        );
      })}
    </div>
  );
};

const sheetField = {
  width: '100%', padding: '11px 12px', borderRadius: 10,
  border: '1px solid var(--border-strong)', background: 'var(--surface)',
  fontSize: 16, color: 'var(--ink)', outline: 'none', fontFamily: 'inherit',
};

const DetailSheet = ({ member, now, initDate, onClose, updateStaff, onComplete, onClear, openAttach, addEvent, removeEvent }) => {
  const [closing, setClosing] = useState(false);
  const [editing, setEditing] = useState(null);
  const close = () => { setClosing(true); setTimeout(onClose, 220); };
  if (!member) return null;

  const s = STATUS_MAP[member.status] || STATUS_MAP['在席'];
  const completed = !!member.completedAt;
  // 場所行に添える天気（外出先のみ表示）。時刻・天気のカードは画面上部のヘッダーと
  // 重複するため、カレンダーに置き換えて廃止した。
  const isOutside = member.place?.pref && !member.place.special;
  const w = isOutside ? lookupWeather(member.place.pref) : null;

  const setStatus = (v) => {
    const patch = { status: v };
    if (v === '在席')      patch.place = { special: 'office' };
    else if (v === '休み')  patch.place = { special: 'off' };
    else if (member.place?.special) patch.place = { pref: '', city: '' };
    updateStaff(member.id, patch);
  };

  const todaysEvents = calEventsOn(member.events, calIsoOf(now));

  // 予定の用件を「お客様・案件・用件」に写す。既存の入力を黙って消さない。
  const applyEventToClient = (e) => {
    const current = (member.client || '').trim();
    if (current && current !== e.title
        && !confirm(`「お客様・案件・用件」を書き換えますか？\n\n現在：${current}\n変更後：${e.title}`)) return;
    updateStaff(member.id, { client: e.title });
  };

  const back = member.back || { type: 'undecided' };
  const setBack = (b) => updateStaff(member.id, { back: b });

  const special = member.place?.special;
  const prefValue = special === 'office' ? '__office' : special === 'off' ? '__off' : (member.place?.pref || '');
  const setPref = (v) => {
    if (v === '__office') updateStaff(member.id, { place: { special: 'office' } });
    else if (v === '__off') updateStaff(member.id, { place: { special: 'off' } });
    else updateStaff(member.id, { place: { pref: v, city: member.place?.city || '' } });
  };

  return (
    <div onClick={close} style={{
      position: 'fixed', inset: 0, zIndex: 1100,
      background: 'rgba(20,20,20,0.40)',
      display: 'flex', alignItems: 'flex-end',
      animation: closing ? 'sheet-fade-out 200ms ease forwards' : 'sheet-fade-in 200ms ease',
    }}>
      <div onClick={(e) => e.stopPropagation()} style={{
        width: '100%', maxHeight: '90vh', overflow: 'auto',
        background: 'var(--bg)',
        borderTopLeftRadius: 24, borderTopRightRadius: 24,
        boxShadow: '0 -10px 40px rgba(0,0,0,0.25)',
        animation: closing ? 'sheet-down 220ms cubic-bezier(0.4,0,1,1) forwards' : 'sheet-up 280ms cubic-bezier(0.16,1,0.3,1)',
        paddingBottom: 'calc(env(safe-area-inset-bottom) + 88px)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 0 4px' }}>
          <div style={{ width: 40, height: 5, borderRadius: 99, background: 'var(--border-strong)' }} />
        </div>

        <div style={{
          position: 'relative', padding: '14px 20px 18px',
          background: `linear-gradient(170deg, var(--${s.tone}-bg) 0%, transparent 90%)`,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 56, height: 56, borderRadius: '50%',
              background: 'var(--surface)', color: `var(--${s.tone})`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 24, fontWeight: 700, flexShrink: 0,
              border: `2px solid var(--${s.tone})`,
            }}>{member.name.charAt(0)}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="serif" style={{ fontSize: 24, fontWeight: 700 }}>{member.name}</div>
              <div style={{ fontSize: 12.5, color: 'var(--ink-2)', marginTop: 2 }}>
                {member.role} ・ <span className="mono">{member.id}</span>
              </div>
            </div>
            <button onClick={close} style={{
              width: 36, height: 36, borderRadius: 10, border: '1px solid var(--border)',
              background: 'var(--surface)', color: 'var(--ink-2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
            }}><IconX size={16} stroke={1.9} /></button>
          </div>
        </div>

        <div style={{ padding: '4px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{
            borderRadius: 18, overflow: 'hidden',
            border: `1px solid color-mix(in oklab, var(--${s.tone}) 28%, var(--border))`,
            background: `linear-gradient(170deg, var(--${s.tone}-bg) 0%, var(--surface) 78%)`,
          }}>
            <div style={{
              padding: '12px 16px',
              borderBottom: `1px solid color-mix(in oklab, var(--${s.tone}) 18%, var(--border))`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <button onClick={() => setEditing(editing === 'status' ? null : 'status')}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer' }}>
                  <StatusPill status={member.status} size="lg" />
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: 'var(--ink-3)', fontSize: 11.5, fontWeight: 700 }}>
                    <IconPencil size={12} stroke={1.8} />{editing === 'status' ? '閉じる' : '変更'}
                  </span>
                </button>
                {completed && (
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    padding: '4px 11px', borderRadius: 999,
                    background: 'oklch(0.93 0.06 150)', color: 'oklch(0.38 0.14 150)',
                    fontSize: 12.5, fontWeight: 700,
                  }}>
                    <IconCheck size={12} stroke={2.6} /><span className="mono">{member.completedAt}</span>完了
                  </span>
                )}
              </div>
              {editing === 'status' && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 12 }}>
                  {STATUS_LIST.map(opt => {
                    const Icon = ICONS[opt.icon] || IconUser;
                    const active = opt.key === member.status;
                    return (
                      <button key={opt.key} onClick={() => { setStatus(opt.key); setEditing(null); }}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 6,
                          padding: '8px 13px', borderRadius: 999,
                          border: active ? `1.5px solid var(--${opt.tone})` : '1.5px solid var(--border)',
                          background: active ? `var(--${opt.tone}-bg)` : 'var(--surface)',
                          color: active ? `var(--${opt.tone})` : 'var(--ink-2)',
                          fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
                        }}>
                        <Icon size={14} stroke={1.9} />{opt.key}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div style={{ padding: '16px 18px 18px' }}>
              <button onClick={() => setEditing(editing === 'place' ? null : 'place')}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
                  width: '100%', textAlign: 'left', border: 'none', background: 'transparent',
                  padding: 0, cursor: 'pointer',
                }}>
                <IconPin size={20} stroke={1.8} style={{ color: `var(--${s.tone})`, flexShrink: 0 }} />
                <span style={{
                  fontSize: 22, fontWeight: 700, lineHeight: 1.2,
                  color: placeLabel(member.place) === '—' ? 'var(--ink-3)' : 'var(--ink)',
                }}>
                  {placeLabel(member.place) === '—' ? '場所 未設定' : placeLabel(member.place)}
                </span>
                {w && isOutside && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <WX kind={w.kind} size={20} />
                    <span className="mono" style={{ fontSize: 16, fontWeight: 700, color: 'var(--ink-2)' }}>{w.temp}℃</span>
                  </span>
                )}
                <IconPencil size={13} stroke={1.8} style={{ color: 'var(--ink-3)', marginLeft: 'auto' }} />
              </button>
              {editing === 'place' && (
                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <select value={prefValue} onChange={(e) => setPref(e.target.value)}
                    style={{ ...sheetField, flex: '0 0 44%', appearance: 'none',
                      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2710%27 height=%276%27 viewBox=%270 0 10 6%27%3E%3Cpath d=%27M1 1l4 4 4-4%27 stroke=%27%238c8a82%27 stroke-width=%271.4%27 fill=%27none%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E")`,
                      backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', paddingRight: 30 }}>
                    <option value="">県を選択</option>
                    <option value="__office">社内</option>
                    <option value="__off">休み</option>
                    {PREFECTURES.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <input value={member.place?.city || ''} disabled={!!special}
                    placeholder={special ? '—' : '市区町村'} spellCheck={false}
                    onChange={(e) => updateStaff(member.id, { place: { pref: member.place?.pref || '', city: e.target.value } })}
                    style={{ ...sheetField, flex: 1, opacity: special ? 0.5 : 1 }} />
                </div>
              )}

              <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
                <div style={{
                  width: 4, alignSelf: 'stretch', borderRadius: 4,
                  background: `var(--${s.tone})`, flexShrink: 0, opacity: 0.5,
                }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-3)', letterSpacing: '0.08em', marginBottom: 6, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    お客様・案件・用件 <IconPencil size={11} stroke={1.8} />
                  </div>
                  {editing === 'client' ? (
                    <textarea value={member.client || ''} rows={3} autoFocus
                      placeholder="例：A社 / 定例訪問 / 打合せ" spellCheck={false}
                      onBlur={() => setEditing(null)}
                      onChange={(e) => updateStaff(member.id, { client: e.target.value })}
                      style={{
                        width: '100%', resize: 'none', fontFamily: 'inherit',
                        fontSize: 21, fontWeight: 700, lineHeight: 1.4, color: 'var(--ink)',
                        background: 'var(--surface)',
                        border: '1px solid var(--border-strong)', borderRadius: 12,
                        padding: '10px 12px', outline: 'none',
                      }} />
                  ) : (
                    <div onClick={() => setEditing('client')}
                      style={{
                        fontSize: 21, fontWeight: 700, lineHeight: 1.4,
                        color: completed ? 'var(--ink-3)' : (member.client ? 'var(--ink)' : 'var(--ink-3)'),
                        textDecoration: completed ? 'line-through' : 'none',
                        wordBreak: 'break-word', cursor: 'text', minHeight: 28,
                      }}>
                      {member.client || <span style={{ fontWeight: 500 }}>予定なし（タップで入力）</span>}
                    </div>
                  )}
                  {/* カレンダーに入れた今日の予定。用件（client）とは別データなので
                      ここに見せて、タップ 1 回で用件へ写せるようにする。 */}
                  {todaysEvents.map(e => {
                    const k = calKind(e.kind);
                    const days = calSpanDays(e);
                    return (
                      <div key={e.id} style={{
                        display: 'flex', alignItems: 'center', gap: 8, marginTop: 8,
                        padding: '8px 10px', borderRadius: 11,
                        background: 'var(--surface-2)', border: '1px solid var(--border)',
                      }}>
                        <span style={{
                          padding: '2px 8px', borderRadius: 999, flexShrink: 0,
                          background: `var(--${k.tone}-bg)`, color: `var(--${k.tone})`,
                          fontSize: 10.5, fontWeight: 700, lineHeight: 1.4,
                        }}>{k.key}</span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 14, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.title}</div>
                          {(e.time || days > 1) && (
                            <div className="mono" style={{ fontSize: 11, color: 'var(--ink-3)', marginTop: 1 }}>
                              {days > 1 ? `${calMD(e.date)}〜${calMD(e.endDate)}・${days}日間${e.time ? `・${e.time}` : ''}` : e.time}
                            </div>
                          )}
                        </div>
                        <button onClick={() => applyEventToClient(e)}
                          style={{
                            flexShrink: 0, padding: '7px 11px', borderRadius: 9,
                            border: '1px solid var(--border-strong)', background: 'var(--surface)',
                            color: 'var(--ink-2)', fontSize: 12, fontWeight: 700,
                            cursor: 'pointer', fontFamily: 'inherit',
                          }}>用件に反映</button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{
                marginTop: 16, paddingTop: 14,
                borderTop: '1px solid color-mix(in oklab, var(--ink-3) 16%, transparent)',
              }}>
                <button onClick={() => setEditing(editing === 'return' ? null : 'return')}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
                    width: '100%', border: 'none', background: 'transparent', padding: 0, cursor: 'pointer',
                  }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink-3)', letterSpacing: '0.04em', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    戻り予定 <IconPencil size={12} stroke={1.8} />
                  </span>
                  <ReturnChip back={member.back} now={now} big />
                </button>
                {editing === 'return' && (
                  <div style={{ marginTop: 10 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginBottom: 10 }}>
                      {[
                        { id: 'today', label: '本日中' },
                        { id: 'after_today', label: '後日' },
                        { id: 'jikitatsu', label: '直帰' },
                        { id: 'undecided', label: '未定' },
                        { id: 'none', label: '—' },
                      ].map(t => {
                        const active = back.type === t.id;
                        return (
                          <button key={t.id} onClick={() => {
                            if (t.id === 'today') setBack({ type: 'today', time: back.time || '17:00' });
                            else if (t.id === 'after_today') setBack({ type: 'after_today', date: back.date || isoDate(addDays(now,1)), time: back.time });
                            else setBack({ type: t.id });
                          }} style={{
                            padding: '8px 14px', borderRadius: 999,
                            border: active ? '1.5px solid var(--brand)' : '1.5px solid var(--border)',
                            background: active ? 'var(--brand)' : 'var(--surface)',
                            color: active ? 'var(--brand-ink)' : 'var(--ink-2)',
                            fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
                          }}>{t.label}</button>
                        );
                      })}
                    </div>
                    {back.type === 'today' && (
                      <input type="time" value={back.time || ''} onChange={(e) => setBack({ type: 'today', time: e.target.value })} style={sheetField} />
                    )}
                    {back.type === 'after_today' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <input type="date" value={back.date || ''} min={isoDate(now)}
                          onChange={(e) => setBack({ ...back, type: 'after_today', date: e.target.value })} style={sheetField} />
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {[{lab:'明日',d:addDays(now,1)},{lab:'明後日',d:addDays(now,2)},{lab:'来週月曜',d:nextMonday(now)},{lab:'1週間後',d:addDays(now,7)}].map(q => (
                            <button key={q.lab} onClick={() => setBack({ ...back, type: 'after_today', date: isoDate(q.d) })}
                              style={{ padding: '7px 12px', borderRadius: 999, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--ink-2)', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>{q.lab}</button>
                          ))}
                        </div>
                        <input type="time" value={back.time || ''} onChange={(e) => setBack({ ...back, type: 'after_today', time: e.target.value })} style={sheetField} placeholder="戻り時刻（任意）" />
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-3)', letterSpacing: '0.08em', marginBottom: 6, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <IconChat size={12} stroke={1.8} /> メモ
                </div>
                <input value={member.memo || ''} placeholder="ひとことメモ" spellCheck={false}
                  onChange={(e) => updateStaff(member.id, { memo: e.target.value })}
                  style={{
                    width: '100%', fontFamily: 'inherit', fontSize: 15, color: 'var(--ink)',
                    background: 'var(--surface)', border: '1px solid var(--border)',
                    borderRadius: 12, padding: '10px 12px', outline: 'none',
                  }} />
              </div>
            </div>
          </div>

          {/* 予定カレンダー（個人）：この場で閲覧・追加・削除 */}
          <MemberCalendarSectionM member={member} now={now} initDate={initDate}
                                  addEvent={addEvent} removeEvent={removeEvent} />

          <button onClick={() => openAttach(member.id)} style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            padding: '13px', borderRadius: 12, border: '1px solid var(--border-strong)',
            background: 'var(--surface)', color: 'var(--ink)', fontSize: 14, fontWeight: 600,
            cursor: 'pointer', fontFamily: 'inherit',
          }}>
            <IconPaperclip size={16} stroke={1.8} />
            添付資料{member.attachments?.length ? `（${member.attachments.length}件）` : ''}
          </button>
        </div>

        <div style={{
          position: 'sticky', bottom: 0,
          marginTop: 18, padding: '12px 20px calc(env(safe-area-inset-bottom) + 16px)',
          background: 'var(--surface)', borderTop: '1px solid var(--border)',
          display: 'flex', gap: 10,
        }}>
          <button onClick={() => onComplete(member.id)} style={{
            flex: 2, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
            padding: '14px', borderRadius: 12, border: 'none',
            background: completed ? 'oklch(0.94 0.06 150)' : 'oklch(0.42 0.13 150)',
            color: completed ? 'oklch(0.38 0.14 150)' : '#fff',
            fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
          }}>
            <IconCheck size={17} stroke={2.4} />{completed ? '完了を取消' : '完了にする'}
          </button>
          <button onClick={() => onClear(member.id)} style={{
            flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            padding: '14px', borderRadius: 12, border: '1px solid var(--border-strong)',
            background: 'var(--surface)', color: 'var(--ink-2)',
            fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
          }}>
            <IconRefresh size={15} stroke={1.9} />クリア
          </button>
        </div>
      </div>
    </div>
  );
};

const fmtSize = (n) => n < 1024 ? `${n} B` : n < 1048576 ? `${(n/1024).toFixed(0)} KB` : `${(n/1048576).toFixed(1)} MB`;

const AttachSheet = ({ member, onClose, addAttach, removeAttach }) => {
  const fileRef = useRef(null);
  if (!member) return null;
  const onPick = (e) => {
    Array.from(e.target.files || []).forEach(f => {
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      addAttach(member.id, { name: f.name, size: f.size, type: ext, date: isoDate(new Date()) });
    });
    e.target.value = '';
  };
  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, zIndex: 1200, background: 'rgba(20,20,20,0.45)',
      display: 'flex', alignItems: 'flex-end', animation: 'sheet-fade-in 180ms ease',
    }}>
      <div onClick={(e) => e.stopPropagation()} style={{
        width: '100%', maxHeight: '80vh', overflow: 'auto', background: 'var(--bg)',
        borderTopLeftRadius: 24, borderTopRightRadius: 24,
        animation: 'sheet-up 260ms cubic-bezier(0.16,1,0.3,1)',
        padding: '10px 20px calc(env(safe-area-inset-bottom) + 24px)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4px 0 12px' }}>
          <div style={{ width: 40, height: 5, borderRadius: 99, background: 'var(--border-strong)' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ fontSize: 17, fontWeight: 700 }}>添付資料 <span style={{ color: 'var(--ink-3)', fontWeight: 500, fontSize: 14 }}>{member.name}</span></div>
          <button onClick={onClose} style={{ width: 34, height: 34, borderRadius: 9, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--ink-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><IconX size={15} stroke={1.9} /></button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {member.attachments?.length ? member.attachments.map(a => (
            <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--surface)' }}>
              <IconFile size={22} stroke={1.6} style={{ color: 'var(--ink-3)', flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14.5, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.name}</div>
                <div className="mono" style={{ fontSize: 11.5, color: 'var(--ink-3)', marginTop: 2 }}>{fmtSize(a.size)} · {a.date}</div>
              </div>
              <button onClick={() => { if (confirm(`${a.name} を削除しますか？`)) removeAttach(member.id, a.id); }}
                style={{ width: 34, height: 34, borderRadius: 9, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}>
                <IconTrash size={15} stroke={1.7} /></button>
            </div>
          )) : (
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--ink-3)', fontSize: 14, border: '1px dashed var(--border)', borderRadius: 12 }}>添付ファイルはありません</div>
          )}
          <button onClick={() => fileRef.current?.click()} style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            padding: '13px', borderRadius: 12, border: '1px dashed var(--border-strong)',
            background: 'var(--surface)', color: 'var(--ink-2)', fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
          }}><IconUpload size={16} stroke={1.8} />ファイルをアップロード</button>
          <input ref={fileRef} type="file" multiple style={{ display: 'none' }} onChange={onPick} />
        </div>
      </div>
    </div>
  );
};

export const MobileApp = ({ staff, now, updateStaff, addAttach, removeAttach, addEvent, removeEvent, onComplete, onClear, onSwitchToAdmin }) => {
  const [openId, setOpenId] = useState(null);
  const [openIso, setOpenIso] = useState(null); // 統合カレンダーからタップして来た日付
  const [attachId, setAttachId] = useState(null);
  const [view, setView] = useState('board'); // 'board' | 'calendar'
  // 統合カレンダーの表示月と選択日は MobileApp が持つ。タブを往復しても
  // 「来月を見ていた」状態が消えないようにするため。
  const [calYm, setCalYm] = useState(() => ({ y: now.getFullYear(), m: now.getMonth() }));
  const [calSelected, setCalSelected] = useState(() => calIsoOf(now));

  const ctx = timeContextM(now);
  const TimeIcon = ctx.icon;
  const week = ['日','月','火','水','木','金','土'][now.getDay()];
  const openMember = staff.find(s => s.id === openId) || null;
  const attachMember = staff.find(s => s.id === attachId) || null;

  return (
    <div style={{
      height: '100vh', display: 'flex', flexDirection: 'column',
      background: 'var(--bg)', position: 'relative', overflow: 'hidden',
    }}>
      <div style={{
        background: 'var(--brand)', color: 'var(--brand-ink)',
        padding: 'calc(env(safe-area-inset-top) + 10px) 16px 10px',
        flexShrink: 0,
        display: 'flex', alignItems: 'center', gap: 11,
      }}>
        <img src="/assets/sakurai-logo-mark.png" alt="桜井電装"
             style={{ height: 26, width: 'auto', filter: 'invert(1) brightness(1.05)' }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="serif" style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.15 }}>株式会社 桜井電装</div>
          <div style={{ fontSize: 11, opacity: 0.7 }}>所在ボード ・ {now.getMonth()+1}/{now.getDate()}（{week}）</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="serif mono" style={{ fontSize: 20, fontWeight: 700, lineHeight: 1 }}>
            {pad2(now.getHours())}<span style={{ opacity: 0.5 }}>:</span>{pad2(now.getMinutes())}
          </div>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            padding: '5px 10px', borderRadius: 999,
            background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.18)',
          }}>
            <TimeIcon size={13} stroke={1.9} />
            <span style={{ fontSize: 12, fontWeight: 700 }}>{ctx.label}</span>
          </div>
          {onSwitchToAdmin && (
            <button onClick={onSwitchToAdmin} title="管理画面"
              style={{
                width: 30, height: 30, borderRadius: 8,
                background: 'rgba(255,255,255,0.10)', border: '1px solid rgba(255,255,255,0.18)',
                color: 'var(--brand-ink)', cursor: 'pointer',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              }}>
              <IconSettings size={14} stroke={1.7} />
            </button>
          )}
        </div>
      </div>

      {/* タブ：所在ボード / 予定カレンダー */}
      <div style={{ flexShrink: 0, padding: '10px 16px 0', background: 'var(--bg)' }}>
        <div style={{
          display: 'flex', padding: 3,
          background: 'var(--bg-2)', borderRadius: 13,
          border: '1px solid var(--border)',
        }}>
          {[
            { id: 'board',    label: '所在ボード',     icon: IconUser },
            { id: 'calendar', label: '予定カレンダー', icon: IconCalendar },
          ].map(t => {
            const active = view === t.id;
            const TabIcon = t.icon;
            return (
              <button key={t.id} onClick={() => setView(t.id)} style={{
                flex: 1, padding: '11px 0', borderRadius: 10, border: 'none',
                background: active ? 'var(--surface)' : 'transparent',
                color: active ? 'var(--ink)' : 'var(--ink-3)',
                boxShadow: active ? 'var(--shadow-sm)' : 'none',
                fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              }}>
                <TabIcon size={15} stroke={1.9} />{t.label}
              </button>
            );
          })}
        </div>
      </div>

      {view === 'board' && (
        <div style={{
          flexShrink: 0,
          padding: '10px 0 10px',
          background: 'var(--bg)',
          borderBottom: '1px solid var(--border)',
        }}>
          <SummaryStrip staff={staff} />
        </div>
      )}

      <div style={{ flex: 1, overflow: 'auto', WebkitOverflowScrolling: 'touch' }}>
        {view === 'board' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '12px 16px 24px' }}>
            {staff.map(m => (
              <MemberCard key={m.id} m={m} now={now}
                onOpen={(id) => { setOpenIso(null); setOpenId(id); }} />
            ))}
            {staff.length === 0 && (
              <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--ink-3)' }}>
                スタッフが登録されていません。
              </div>
            )}
          </div>
        ) : (
          <TeamCalendarViewM staff={staff} now={now}
            ym={calYm} setYm={setCalYm} selected={calSelected} setSelected={setCalSelected}
            onOpenMember={(id, iso) => { setOpenIso(iso || null); setOpenId(id); }} />
        )}
      </div>

      {openMember && (
        <DetailSheet key={openMember.id + ':' + (openIso || '')}
          member={openMember} now={now} initDate={openIso}
          onClose={() => setOpenId(null)}
          updateStaff={updateStaff} onComplete={onComplete} onClear={onClear}
          addEvent={addEvent} removeEvent={removeEvent}
          openAttach={(id) => { setAttachId(id); setOpenId(null); }} />
      )}
      {attachMember && (
        <AttachSheet member={attachMember} onClose={() => setAttachId(null)}
          addAttach={addAttach} removeAttach={removeAttach} />
      )}
    </div>
  );
};
