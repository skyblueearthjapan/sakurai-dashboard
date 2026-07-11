import asyncio
import json
from typing import Any


class EventBus:
    def __init__(self) -> None:
        self._subscribers: set[asyncio.Queue] = set()

    async def subscribe(self) -> asyncio.Queue:
        q: asyncio.Queue = asyncio.Queue(maxsize=64)
        self._subscribers.add(q)
        return q

    def unsubscribe(self, q: asyncio.Queue) -> None:
        self._subscribers.discard(q)

    async def publish(self, event: str, data: Any) -> None:
        payload = {"event": event, "data": data}
        msg = json.dumps(payload, ensure_ascii=False)
        resync = json.dumps({"event": "staff.resync", "data": None})
        for q in list(self._subscribers):
            try:
                q.put_nowait(msg)
            except asyncio.QueueFull:
                # 取りこぼしを黙って捨てると、そのブラウザは以後ずっと古い所在を
                # 表示し続ける（EventSource は切断時しか再接続しない）。
                # キューを捨てて「全部取り直せ」の合図だけを残す。
                while not q.empty():
                    q.get_nowait()
                q.put_nowait(resync)


# プロセス内シングルトン。uvicorn を複数ワーカーで起動すると、ワーカー B の書き込みは
# ワーカー A に繋がっている SSE クライアントに届かず、一部の利用者だけ画面が更新されなくなる。
# --workers は付けないこと（Dockerfile の CMD 参照）。
bus = EventBus()
