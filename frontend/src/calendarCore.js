// 予定カレンダーの純ロジック（PC版・モバイル版で共有）
// 予定データ: { id, date:'YYYY-MM-DD', endDate?:'YYYY-MM-DD', title, time?:'HH:MM', kind }
// 日付はすべてローカル日付の文字列として扱う（Date に変換して比較すると TZ でずれるため）。

import { EVENT_KIND_MAP } from './data.js';

export const CAL_WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

export const calIsoOf = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const calParseIso = (iso) => new Date(iso + 'T00:00:00');
export const calAddDaysIso = (iso, n) => {
  const d = calParseIso(iso);
  d.setDate(d.getDate() + n);
  return calIsoOf(d);
};
export const calMD = (iso) => {
  const d = calParseIso(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};
export const calDateLabel = (iso) => {
  const d = calParseIso(iso);
  return `${d.getMonth() + 1}月${d.getDate()}日（${CAL_WEEKDAYS[d.getDay()]}）`;
};
export const calSurname = (name) => (name || '').split(/[ 　]/)[0];
export const calKind = (k) => EVENT_KIND_MAP[k] || EVENT_KIND_MAP['その他'];

// 月のカレンダー行列（日曜始まり・週単位）
export function calMatrix(y, m) {
  const first = new Date(y, m, 1);
  const last = new Date(y, m + 1, 0);
  const cur = new Date(y, m, 1 - first.getDay());
  const weeks = [];
  while (cur <= last) {
    const w = [];
    for (let i = 0; i < 7; i++) {
      w.push(new Date(cur));
      cur.setDate(cur.getDate() + 1);
    }
    weeks.push(w);
  }
  return weeks;
}

export const calDateColor = (d, inMonth) => {
  if (!inMonth) return 'var(--ink-3)';
  if (d.getDay() === 0) return 'var(--accent)';
  if (d.getDay() === 6) return 'var(--gaisyutsu)';
  return 'var(--ink)';
};

// 連日予定は先頭に、次いで時刻順（時刻なしは後ろ）
export const calEvCmp = (a, b) =>
  ((b.spanLen > 1) - (a.spanLen > 1)) || (a.time || '99:99').localeCompare(b.time || '99:99');
export const calSortEvents = (arr) => arr.sort(calEvCmp);

export const calIsSpan = (e) => !!(e.endDate && e.endDate > e.date);
export const calSpanDays = (e) =>
  calIsSpan(e) ? Math.round((calParseIso(e.endDate) - calParseIso(e.date)) / 86400000) + 1 : 1;

// 連日予定を日付ごとに展開（spanStart/spanEnd/spanIdx/spanLen を付与）。90日で頭打ち。
export const calExpandEvents = (events, extra = {}) => {
  const byDate = {};
  events.forEach((e) => {
    const span = Math.min(calSpanDays(e), 90);
    for (let i = 0; i < span; i++) {
      const iso = calAddDaysIso(e.date, i);
      (byDate[iso] = byDate[iso] || []).push({
        ...e, ...extra,
        spanStart: i === 0, spanEnd: i === span - 1, spanIdx: i, spanLen: span,
      });
    }
  });
  return byDate;
};

// 連日チップの角丸：途中の日は角を落として連続感を出す
export const calChipRadius = (e) => {
  if (!e.spanLen || e.spanLen === 1) return 5;
  const l = e.spanStart ? '5px' : '0px';
  const r = e.spanEnd ? '5px' : '0px';
  return `${l} ${r} ${r} ${l}`;
};

// 週内の連日予定セグメント（スパンバー用）：重なりを避けて lane を割り当てる
export function calWeekSegments(week, events) {
  const wStart = calIsoOf(week[0]);
  const wEnd = calIsoOf(week[6]);
  const segs = [];
  events.forEach((e) => {
    if (!calIsSpan(e)) return;                       // 単日は対象外
    if (e.endDate < wStart || e.date > wEnd) return; // この週にかからない
    const s = e.date <= wStart ? 0 : Math.round((calParseIso(e.date) - calParseIso(wStart)) / 86400000);
    const f = e.endDate >= wEnd ? 6 : Math.round((calParseIso(e.endDate) - calParseIso(wStart)) / 86400000);
    segs.push({ e, s, f, contBefore: e.date < wStart, contAfter: e.endDate > wEnd });
  });
  segs.sort((a, b) => a.s - b.s || b.f - a.f);
  const laneEnds = [];
  segs.forEach((sg) => {
    let li = laneEnds.findIndex((end) => end < sg.s);
    if (li === -1) { li = laneEnds.length; laneEnds.push(sg.f); }
    else laneEnds[li] = sg.f;
    sg.lane = li;
  });
  return { segs, laneCount: laneEnds.length };
}

// 全員分の予定を日付ごとに統合（member を各予定に付与）
export function calTeamByDate(staff) {
  const byDate = {};
  staff.forEach((mem) => {
    const ex = calExpandEvents(mem.events || [], { member: mem });
    Object.entries(ex).forEach(([iso, arr]) => {
      (byDate[iso] = byDate[iso] || []).push(...arr);
    });
  });
  Object.values(byDate).forEach((arr) =>
    arr.sort((a, b) => calEvCmp(a, b) || a.member.name.localeCompare(b.member.name))
  );
  return byDate;
}

// 指定日にかかっている予定（連日予定は期間内なら該当する）。時刻順・時刻なしは後ろ。
export function calEventsOn(events, iso) {
  return (events || [])
    .filter(e => e.date <= iso && (e.endDate || e.date) >= iso)
    .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
}

// 全員分の連日予定（スパンバー描画用）
export const calTeamSpanEvents = (staff) =>
  staff.flatMap((mem) => (mem.events || []).filter(calIsSpan).map((e) => ({ ...e, member: mem })));
