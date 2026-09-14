"""共有リンク（合言葉）方式のアクセス制御。

Cloudflare Access（メール OTP）を外す代わりに、会社が配る
`https://dashboard.sakuraidenso.net/#k=<key>` を一度開いた端末だけが使えるようにする。

個人を識別する仕組みではない。「配られたリンクを持っている端末かどうか」だけを見る。
それでも、スタッフ CRUD・添付・予定・`POST /api/reset` が誰でも叩ける状態よりははるかにましで、
運用（10 人規模・社内利用）に対して過剰でもない。
"""

import hmac
import logging
import os
import re

from fastapi import Request

logger = logging.getLogger("sakurai.access_key")

COOKIE_NAME = "sd_key"
HEADER_NAME = "X-App-Key"

# 400 日。ブラウザが受け入れる Cookie 寿命の上限付近。
# 「一度開けば当分使える」を成立させるのが目的なので、短くする意味がない。
COOKIE_MAX_AGE = 34_560_000

# URL のフラグメントにそのまま載せる前提なので、エスケープの要らない文字だけに限る。
# 24 文字未満は総当たり耐性が足りないため、設定ミスとして読み捨てる。
_KEY_RE = re.compile(r"^[A-Za-z0-9_-]{24,}$")


def _parse(raw: str) -> dict[str, str]:
    """`label:key,label:key` を `{key: label}` に変換する。

    ログにはラベルしか出さない。キーそのものを出すと、ログを見られた時点で
    配布リンクが漏れるのと同じことになる。
    """
    keys: dict[str, str] = {}
    for index, chunk in enumerate(raw.split(","), start=1):
        chunk = chunk.strip()
        if not chunk:
            continue
        # ラベルに `:` が含まれてもいいよう、最後の `:` で切る。
        label, sep, key = chunk.rpartition(":")
        label, key = label.strip(), key.strip()
        if not sep or not label or not _KEY_RE.match(key):
            logger.warning(
                "APP_ACCESS_KEYS: %d 番目の項目を無視しました "
                "（`ラベル:キー` 形式、キーは [A-Za-z0-9_-] の 24 文字以上）",
                index,
            )
            continue
        if key in keys:
            logger.warning(
                "APP_ACCESS_KEYS: %d 番目のキーが重複しています（ラベル「%s」を採用）",
                index,
                label,
            )
        keys[key] = label
    return keys


KEYS: dict[str, str] = _parse(os.environ.get("APP_ACCESS_KEYS", ""))


def is_configured() -> bool:
    return bool(KEYS)


def labels() -> list[str]:
    return list(KEYS.values())


def match(candidate: str) -> str | None:
    """候補が設定済みキーのどれかと一致すればそのラベルを返す。

    比較は必ず全件走らせる（早期 return しない）。一致した位置で処理時間が変わると、
    それ自体がキーの手掛かりになる。
    """
    if not candidate:
        return None
    probe = candidate.encode("utf-8")
    found: str | None = None
    for key, label in KEYS.items():
        if hmac.compare_digest(probe, key.encode("utf-8")):
            found = label
    return found


def resolve(
    request: Request,
    *,
    body_key: str | None = None,
) -> tuple[str, str] | None:
    """リクエストからキーを解決し、`(キー, ラベル)` を返す。見つからなければ None。

    見るのは本文（引き換え時のみ）→ Cookie → ヘッダ。クエリ `?k=` は受け付けない。
    クエリ文字列はアクセスログやリファラに残り、配布リンクが漏れる経路になる。
    """
    candidates: list[str] = []
    # 明示的に提示されたキー（引き換え要求）を最優先にする。古い Cookie を持ったまま
    # 新しいリンクを開いたとき、新しい方に更新されないと鍵の入れ替えができない。
    if body_key:
        candidates.append(body_key)
    cookie_key = request.cookies.get(COOKIE_NAME)
    if cookie_key:
        candidates.append(cookie_key)
    header_key = request.headers.get(HEADER_NAME)
    if header_key:
        candidates.append(header_key)

    for candidate in candidates:
        label = match(candidate)
        if label is not None:
            return candidate, label
    return None
