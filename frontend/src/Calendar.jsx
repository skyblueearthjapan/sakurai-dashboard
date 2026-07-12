// ====== 予定カレンダー（個人カレンダー + 全員統合ビュー）PC版 ======
import React, { useState } from 'react';
import { IconCalendar, IconTrash, IconPlus, IconX, IconArrowL } from './icons.jsx';
import { EVENT_KINDS } from './data.js';
import { Avatar } from './Avatar.jsx';
import {
  CAL_WEEKDAYS, calIsoOf, calParseIso, calAddDaysIso, calMatrix, calMD, calDateLabel,
  calDateColor, calKind, calSortEvents, calSpanDays, calExpandEvents, calWeekSegments,
  calChipRadius, calSurname, calTeamByDate, calTeamSpanEvents,
} from './calendarCore.js';
import { MAX_SPAN_DAYS, friendlyFail, confirmDeleteEvent } from './eventUi.js';

// セルをまたいでつながる連続バー。最終日は矢印形の終端＋「◯日間」で一つの用事だと伝える
export const CalSpanBar = ({ seg, name }) => {
  const k = calKind(seg.e.kind);
  const days = calSpanDays(seg.e);
  const isEnd = !seg.contAfter;
  return (
    <div style={{
      gridColumn: `${seg.s + 1} / ${seg.f + 2}`,
      gridRow: seg.lane + 1,
      display: 'flex', alignItems: 'center', gap: 4,
      background: `var(--${k.tone}-bg)`,
      color: `var(--${k.tone})`,
      fontSize: 10.5, fontWeight: 700, lineHeight: 1,
      minWidth: 0,
      padding: isEnd ? '0 15px 0 7px' : '0 7px',
      marginLeft: seg.contBefore ? 0 : 5,
      marginRight: seg.contAfter ? 0 : 5,
      borderRadius: seg.contBefore ? 0 : '9px 0 0 9px',
      clipPath: isEnd
        ? 'polygon(0 0, calc(100% - 8px) 0, 100% 50%, calc(100% - 8px) 100%, 0 100%)'
        : 'none',
      overflow: 'hidden', whiteSpace: 'nowrap',
      boxShadow: `inset 0 0 0 1px color-mix(in oklab, var(--${k.tone}) 25%, transparent)`,
    }}>
      {seg.contBefore
        ? <span style={{ flexShrink: 0, opacity: 0.8 }}>«</span>
        : <span style={{ width: 6, height: 6, borderRadius: '50%', background: `var(--${k.tone})`, flexShrink: 0 }} />}
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {name ? `${name}　` : ''}{seg.e.title}
      </span>
      <span style={{ marginLeft: 'auto', flexShrink: 0, fontSize: 9.5, fontWeight: 700, opacity: 0.85 }}>
        {isEnd ? `${days}日間` : '»'}
      </span>
    </div>
  );
};

export const CalMonthNav = ({ label, onPrev, onNext, onToday }) => {
  const navBtn = {
    width: 30, height: 30, borderRadius: 8,
    border: '1px solid var(--border-strong)', background: 'var(--surface)',
    color: 'var(--ink-2)', cursor: 'pointer',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: 'inherit',
  };
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <button onClick={onPrev} style={navBtn} title="前の月">
        <IconArrowL size={14} stroke={1.9} />
      </button>
      <span className="serif" style={{ fontSize: 16, fontWeight: 700, minWidth: 110, textAlign: 'center', letterSpacing: '0.02em' }}>
        {label}
      </span>
      <button onClick={onNext} style={navBtn} title="次の月">
        <IconArrowL size={14} stroke={1.9} style={{ transform: 'scaleX(-1)' }} />
      </button>
      <button onClick={onToday} style={{
        marginLeft: 2, padding: '6px 12px', borderRadius: 8,
        border: '1px solid var(--border-strong)', background: 'var(--surface)',
        color: 'var(--ink-2)', fontSize: 12, fontWeight: 600, cursor: 'pointer',
        fontFamily: 'inherit',
      }}>今月</button>
    </div>
  );
};

export const CalLegend = () => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
    {EVENT_KINDS.map(k => (
      <span key={k.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: 'var(--ink-2)', fontWeight: 500 }}>
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: `var(--${k.tone})`, flexShrink: 0 }} />
        {k.key}
      </span>
    ))}
  </div>
);

export const CalKindChip = ({ kind }) => {
  const k = calKind(kind);
  return (
    <span style={{
      padding: '2px 8px', borderRadius: 999, flexShrink: 0,
      background: `var(--${k.tone}-bg)`, color: `var(--${k.tone})`,
      fontSize: 10.5, fontWeight: 700, lineHeight: 1.4, whiteSpace: 'nowrap',
    }}>{k.key}</span>
  );
};

// ============================================================
// 個人カレンダーパネル（詳細モーダル埋め込み・単体モーダルの両方で使用）
// ============================================================
export const MemberCalendarPanel = ({ member, now, initDate, addEvent, removeEvent, radius = 0 }) => {
  const todayIso = calIsoOf(now);
  const init = calParseIso(initDate || todayIso);
  const [ym, setYm] = useState({ y: init.getFullYear(), m: init.getMonth() });
  const [selected, setSelected] = useState(initDate || todayIso);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [kind, setKind] = useState('訪問');
  const [endDate, setEndDate] = useState(''); // 連日予定の終了日（任意）
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(() => new Set());

  const weeks = calMatrix(ym.y, ym.m);
  const events = member.events || [];
  const byDate = calExpandEvents(events);
  Object.values(byDate).forEach(calSortEvents);
  const dayEvents = byDate[selected] || [];

  const selectDay = (d) => {
    setSelected(calIsoOf(d));
    setEndDate('');
    if (d.getMonth() !== ym.m || d.getFullYear() !== ym.y) setYm({ y: d.getFullYear(), m: d.getMonth() });
  };
  // 月を移動したら選択日も新しい月へ連れて行く。置いていくと、画面に見えていない
  // 前の月の日付に予定が追加されてしまう。
  const goMonth = (y, m) => {
    setYm({ y, m });
    const prefix = `${y}-${String(m + 1).padStart(2, '0')}`;
    if (!selected.startsWith(prefix)) {
      setSelected(todayIso.startsWith(prefix) ? todayIso : `${prefix}-01`);
      setEndDate('');
    }
  };
  // 選択日を変える操作では必ず endDate も捨てる。残すと、別の日に設定した終了日が
  // そのまま効いて、意図しない連日予定になってしまう。
  const goToday = () => {
    setYm({ y: now.getFullYear(), m: now.getMonth() });
    setSelected(todayIso);
    setEndDate('');
  };

  const maxEnd = calAddDaysIso(selected, MAX_SPAN_DAYS - 1);
  const spanTooLong = !!endDate && endDate > maxEnd;

  const submit = () => {
    const t = title.trim();
    if (!t || busy || spanTooLong) return;
    setBusy(true);
    Promise.resolve(addEvent(member.id, {
      date: selected, title: t, time: time || null, kind,
      endDate: (endDate && endDate > selected) ? endDate : null,
    }))
      .then(() => { setTitle(''); setTime(''); setEndDate(''); })
      .catch(friendlyFail('追加'))
      .finally(() => setBusy(false));
  };

  const onDelete = (e) => {
    if (deleting.has(e.id) || !confirmDeleteEvent(e)) return;
    setDeleting(prev => new Set(prev).add(e.id));
    Promise.resolve(removeEvent(member.id, e.id))
      .catch(friendlyFail('削除'))
      .finally(() => setDeleting(prev => { const n = new Set(prev); n.delete(e.id); return n; }));
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{
        padding: '12px 20px', borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
      }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 700, color: 'var(--ink-2)' }}>
          <IconCalendar size={14} stroke={1.8} />
          予定カレンダー（月間）
          <span style={{ fontWeight: 500, color: 'var(--ink-3)', fontSize: 11.5 }}>先々の予定はこちら｜日付を選んで追加・削除</span>
        </div>
        <CalMonthNav
          label={`${ym.y}年 ${ym.m + 1}月`}
          onPrev={() => goMonth(ym.m === 0 ? ym.y - 1 : ym.y, ym.m === 0 ? 11 : ym.m - 1)}
          onNext={() => goMonth(ym.m === 11 ? ym.y + 1 : ym.y, ym.m === 11 ? 0 : ym.m + 1)}
          onToday={goToday}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 0, flex: 1, minHeight: 0 }}>
        {/* 月グリッド */}
        <div style={{ padding: '16px 20px 20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginBottom: 4 }}>
            {CAL_WEEKDAYS.map((w, i) => (
              <div key={w} style={{
                textAlign: 'center', fontSize: 11.5, fontWeight: 700, padding: '4px 0',
                color: i === 0 ? 'var(--accent)' : i === 6 ? 'var(--gaisyutsu)' : 'var(--ink-3)',
              }}>{w}</div>
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {weeks.map((week, wi) => {
              const { segs, laneCount } = calWeekSegments(week, events);
              return (
                <div key={wi} style={{ position: 'relative' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
                    {week.map(d => {
                      const iso = calIsoOf(d);
                      const inMonth = d.getMonth() === ym.m;
                      const isToday = iso === todayIso;
                      const isSel = iso === selected;
                      const evs = (byDate[iso] || []).filter(e => e.spanLen === 1);
                      return (
                        <div key={iso} onClick={() => selectDay(d)}
                          onMouseEnter={(e) => { if (!isSel) e.currentTarget.style.background = 'var(--surface-2)'; }}
                          onMouseLeave={(e) => { if (!isSel) e.currentTarget.style.background = inMonth ? 'var(--surface)' : 'var(--bg)'; }}
                          style={{
                            minHeight: 104 + laneCount * 20, borderRadius: 9, padding: '7px 8px',
                            border: `1px solid ${isSel ? 'var(--accent)' : 'var(--border)'}`,
                            boxShadow: isSel ? 'inset 0 0 0 1px var(--accent)' : 'none',
                            background: isSel ? 'color-mix(in oklab, var(--accent) 7%, var(--surface))'
                              : inMonth ? 'var(--surface)' : 'var(--bg)',
                            cursor: 'pointer', overflow: 'hidden',
                            transition: 'background 120ms, border-color 120ms',
                          }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                            <span className="mono" style={{
                              fontSize: 12, fontWeight: 700,
                              color: isToday ? 'var(--brand-ink)' : calDateColor(d, inMonth),
                              background: isToday ? 'var(--brand)' : 'transparent',
                              borderRadius: 999, minWidth: 20, height: 20, lineHeight: '20px',
                              display: 'inline-block', textAlign: 'center', padding: '0 3px',
                            }}>{d.getDate()}</span>
                            {isToday && <span style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--ink-3)' }}>今日</span>}
                          </div>
                          {laneCount > 0 && <div style={{ height: laneCount * 20 - 2, marginBottom: 2 }} />}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            {evs.slice(0, 3).map(e => {
                              const k = calKind(e.kind);
                              return (
                                <div key={e.id} style={{
                                  display: 'flex', alignItems: 'center', gap: 4,
                                  fontSize: 11.5, fontWeight: 600, color: `var(--${k.tone})`,
                                  background: `var(--${k.tone}-bg)`,
                                  borderRadius: calChipRadius(e), padding: '3px 6px',
                                  overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis',
                                  opacity: inMonth ? 1 : 0.55,
                                }}>
                                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.title}</span>
                                </div>
                              );
                            })}
                            {evs.length > 3 && (
                              <div style={{ fontSize: 10, color: 'var(--ink-3)', fontWeight: 600, paddingLeft: 2 }}>
                                +{evs.length - 3}件
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {segs.length > 0 && (
                    <div style={{
                      position: 'absolute', top: 31, left: 0, right: 0,
                      display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)',
                      gridAutoRows: 18, gap: '2px 4px',
                      pointerEvents: 'none',
                    }}>
                      {segs.map(sg => <CalSpanBar key={sg.e.id} seg={sg} />)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 選択日のパネル */}
        <div style={{
          borderLeft: '1px solid var(--border)', background: 'var(--surface-2)',
          padding: '18px 20px 22px',
          display: 'flex', flexDirection: 'column', gap: 14,
          borderBottomRightRadius: radius,
        }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-3)', letterSpacing: '0.06em' }}>選択中の日付</div>
            <div className="serif" style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>
              {calDateLabel(selected)}
              {selected === todayIso && (
                <span style={{
                  marginLeft: 8, fontSize: 11, fontWeight: 700, verticalAlign: 'middle',
                  padding: '3px 9px', borderRadius: 999,
                  background: 'var(--brand)', color: 'var(--brand-ink)',
                }}>今日</span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {dayEvents.length === 0 && (
              <div style={{
                padding: '16px 10px', textAlign: 'center', color: 'var(--ink-3)', fontSize: 12.5,
                border: '1px dashed var(--border-strong)', borderRadius: 9,
              }}>この日の予定はありません</div>
            )}
            {dayEvents.map(e => (
              <div key={e.id} style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '8px 10px', borderRadius: 9,
                background: 'var(--surface)', border: '1px solid var(--border)',
              }}>
                <CalKindChip kind={e.kind} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.title}</div>
                  {(e.time || e.spanLen > 1) && (
                    <div className="mono" style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 1 }}>
                      {e.spanLen > 1
                        ? `${calMD(e.date)}〜${calMD(e.endDate)}・${e.spanLen}日間${e.time ? `・${e.time}` : ''}`
                        : e.time}
                    </div>
                  )}
                </div>
                <button title="この予定を削除"
                  onClick={() => onDelete(e)}
                  disabled={deleting.has(e.id)}
                  style={{
                    width: 26, height: 26, borderRadius: 6, flexShrink: 0,
                    background: 'var(--surface)', color: 'var(--ink-3)',
                    border: '1px solid var(--border)',
                    cursor: deleting.has(e.id) ? 'default' : 'pointer',
                    opacity: deleting.has(e.id) ? 0.4 : 1,
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  }}
                  onMouseEnter={(e2) => { e2.currentTarget.style.color = 'var(--accent)'; }}
                  onMouseLeave={(e2) => { e2.currentTarget.style.color = 'var(--ink-3)'; }}
                ><IconTrash size={12} stroke={1.7} /></button>
              </div>
            ))}
          </div>

          {/* 追加フォーム */}
          <div style={{
            marginTop: 'auto', paddingTop: 14,
            borderTop: '1px solid var(--border)',
            display: 'flex', flexDirection: 'column', gap: 8,
          }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink-2)' }}>予定を追加</div>
            <input
              value={title} placeholder="用件（例：A社 定例訪問）"
              spellCheck={false} autoComplete="off" maxLength={120}
              onChange={(e) => setTitle(e.target.value)}
              // 日本語入力の変換確定 Enter でも keydown は飛ぶ。isComposing を見ないと
              // 「定例訪問」を確定した瞬間に予定が登録されてしまう。
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) submit(); }}
              style={{
                padding: '10px 12px', borderRadius: 8,
                border: '1px solid var(--border-strong)', background: 'var(--surface)',
                fontSize: 14, color: 'var(--ink)', outline: 'none', fontFamily: 'inherit',
              }} />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {EVENT_KINDS.map(k => {
                const active = kind === k.key;
                return (
                  <button key={k.key} onClick={() => setKind(k.key)} style={{
                    padding: '5px 12px', borderRadius: 999,
                    border: `1px solid ${active ? `var(--${k.tone})` : 'var(--border)'}`,
                    background: active ? `var(--${k.tone}-bg)` : 'var(--surface)',
                    color: active ? `var(--${k.tone})` : 'var(--ink-2)',
                    fontSize: 12.5, fontWeight: active ? 700 : 500,
                    cursor: 'pointer', fontFamily: 'inherit',
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                  }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: `var(--${k.tone})` }} />
                    {k.key}
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label style={{ fontSize: 12, color: 'var(--ink-2)', fontWeight: 600, flexShrink: 0 }}>終了日（連日の場合）</label>
              <input type="date" value={endDate}
                min={calAddDaysIso(selected, 1)} max={maxEnd}
                onChange={(e) => setEndDate(e.target.value)}
                style={{
                  flex: 1, minWidth: 0, padding: '7px 9px', borderRadius: 8,
                  border: `1px solid ${spanTooLong ? 'var(--accent)' : 'var(--border-strong)'}`,
                  background: 'var(--surface)',
                  fontSize: 13, color: endDate ? 'var(--ink)' : 'var(--ink-3)',
                  outline: 'none', fontFamily: 'inherit',
                }} />
            </div>
            {spanTooLong && (
              <div style={{ fontSize: 11.5, color: 'var(--accent)', fontWeight: 600 }}>
                連日予定は最長 {MAX_SPAN_DAYS} 日までです。終了日を {calMD(maxEnd)} 以前にしてください。
              </div>
            )}
            {endDate && endDate > selected && !spanTooLong && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, color: 'var(--ink-2)' }}>
                <span className="mono" style={{ fontWeight: 600 }}>{calMD(selected)}〜{calMD(endDate)}</span>
                <span style={{ fontWeight: 700 }}>
                  {Math.round((calParseIso(endDate) - calParseIso(selected)) / 86400000) + 1}日間の予定
                </span>
                <button onClick={() => setEndDate('')} title="単日に戻す" style={{
                  padding: '2px 8px', borderRadius: 999, marginLeft: 'auto',
                  border: '1px solid var(--border)', background: 'var(--surface)',
                  color: 'var(--ink-3)', fontSize: 10.5, fontWeight: 600,
                  cursor: 'pointer', fontFamily: 'inherit',
                }}>単日に戻す</button>
              </div>
            )}
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)}
                title="時刻（任意）"
                style={{
                  padding: '9px 11px', borderRadius: 8, flex: 1,
                  border: '1px solid var(--border-strong)', background: 'var(--surface)',
                  fontSize: 13.5, color: 'var(--ink)', outline: 'none', fontFamily: 'inherit',
                }} />
              {(() => {
                const ready = !!title.trim() && !busy && !spanTooLong;
                return (
                  <button onClick={submit} disabled={!ready} style={{
                    padding: '10px 20px', borderRadius: 8, border: 'none',
                    background: ready ? 'var(--brand)' : 'var(--border)',
                    color: ready ? 'var(--brand-ink)' : 'var(--ink-3)',
                    fontSize: 13.5, fontWeight: 700,
                    cursor: ready ? 'pointer' : 'default', fontFamily: 'inherit',
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                  }}><IconPlus size={13} stroke={2.2} /> 追加</button>
                );
              })()}
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--ink-3)' }}>
              時刻・終了日は任意です。終了日を指定すると連日（2〜3日など）の予定になり、削除は期間全体がまとめて消えます。
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================
// 個人カレンダーモーダル（行末のカレンダーボタン用の単体表示）
// ============================================================
export const MemberCalendarModal = ({ member, now, initDate, onClose, addEvent, removeEvent }) => (
  <div onClick={onClose} style={{
    position: 'fixed', inset: 0, background: 'rgba(28,28,26,0.50)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    zIndex: 320, backdropFilter: 'blur(3px)',
    animation: 'sd-fade-in 180ms ease-out',
  }}>
    <div onClick={(e) => e.stopPropagation()} style={{
      width: 1280, maxWidth: '96vw', maxHeight: '92vh', overflow: 'auto',
      background: 'var(--surface)', borderRadius: 18,
      boxShadow: '0 32px 80px rgba(0,0,0,0.30)',
      border: '1px solid var(--border)',
      animation: 'sd-modal-in 240ms cubic-bezier(0.2, 0.9, 0.3, 1.05)',
    }}>
      <div style={{
        padding: '14px 20px', borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Avatar name={member.name} status={member.status} />
          <div style={{ fontSize: 15.5, fontWeight: 700 }}>{member.name} さんの予定カレンダー</div>
        </div>
        <button onClick={onClose} style={{
          width: 34, height: 34, borderRadius: 10, border: '1px solid var(--border)',
          background: 'var(--surface)', color: 'var(--ink-2)', cursor: 'pointer',
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        }}><IconX size={16} stroke={1.8} /></button>
      </div>
      <MemberCalendarPanel member={member} now={now} initDate={initDate}
                           addEvent={addEvent} removeEvent={removeEvent} radius={18} />
    </div>
  </div>
);

// ============================================================
// 日別詳細（統合カレンダーの日クリック）
// ============================================================
const TeamDayModal = ({ iso, items, onClose, onOpenMember }) => (
  <div onClick={onClose} style={{
    position: 'fixed', inset: 0, background: 'rgba(28,28,26,0.42)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    zIndex: 310, backdropFilter: 'blur(2px)',
    animation: 'sd-fade-in 160ms ease-out',
  }}>
    <div onClick={(e) => e.stopPropagation()} style={{
      width: 480, maxWidth: '92vw', maxHeight: '80vh', overflow: 'auto',
      background: 'var(--surface)', borderRadius: 16,
      border: '1px solid var(--border)',
      boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
      animation: 'sd-modal-in 220ms cubic-bezier(0.2, 0.9, 0.3, 1.05)',
    }}>
      <div style={{
        padding: '16px 20px', borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div>
          <div className="serif" style={{ fontSize: 18, fontWeight: 700 }}>{calDateLabel(iso)}</div>
          <div style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 2 }}>全員の予定 <span className="mono">{items.length}</span> 件</div>
        </div>
        <button onClick={onClose} style={{
          width: 32, height: 32, borderRadius: 8, border: 'none',
          background: 'var(--surface-2)', color: 'var(--ink-2)', cursor: 'pointer',
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        }}><IconX size={15} stroke={1.8} /></button>
      </div>
      <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {items.length === 0 && (
          <div style={{
            padding: '22px 10px', textAlign: 'center', color: 'var(--ink-3)', fontSize: 13,
            border: '1px dashed var(--border)', borderRadius: 10,
          }}>この日の予定はありません</div>
        )}
        {items.map(e => (
          <button key={e.member.id + ':' + e.id} onClick={() => onOpenMember(e.member.id, iso)}
            title={`${e.member.name} さんのカレンダーを開く`}
            onMouseEnter={(ev) => { ev.currentTarget.style.background = 'var(--surface-2)'; }}
            onMouseLeave={(ev) => { ev.currentTarget.style.background = 'var(--surface)'; }}
            style={{
              display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left',
              padding: '9px 12px', borderRadius: 10, width: '100%',
              border: '1px solid var(--border)', background: 'var(--surface)',
              cursor: 'pointer', fontFamily: 'inherit',
            }}>
            <Avatar name={e.member.name} status={e.member.status} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12, color: 'var(--ink-3)', fontWeight: 600 }}>{e.member.name}</div>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 1 }}>
                {e.title}
              </div>
              {e.spanLen > 1 && (
                <div className="mono" style={{ fontSize: 10.5, color: 'var(--ink-3)', marginTop: 1 }}>
                  {calMD(e.date)}〜{calMD(e.endDate)}（{e.spanIdx + 1}日目/{e.spanLen}日間）
                </div>
              )}
            </div>
            {e.time && <span className="mono" style={{ fontSize: 12, color: 'var(--ink-2)', fontWeight: 600, flexShrink: 0 }}>{e.time}</span>}
            <CalKindChip kind={e.kind} />
          </button>
        ))}
        <div style={{ fontSize: 11, color: 'var(--ink-3)', textAlign: 'center', marginTop: 4 }}>
          予定をクリックすると、そのメンバーのカレンダーで編集できます
        </div>
      </div>
    </div>
  </div>
);

// ============================================================
// 全員統合カレンダー（ダッシュボード下部）
// ============================================================
// 1 セルの最低高さ。6 週間ぶんが画面に収まるかを直接決める数字なので、
// むやみに増やさないこと（単日チップは 3 件まで表示 → 24 + 3×19 ≒ 81px 必要）。
const TEAM_CELL_MIN_H = 88;

export const TeamCalendar = ({ staff, now, onOpenMember }) => {
  const [off, setOff] = useState(0);
  const [dayOpen, setDayOpen] = useState(null); // iso
  const base = new Date(now.getFullYear(), now.getMonth() + off, 1);
  const y = base.getFullYear(), m = base.getMonth();
  const weeks = calMatrix(y, m);
  const todayIso = calIsoOf(now);

  const byDate = calTeamByDate(staff);
  const teamSpanEvents = calTeamSpanEvents(staff);

  const mPrefix = `${y}-${String(m + 1).padStart(2, '0')}`;
  const monthCount = new Set(
    Object.entries(byDate)
      .filter(([iso]) => iso.startsWith(mPrefix))
      .flatMap(([, arr]) => arr.map(e => e.member.id + ':' + e.id))
  ).size;

  return (
    <div style={{
      marginTop: 16,
      background: 'var(--surface)', borderRadius: 'var(--radius)',
      border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)',
    }}>
      <div style={{
        padding: '10px 20px', borderBottom: '1px solid var(--border)',
        background: 'var(--surface-2)',
        borderTopLeftRadius: 'var(--radius)', borderTopRightRadius: 'var(--radius)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <IconCalendar size={16} stroke={1.7} style={{ color: 'var(--ink-2)' }} />
          <div>
            <div style={{ fontSize: 14, fontWeight: 700 }}>
              全員の予定カレンダー
              <span className="mono" style={{ marginLeft: 8, fontSize: 12, color: 'var(--ink-3)', fontWeight: 500 }}>{monthCount} 件</span>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--ink-3)', marginTop: 2 }}>
              各メンバーのカレンダーを統合表示（用件のみ）。日付クリックで詳細、行末の
              <IconCalendar size={11} stroke={1.8} style={{ verticalAlign: '-1px', margin: '0 2px' }} />
              ボタンから予定を入力できます。
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
          <CalLegend />
          <CalMonthNav
            label={`${y}年 ${m + 1}月`}
            onPrev={() => setOff(o => o - 1)}
            onNext={() => setOff(o => o + 1)}
            onToday={() => setOff(0)}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', borderBottom: '1px solid var(--border)' }}>
        {CAL_WEEKDAYS.map((w, i) => (
          <div key={w} style={{
            textAlign: 'center', fontSize: 11.5, fontWeight: 700, padding: '7px 0',
            color: i === 0 ? 'var(--accent)' : i === 6 ? 'var(--gaisyutsu)' : 'var(--ink-3)',
            borderLeft: i > 0 ? '1px solid var(--border)' : 'none',
            background: 'var(--surface-2)',
          }}>{w}</div>
        ))}
      </div>

      <div>
        {weeks.map((week, wi) => {
          const { segs, laneCount } = calWeekSegments(week, teamSpanEvents);
          return (
            <div key={wi} style={{
              position: 'relative',
              borderBottom: wi < weeks.length - 1 ? '1px solid var(--border)' : 'none',
            }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
                {week.map((d, di) => {
                  const iso = calIsoOf(d);
                  const inMonth = d.getMonth() === m;
                  const isToday = iso === todayIso;
                  const evs = (byDate[iso] || []).filter(e => e.spanLen === 1);
                  return (
                    <div key={iso} onClick={() => setDayOpen(iso)}
                      onMouseEnter={(e) => { e.currentTarget.style.background = isToday ? 'color-mix(in oklab, var(--brand) 9%, var(--surface))' : 'var(--surface-2)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = isToday ? 'color-mix(in oklab, var(--brand) 6%, var(--surface))' : inMonth ? 'var(--surface)' : 'var(--bg)'; }}
                      style={{
                        minHeight: TEAM_CELL_MIN_H + laneCount * 20, padding: '6px 7px',
                        borderLeft: di > 0 ? '1px solid var(--border)' : 'none',
                        background: isToday ? 'color-mix(in oklab, var(--brand) 6%, var(--surface))'
                          : inMonth ? 'var(--surface)' : 'var(--bg)',
                        boxShadow: isToday ? 'inset 0 2px 0 var(--brand)' : 'none',
                        cursor: 'pointer', overflow: 'hidden',
                        transition: 'background 120ms',
                        borderBottomLeftRadius: wi === weeks.length - 1 && di === 0 ? 'var(--radius)' : 0,
                        borderBottomRightRadius: wi === weeks.length - 1 && di === 6 ? 'var(--radius)' : 0,
                      }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                        <span className="mono" style={{
                          fontSize: 12, fontWeight: 700,
                          color: isToday ? 'var(--brand-ink)' : calDateColor(d, inMonth),
                          background: isToday ? 'var(--brand)' : 'transparent',
                          borderRadius: 999, minWidth: 20, height: 20, lineHeight: '20px',
                          display: 'inline-block', textAlign: 'center', padding: '0 3px',
                        }}>{d.getDate()}</span>
                        {isToday && <span style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--brand)' }}>今日</span>}
                      </div>
                      {laneCount > 0 && <div style={{ height: laneCount * 20 - 2, marginBottom: 2 }} />}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {evs.slice(0, 3).map(e => {
                          const k = calKind(e.kind);
                          return (
                            <div key={e.member.id + ':' + e.id} style={{
                              display: 'flex', alignItems: 'center', gap: 4,
                              fontSize: 10.5, lineHeight: 1.5,
                              background: `var(--${k.tone}-bg)`,
                              borderRadius: calChipRadius(e), padding: '1.5px 5px',
                              overflow: 'hidden', whiteSpace: 'nowrap',
                              opacity: inMonth ? 1 : 0.55,
                            }}>
                              <span style={{ width: 6, height: 6, borderRadius: '50%', background: `var(--${k.tone})`, flexShrink: 0 }} />
                              <span style={{ fontWeight: 700, color: `var(--${k.tone})`, flexShrink: 0 }}>{calSurname(e.member.name)}</span>
                              <span style={{ color: 'var(--ink-2)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.title}</span>
                            </div>
                          );
                        })}
                        {evs.length > 3 && (
                          <div style={{ fontSize: 10, color: 'var(--ink-3)', fontWeight: 700, paddingLeft: 2 }}>
                            ほか {evs.length - 3} 件
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              {segs.length > 0 && (
                <div style={{
                  position: 'absolute', top: 30, left: 0, right: 0,
                  display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)',
                  gridAutoRows: 18, rowGap: 2,
                  pointerEvents: 'none',
                }}>
                  {segs.map(sg => (
                    <CalSpanBar key={sg.e.member.id + ':' + sg.e.id} seg={sg} name={calSurname(sg.e.member.name)} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {dayOpen && (
        <TeamDayModal
          iso={dayOpen}
          items={byDate[dayOpen] || []}
          onClose={() => setDayOpen(null)}
          onOpenMember={(id, iso) => { setDayOpen(null); onOpenMember(id, iso); }}
        />
      )}
    </div>
  );
};
