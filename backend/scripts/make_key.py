"""配布用アクセスキーを 1 本生成して表示する。

    python backend/scripts/make_key.py

出てきた文字列を APP_ACCESS_KEYS に `ラベル:キー` の形で入れる。
  APP_ACCESS_KEYS=桜井電装:<ここに貼る>
"""

import secrets

# 24 バイト -> 32 文字。access_key.py の [A-Za-z0-9_-]{24,} を満たし、
# URL のフラグメントにそのまま載せられる。
print(secrets.token_urlsafe(24))
