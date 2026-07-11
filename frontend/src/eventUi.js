// 予定カレンダーの UI 共通処理（PC版・モバイル版で共有）
import { calSpanDays, calMD } from './calendarCore.js';

// サーバ（schemas.py の MAX_SPAN_DAYS）と一致させること
export const MAX_SPAN_DAYS = 90;

// api.js は `404 Not Found: {"detail":...}` のような生の HTTP 文字列を投げてくる。
// そのまま alert に出すと利用者には読めないので、日本語に落とす。生の内容は console に残す。
export function friendlyFail(verb) {
  return (err) => {
    console.error(`event ${verb} failed`, err);
    const raw = String(err?.message || '');
    const msg =
      raw.startsWith('422') ? '入力内容が正しくありません。日付・用件を確認してください。'
      : raw.startsWith('404') ? '対象の予定が見つかりませんでした。画面を更新してください。'
      : raw.startsWith('5')   ? 'サーバでエラーが発生しました。少し待って再度お試しください。'
      : '通信に失敗しました。ネットワークを確認してください。';
    alert(`予定の${verb}に失敗しました。\n${msg}`);
  };
}

// 予定の削除は取り消せない。特に連日予定は 1 件のレコードなので、1 日ぶんのつもりで
// 消すと期間全体が消える。添付ファイルの削除と同様、必ず確認する。
export function confirmDeleteEvent(e) {
  const days = calSpanDays(e);
  if (days <= 1) return confirm(`「${e.title}」を削除しますか？`);
  return confirm(
    `「${e.title}」は ${calMD(e.date)}〜${calMD(e.endDate)}（${days}日間）の連日予定です。\n` +
    `削除すると期間全体がまとめて消えます。よろしいですか？`
  );
}
