// ====== モバイル版 予定カレンダー ======
// 月グリッドはスマホ向けに圧縮表示：単日＝色ドット / 連日＝細い連続バー。
// 詳細はグリッド下の「選択日リスト」で読む（iOS カレンダー式）。
import React, { useState } from 'react';
import { IconCalendar, IconTrash, IconPlus, IconArrowL } from './icons.jsx';
import { EVENT_KINDS } from './data.js';
import { CalKindChip } from './Calendar.jsx';
import {
  CAL_WEEKDAYS, calIsoOf, calParseIso, calAddDaysIso, calMatrix, calMD, calDateLabel,
  calDateColor, calKind, calSortEvents, calExpandEvents, calWeekSegments, calIsSpan,
  calTeamByDate, calTeamSpanEvents,
} from './calendarCore.js';
import { MAX_SPAN_DAYS, friendlyFail, confirmDeleteEvent } from './eventUi.js';

// 月グリッドで描ける連日バーのレーン数上限（画面幅の都合）。
// 超えた分はグリッドには出ないが、選択日リストには必ず全件出る。
const MAX_LANES_M = 2;

// setYm には「前の ym を受け取って次の ym を返す関数」を渡す（goMonth と同じ形）
const CalNavM = ({ y, m, setYm, now }) => {
  const btn = {
    width: 40, height: 40, borderRadius: 11,
    border: '1px solid var(--border-strong)', background: 'var(--surface)',
    color: 'var(--ink-2)', cursor: 'pointer',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: 'inherit', flexShrink: 0,
  };
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <button onClick={() => setYm(({ y, m }) => (m === 0 ? { y: y - 1, m: 11 } : { y, m: m - 1 }))}
        style={btn} title="前の月"><IconArrowL size={16} stroke={2} /></button>
      <span className="serif" style={{ fontSize: 15, fontWeight: 700, minWidth: 92, textAlign: 'center' }}>
        {y}年{m + 1}月
      </span>
      <button onClick={() => setYm(({ y, m }) => (m === 11 ? { y: y + 1, m: 0 } : { y, m: m + 1 }))}
        style={btn} title="次の月"><IconArrowL size={16} stroke={2} style={{ transform: 'scaleX(-1)' }} /></button>
      <button onClick={() => setYm({ y: now.getFullYear(), m: now.getMonth() })}
        style={{ ...btn, width: 'auto', padding: '0 12px', fontSize: 12.5, fontWeight: 700 }}>今月</button>
    </div>
  );
};

const MonthGridM = ({ y, m, selected, onSelect, byDate, spanEvents, todayIso }) => {
  const weeks = calMatrix(y, m);
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', marginBottom: 2 }}>
        {CAL_WEEKDAYS.map((w, i) => (
          <div key={w} style={{
            textAlign: 'center', fontSize: 11, fontWeight: 700, padding: '4px 0',
            color: i === 0 ? 'var(--accent)' : i === 6 ? 'var(--gaisyutsu)' : 'var(--ink-3)',
          }}>{w}</div>
        ))}
      </div>
      {weeks.map((week, wi) => {
        const { segs, laneCount } = calWeekSegments(week, spanEvents);
        const lanes = Math.min(laneCount, MAX_LANES_M);
        const rowH = 50 + lanes * 9;
        return (
          <div key={wi} style={{ position: 'relative' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
              {week.map(d => {
                const iso = calIsoOf(d);
                const inMonth = d.getMonth() === m;
                const isToday = iso === todayIso;
                const isSel = iso === selected;
                const singles = (byDate[iso] || []).filter(e => e.spanLen === 1);
                return (
                  <button key={iso} onClick={() => onSelect(iso)} style={{
                    height: rowH, border: 'none', background: 'transparent',
                    display: 'flex', flexDirection: 'column', alignItems: 'center',
                    gap: 3, paddingTop: 4, cursor: 'pointer', fontFamily: 'inherit',
                  }}>
                    <span className="mono" style={{
                      width: 32, height: 32, borderRadius: '50%',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 14.5, fontWeight: 700, lineHeight: 1,
                      color: isToday ? 'var(--brand-ink)' : calDateColor(d, inMonth),
                      background: isToday ? 'var(--brand)' : 'transparent',
                      boxShadow: isSel ? '0 0 0 2px var(--accent)' : 'none',
                    }}>{d.getDate()}</span>
                    <span style={{ display: 'flex', gap: 3, height: 6, alignItems: 'center' }}>
                      {singles.slice(0, 3).map(e => {
                        const k = calKind(e.kind);
                        return <span key={(e.member ? e.member.id + ':' : '') + e.id} style={{
                          width: 6, height: 6, borderRadius: '50%',
                          background: `var(--${k.tone})`, opacity: inMonth ? 1 : 0.4,
                        }} />;
                      })}
                      {singles.length > 3 && (
                        <span style={{ fontSize: 9, color: 'var(--ink-3)', fontWeight: 700, lineHeight: 1 }}>+</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            {/* 連日予定：細い連続バー（セルをまたいで1本） */}
            {segs.length > 0 && (
              <div style={{
                position: 'absolute', top: 45, left: 2, right: 2,
                display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)',
                gridAutoRows: 7, rowGap: 2, pointerEvents: 'none',
              }}>
                {segs.filter(sg => sg.lane < MAX_LANES_M).map(sg => {
                  const k = calKind(sg.e.kind);
                  const l = sg.contBefore ? '0px' : '3px';
                  const r = sg.contAfter ? '0px' : '3px';
                  return (
                    <div key={(sg.e.member ? sg.e.member.id + ':' : '') + sg.e.id} style={{
                      gridColumn: `${sg.s + 1} / ${sg.f + 2}`,
                      gridRow: sg.lane + 1,
                      height: 5, alignSelf: 'center',
                      borderRadius: `${l} ${r} ${r} ${l}`,
                      background: `var(--${k.tone})`, opacity: 0.8,
                      marginLeft: sg.contBefore ? 0 : 6,
                      marginRight: sg.contAfter ? 0 : 6,
                    }} />
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

const DayHeadingM = ({ iso, todayIso, count }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
    <span className="serif" style={{ fontSize: 17, fontWeight: 700 }}>{calDateLabel(iso)}</span>
    {iso === todayIso && (
      <span style={{
        padding: '2px 9px', borderRadius: 999, fontSize: 11, fontWeight: 700,
        background: 'var(--brand)', color: 'var(--brand-ink)',
      }}>今日</span>
    )}
    <span className="mono" style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--ink-3)' }}>{count}件</span>
  </div>
);

const EventRowM = ({ e, onDelete, memberName, onTap, deleting }) => {
  const inner = (
    <>
      <CalKindChip kind={e.kind} />
      <div style={{ flex: 1, minWidth: 0 }}>
        {memberName && <div style={{ fontSize: 11.5, color: 'var(--ink-3)', fontWeight: 600 }}>{memberName}</div>}
        <div style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.3, wordBreak: 'break-word' }}>{e.title}</div>
        {(e.time || e.spanLen > 1) && (
          <div className="mono" style={{ fontSize: 11.5, color: 'var(--ink-3)', marginTop: 2 }}>
            {e.spanLen > 1
              ? `${calMD(e.date)}〜${calMD(e.endDate)}・${e.spanLen}日間${e.time ? `・${e.time}` : ''}`
              : e.time}
          </div>
        )}
      </div>
      {onDelete && (
        <button onClick={(ev) => { ev.stopPropagation(); onDelete(); }} title="この予定を削除"
          disabled={deleting} style={{
            width: 38, height: 38, borderRadius: 10, flexShrink: 0,
            border: '1px solid var(--border)', background: 'var(--surface)',
            color: 'var(--ink-3)', cursor: deleting ? 'default' : 'pointer',
            opacity: deleting ? 0.4 : 1,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          }}><IconTrash size={14} stroke={1.7} /></button>
      )}
    </>
  );
  const rowStyle = {
    display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left',
    padding: '11px 12px', borderRadius: 12,
    border: '1px solid var(--border)', background: 'var(--surface)',
    fontFamily: 'inherit', color: 'var(--ink)',
  };
  return onTap
    ? <button onClick={onTap} style={{ ...rowStyle, cursor: 'pointer' }}>{inner}</button>
    : <div style={rowStyle}>{inner}</div>;
};

// ====== 個人カレンダー（詳細シート内に埋め込み） ======
export const MemberCalendarSectionM = ({ member, now, initDate, addEvent, removeEvent }) => {
  const todayIso = calIsoOf(now);
  // 統合カレンダーで予定をタップして来たときは、その日付を開いた状態で始める
  const init = calParseIso(initDate || todayIso);
  const [ym, setYm] = useState({ y: init.getFullYear(), m: init.getMonth() });
  const [selected, setSelected] = useState(initDate || todayIso);
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [kind, setKind] = useState('訪問');
  const [endDate, setEndDate] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(() => new Set());

  const events = member.events || [];
  const byDate = calExpandEvents(events);
  Object.values(byDate).forEach(calSortEvents);
  const dayEvents = byDate[selected] || [];
  const spanEvents = events.filter(calIsSpan);

  const selectDay = (iso) => {
    setSelected(iso);
    setEndDate('');
    const d = calParseIso(iso);
    if (d.getMonth() !== ym.m || d.getFullYear() !== ym.y) setYm({ y: d.getFullYear(), m: d.getMonth() });
  };
  // 月を移動したら選択日も新しい月へ。置いていくと画面外の日付に予定が入ってしまう。
  // CalNavM は前後移動に更新関数を、「今月」にオブジェクトを渡してくるので両方受ける。
  // setYm の更新関数の中で他の state を触ると React の純粋性契約を破るので、外で解決する。
  const goMonth = (arg) => {
    const next = typeof arg === 'function' ? arg(ym) : arg;
    setYm(next);
    const prefix = `${next.y}-${String(next.m + 1).padStart(2, '0')}`;
    if (!selected.startsWith(prefix)) {
      setSelected(todayIso.startsWith(prefix) ? todayIso : `${prefix}-01`);
      setEndDate('');
    }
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
      .then(() => { setTitle(''); setTime(''); setEndDate(''); setFormOpen(false); })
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

  const fieldM = {
    width: '100%', padding: '12px 12px', borderRadius: 11,
    border: '1px solid var(--border-strong)', background: 'var(--surface)',
    fontSize: 16, color: 'var(--ink)', outline: 'none', fontFamily: 'inherit',
  };

  return (
    <div style={{
      borderRadius: 18, border: '1px solid var(--border)',
      background: 'var(--surface)', overflow: 'hidden',
    }}>
      <div style={{
        padding: '12px 14px', borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
      }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 700, color: 'var(--ink-2)' }}>
          <IconCalendar size={15} stroke={1.8} />
          予定カレンダー
        </span>
        <div style={{ marginLeft: 'auto' }}>
          <CalNavM y={ym.y} m={ym.m} setYm={goMonth} now={now} />
        </div>
      </div>

      <div style={{ padding: '8px 8px 4px' }}>
        <MonthGridM y={ym.y} m={ym.m} selected={selected} onSelect={selectDay}
                    byDate={byDate} spanEvents={spanEvents} todayIso={todayIso} />
      </div>

      <div style={{ borderTop: '1px solid var(--border)', background: 'var(--surface-2)', padding: '14px 14px 16px' }}>
        <DayHeadingM iso={selected} todayIso={todayIso} count={dayEvents.length} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {dayEvents.length === 0 && (
            <div style={{
              padding: '14px', textAlign: 'center', color: 'var(--ink-3)', fontSize: 13,
              border: '1px dashed var(--border-strong)', borderRadius: 11,
            }}>この日の予定はありません</div>
          )}
          {dayEvents.map(e => (
            <EventRowM key={e.id} e={e}
              deleting={deleting.has(e.id)}
              onDelete={() => onDelete(e)} />
          ))}

          {!formOpen ? (
            <button onClick={() => setFormOpen(true)} style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
              padding: '13px', borderRadius: 12,
              border: '1px dashed var(--border-strong)', background: 'var(--surface)',
              color: 'var(--ink-2)', fontSize: 14.5, fontWeight: 700,
              cursor: 'pointer', fontFamily: 'inherit',
            }}>
              <IconPlus size={16} stroke={2.2} /> この日に予定を追加
            </button>
          ) : (
            <div style={{
              display: 'flex', flexDirection: 'column', gap: 9,
              padding: '12px', borderRadius: 14,
              border: '1px solid var(--border)', background: 'var(--surface)',
            }}>
              <input value={title} placeholder="用件（例：A社 定例訪問）"
                autoFocus spellCheck={false} autoComplete="off" maxLength={120}
                onChange={(e) => setTitle(e.target.value)}
                style={fieldM} />
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {EVENT_KINDS.map(k => {
                  const active = kind === k.key;
                  return (
                    <button key={k.key} onClick={() => setKind(k.key)} style={{
                      padding: '8px 13px', borderRadius: 999,
                      border: `1.5px solid ${active ? `var(--${k.tone})` : 'var(--border)'}`,
                      background: active ? `var(--${k.tone}-bg)` : 'var(--surface)',
                      color: active ? `var(--${k.tone})` : 'var(--ink-2)',
                      fontSize: 13, fontWeight: active ? 700 : 500,
                      cursor: 'pointer', fontFamily: 'inherit',
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                    }}>
                      <span style={{ width: 7, height: 7, borderRadius: '50%', background: `var(--${k.tone})` }} />
                      {k.key}
                    </button>
                  );
                })}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-3)', marginBottom: 4 }}>時刻（任意）</div>
                  <input type="time" value={time} onChange={(e) => setTime(e.target.value)} style={fieldM} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-3)', marginBottom: 4 }}>終了日（連日）</div>
                  <input type="date" value={endDate}
                    min={calAddDaysIso(selected, 1)} max={maxEnd}
                    onChange={(e) => setEndDate(e.target.value)}
                    style={{ ...fieldM, borderColor: spanTooLong ? 'var(--accent)' : 'var(--border-strong)' }} />
                </div>
              </div>
              {spanTooLong && (
                <div style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 600 }}>
                  連日予定は最長 {MAX_SPAN_DAYS} 日までです（{calMD(maxEnd)} 以前）。
                </div>
              )}
              {endDate && endDate > selected && !spanTooLong && (
                <div style={{ fontSize: 12.5, color: 'var(--ink-2)', fontWeight: 600 }}>
                  <span className="mono">{calMD(selected)}〜{calMD(endDate)}</span>
                  ・{Math.round((calParseIso(endDate) - calParseIso(selected)) / 86400000) + 1}日間の予定
                </div>
              )}
              <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
                <button onClick={() => { setFormOpen(false); setTitle(''); setTime(''); setEndDate(''); }}
                  style={{
                    flex: 1, padding: '13px', borderRadius: 12,
                    border: '1px solid var(--border-strong)', background: 'var(--surface)',
                    color: 'var(--ink-2)', fontSize: 14, fontWeight: 700,
                    cursor: 'pointer', fontFamily: 'inherit',
                  }}>キャンセル</button>
                {(() => {
                  const ready = !!title.trim() && !busy && !spanTooLong;
                  return (
                    <button onClick={submit} disabled={!ready}
                      style={{
                        flex: 2, padding: '13px', borderRadius: 12, border: 'none',
                        background: ready ? 'var(--brand)' : 'var(--border)',
                        color: ready ? 'var(--brand-ink)' : 'var(--ink-3)',
                        fontSize: 15, fontWeight: 700,
                        cursor: ready ? 'pointer' : 'default', fontFamily: 'inherit',
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                      }}><IconPlus size={15} stroke={2.4} /> 追加する</button>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ====== 全員の予定カレンダー（メイン画面のタブ） ======
// 表示月・選択日は親（MobileApp）が保持する。タブを往復しても状態を失わないため。
export const TeamCalendarViewM = ({ staff, now, ym, setYm, selected, setSelected, onOpenMember }) => {
  const todayIso = calIsoOf(now);

  const byDate = calTeamByDate(staff);
  const spanEvents = calTeamSpanEvents(staff);
  const agenda = byDate[selected] || [];

  const selectDay = (iso) => {
    setSelected(iso);
    const d = calParseIso(iso);
    if (d.getMonth() !== ym.m || d.getFullYear() !== ym.y) setYm({ y: d.getFullYear(), m: d.getMonth() });
  };
  // 月移動に合わせて選択日も新しい月へ移す（見えていない日のアジェンダを出さない）
  const goMonth = (arg) => {
    const next = typeof arg === 'function' ? arg(ym) : arg;
    setYm(next);
    const prefix = `${next.y}-${String(next.m + 1).padStart(2, '0')}`;
    if (!selected.startsWith(prefix)) {
      setSelected(todayIso.startsWith(prefix) ? todayIso : `${prefix}-01`);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '12px 16px 24px' }}>
      <div style={{
        borderRadius: 18, border: '1px solid var(--border)',
        background: 'var(--surface)', overflow: 'hidden', boxShadow: 'var(--shadow-sm)',
      }}>
        <div style={{
          padding: '12px 14px', borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
        }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 700, color: 'var(--ink-2)' }}>
            <IconCalendar size={15} stroke={1.8} />
            全員の予定
          </span>
          <div style={{ marginLeft: 'auto' }}>
            <CalNavM y={ym.y} m={ym.m} setYm={goMonth} now={now} />
          </div>
        </div>
        <div style={{ padding: '8px 8px 6px' }}>
          <MonthGridM y={ym.y} m={ym.m} selected={selected} onSelect={selectDay}
                      byDate={byDate} spanEvents={spanEvents} todayIso={todayIso} />
        </div>
        <div style={{
          padding: '8px 14px 12px', display: 'flex', gap: 12, flexWrap: 'wrap',
          borderTop: '1px dashed var(--border)',
        }}>
          {EVENT_KINDS.map(k => (
            <span key={k.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: 'var(--ink-2)', fontWeight: 500 }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: `var(--${k.tone})` }} />
              {k.key}
            </span>
          ))}
        </div>
      </div>

      <div style={{
        borderRadius: 18, border: '1px solid var(--border)',
        background: 'var(--surface)', boxShadow: 'var(--shadow-sm)',
        padding: '14px 14px 16px',
      }}>
        <DayHeadingM iso={selected} todayIso={todayIso} count={agenda.length} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {agenda.length === 0 && (
            <div style={{
              padding: '18px', textAlign: 'center', color: 'var(--ink-3)', fontSize: 13.5,
              border: '1px dashed var(--border)', borderRadius: 12,
            }}>この日の予定はありません</div>
          )}
          {agenda.map(e => (
            <EventRowM key={e.member.id + ':' + e.id} e={e}
              memberName={`${e.member.name}（${e.member.role}）`}
              onTap={() => onOpenMember(e.member.id, selected)} />
          ))}
        </div>
        {agenda.length > 0 && (
          <div style={{ marginTop: 10, fontSize: 11.5, color: 'var(--ink-3)', textAlign: 'center' }}>
            予定をタップすると、そのメンバーの画面で編集できます
          </div>
        )}
      </div>
    </div>
  );
};
