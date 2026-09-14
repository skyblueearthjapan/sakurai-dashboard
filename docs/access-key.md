# アクセスキー（共有リンク）運用メモ

所在ダッシュボードは **ログイン画面を持たない**。代わりに、会社が配る 1 本のリンクを
開いた端末だけが使えるようになっている。

```
https://dashboard.sakuraidenso.net/#k=<アクセスキー>
```

このリンクを一度開くと、ブラウザに長期の Cookie（約 400 日）が保存される。
以後はブックマークや `https://dashboard.sakuraidenso.net/` だけで開ける。

## 仕組み（3 行）

- `#k=` のキーをアプリが `POST /api/key` に渡し、HttpOnly Cookie `sd_key` に引き換える。
- 以後 `/api/*`（`/api/health` を除く）はこの Cookie が無いと 401 になる。
- キーは誰が使ったかを区別しない。**「配られたリンクを持っているか」だけを見る。**

## キーの作り方

VPS でも手元でもよい。

```bash
python backend/scripts/make_key.py
```

32 文字の文字列が出る。これを `/opt/sakurai-dashboard/.env` に入れる。

```
APP_ACCESS_KEYS=桜井電装:xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

- 形式は `ラベル:キー`。カンマ区切りで複数書ける。
- ラベルはログと `GET /api/me` に出るだけの識別名。キーそのものはログに出さない。
- キーは `A-Z a-z 0-9 _ -` の 24 文字以上。条件を外れた項目は読み捨てられる。

反映：

```bash
cd /opt/sakurai-dashboard
docker compose -f docker-compose.prod.yml up -d api
```

> `APP_ACCESS_KEYS` が空のまま起動すると、`/api/health` 以外の API がすべて
> 503「アクセスキーが未設定です」を返す。全公開になる事故を避けるための仕様。

## 配り方

- 社内グループ（LINE WORKS など）にリンクを 1 本流す。
- **リンクそのものが鍵**。社外に転送しない、SNS に貼らない、と添えて配る。
- 受け取った人は一度開くだけでよい。スマホ・PC など端末ごとに一度ずつ開く。

## 入れ替え（ローテーション）

退職・端末紛失・リンク流出のときは、キーを入れ替える。

1. 新しいキーを作る。
2. **移行期間を作る場合**は、旧キーと並べて 2 本にする。

   ```
   APP_ACCESS_KEYS=桜井電装:<新キー>,旧リンク:<旧キー>
   ```

3. `docker compose -f docker-compose.prod.yml up -d api` で反映し、新リンクを配る。
4. 数日おいて旧キーを削除する。

   ```
   APP_ACCESS_KEYS=桜井電装:<新キー>
   ```

5. もう一度 `up -d api`。旧リンクを開いていた端末はその時点で
   「このリンクからは使えません」に変わる。

移行期間が要らない場合は 2・4 を飛ばして、いきなり新キー 1 本に差し替えてよい。
ただし全員が新リンクを開き直すまで誰も使えなくなる点に注意。

## 使えなくなったときの確認順

1. 画面に「このリンクからは使えません」→ その端末の Cookie が無い／キーが変わった。
   最新の配布リンクを開き直す。
2. 画面が真っ白・エラー → `docker compose -f docker-compose.prod.yml logs api` を見る。
   起動ログに `アクセスキー設定済み: 桜井電装` が出ていれば設定は読めている。
3. `APP_ACCESS_KEYS が未設定です` の警告が出ていれば `.env` を確認する。
