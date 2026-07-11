export const STATUS_LIST = [
  { key: '外出中', tone: 'gaisyutsu',  icon: 'IconBriefcase' },
  { key: '移動中', tone: 'idou',       icon: 'IconCar' },
  { key: '在席',   tone: 'zaiseki',    icon: 'IconLaptop' },
  { key: '休み',   tone: 'yasumi',     icon: 'IconHome' },
  { key: '直帰',   tone: 'jikitatsu',  icon: 'IconCar' },
];

export const ROLE_OPTIONS = ['代表', '営業', '技術', '工事', '事務'];
export const STATUS_MAP = Object.fromEntries(STATUS_LIST.map(s => [s.key, s]));

// 予定カレンダーの区分（色はステータスのトーンを再利用）。
// キーはバックエンド schemas.py の EVENT_KINDS と一致させること。
export const EVENT_KINDS = [
  { key: '訪問',   tone: 'gaisyutsu' },
  { key: '工事',   tone: 'idou' },
  { key: '社内',   tone: 'zaiseki' },
  { key: '休み',   tone: 'yasumi' },
  { key: 'その他', tone: 'jikitatsu' },
];
export const EVENT_KIND_MAP = Object.fromEntries(EVENT_KINDS.map(k => [k.key, k]));

export const PREFECTURES = [
  '北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県',
  '茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県',
  '新潟県','富山県','石川県','福井県','山梨県','長野県',
  '岐阜県','静岡県','愛知県','三重県',
  '滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県',
  '鳥取県','島根県','岡山県','広島県','山口県',
  '徳島県','香川県','愛媛県','高知県',
  '福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県',
];

export const PREF_WEATHER = {
  '北海道':   { kind: 'cloud', temp: 16, condition: '曇り',     hi: 18, lo: 11 },
  '青森県':   { kind: 'cloud', temp: 18, condition: '曇り時々晴', hi: 20, lo: 13 },
  '岩手県':   { kind: 'sun',   temp: 19, condition: '晴れ',     hi: 21, lo: 14 },
  '宮城県':   { kind: 'sun',   temp: 21, condition: '晴れ',     hi: 23, lo: 16 },
  '秋田県':   { kind: 'cloud', temp: 19, condition: '曇り',     hi: 21, lo: 14 },
  '山形県':   { kind: 'sun',   temp: 21, condition: '晴れ',     hi: 23, lo: 15 },
  '福島県':   { kind: 'sun',   temp: 22, condition: '晴れ',     hi: 24, lo: 16 },
  '茨城県':   { kind: 'sun',   temp: 23, condition: '晴れ',     hi: 25, lo: 17 },
  '栃木県':   { kind: 'sun',   temp: 23, condition: '晴れ',     hi: 25, lo: 17 },
  '群馬県':   { kind: 'sun',   temp: 24, condition: '晴れ',     hi: 26, lo: 18 },
  '埼玉県':   { kind: 'sun',   temp: 24, condition: '晴れ',     hi: 26, lo: 18 },
  '千葉県':   { kind: 'sun',   temp: 23, condition: '晴れ',     hi: 25, lo: 18 },
  '東京都':   { kind: 'sun',   temp: 23, condition: '晴れ',     hi: 26, lo: 18 },
  '神奈川県': { kind: 'sun',   temp: 23, condition: '晴れ',     hi: 25, lo: 18 },
  '新潟県':   { kind: 'cloud', temp: 21, condition: '曇り',     hi: 23, lo: 16 },
  '富山県':   { kind: 'cloud', temp: 21, condition: '曇り',     hi: 23, lo: 16 },
  '石川県':   { kind: 'cloud', temp: 21, condition: '曇り',     hi: 23, lo: 16 },
  '福井県':   { kind: 'cloud', temp: 22, condition: '曇り',     hi: 24, lo: 16 },
  '山梨県':   { kind: 'sun',   temp: 23, condition: '晴れ',     hi: 25, lo: 16 },
  '長野県':   { kind: 'sun',   temp: 20, condition: '晴れ',     hi: 22, lo: 13 },
  '岐阜県':   { kind: 'cloud', temp: 23, condition: '曇り',     hi: 25, lo: 17 },
  '静岡県':   { kind: 'sun',   temp: 23, condition: '晴れ',     hi: 25, lo: 18 },
  '愛知県':   { kind: 'sun',   temp: 24, condition: '晴れ',     hi: 26, lo: 18 },
  '三重県':   { kind: 'cloud', temp: 23, condition: '曇り',     hi: 25, lo: 17 },
  '滋賀県':   { kind: 'cloud', temp: 22, condition: '曇り',     hi: 24, lo: 16 },
  '京都府':   { kind: 'cloud', temp: 23, condition: '曇り',     hi: 25, lo: 17 },
  '大阪府':   { kind: 'rain',  temp: 25, condition: '雨',       hi: 26, lo: 20 },
  '兵庫県':   { kind: 'rain',  temp: 25, condition: '雨',       hi: 26, lo: 20 },
  '奈良県':   { kind: 'cloud', temp: 23, condition: '曇り',     hi: 25, lo: 17 },
  '和歌山県': { kind: 'rain',  temp: 24, condition: '雨',       hi: 26, lo: 19 },
  '鳥取県':   { kind: 'cloud', temp: 22, condition: '曇り',     hi: 24, lo: 16 },
  '島根県':   { kind: 'cloud', temp: 22, condition: '曇り',     hi: 24, lo: 16 },
  '岡山県':   { kind: 'cloud', temp: 23, condition: '曇り',     hi: 25, lo: 17 },
  '広島県':   { kind: 'cloud', temp: 23, condition: '曇り',     hi: 25, lo: 17 },
  '山口県':   { kind: 'cloud', temp: 23, condition: '曇り',     hi: 25, lo: 17 },
  '徳島県':   { kind: 'cloud', temp: 24, condition: '曇り',     hi: 26, lo: 18 },
  '香川県':   { kind: 'cloud', temp: 24, condition: '曇り',     hi: 26, lo: 18 },
  '愛媛県':   { kind: 'cloud', temp: 24, condition: '曇り',     hi: 26, lo: 18 },
  '高知県':   { kind: 'rain',  temp: 24, condition: '雨',       hi: 26, lo: 19 },
  '福岡県':   { kind: 'sun',   temp: 24, condition: '晴れ',     hi: 26, lo: 19 },
  '佐賀県':   { kind: 'sun',   temp: 24, condition: '晴れ',     hi: 26, lo: 19 },
  '長崎県':   { kind: 'sun',   temp: 24, condition: '晴れ',     hi: 26, lo: 19 },
  '熊本県':   { kind: 'cloud', temp: 22, condition: '曇り',     hi: 24, lo: 17 },
  '大分県':   { kind: 'sun',   temp: 24, condition: '晴れ',     hi: 26, lo: 19 },
  '宮崎県':   { kind: 'cloud', temp: 24, condition: '曇り',     hi: 26, lo: 19 },
  '鹿児島県': { kind: 'sun',   temp: 25, condition: '晴れ',     hi: 27, lo: 20 },
  '沖縄県':   { kind: 'rain',  temp: 27, condition: '雨',       hi: 28, lo: 24 },
};

export function lookupWeather(pref) {
  if (!pref || !PREF_WEATHER[pref]) return null;
  const w = PREF_WEATHER[pref];
  const rain = w.kind === 'rain' ? 80 : w.kind === 'cloud' ? 30 : 10;
  const humidity = w.kind === 'rain' ? 78 : w.kind === 'cloud' ? 60 : 45;
  return { ...w, rain, humidity };
}

export const HQ = { pref: '東京都', city: '葛飾区', label: '東京都 葛飾区（本社）' };

export function placeLabel(place) {
  if (!place) return '—';
  if (place.special === 'office')  return '社内';
  if (place.special === 'off')     return '—';
  const p = place.pref || '';
  const c = place.city || '';
  return [p, c].filter(Boolean).join(' ') || '—';
}

export function backLabel(back, now) {
  if (!back || back.type === 'none')     return '—';
  if (back.type === 'undecided')          return '未定';
  if (back.type === 'jikitatsu')          return '直帰';
  if (back.type === 'today')              return back.time ? `本日 ${back.time}` : '本日中';
  if (back.type === 'after_today' && back.date) {
    const d = new Date(back.date + 'T00:00:00');
    const days = ['日','月','火','水','木','金','土'];
    const td = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diff = Math.round((d - td) / 86400000);
    const label = `${d.getMonth()+1}/${d.getDate()}(${days[d.getDay()]})`;
    let badge = '';
    if (diff === 1) badge = '明日';
    else if (diff > 1) badge = `${diff}日後`;
    else if (diff < 0) badge = `${-diff}日前`;
    return { label, badge, time: back.time };
  }
  return '—';
}
