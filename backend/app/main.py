import asyncio
import secrets
from contextlib import asynccontextmanager
from typing import Any

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select, func
from sqlalchemy.orm import Session
from sse_starlette.sse import EventSourceResponse

from .db import Base, engine, get_db
from .models import Staff, Attachment, Event
from .schemas import StaffCreate, StaffOut, StaffPatch, AttachmentIn, AttachmentOut, EventIn, EventOut
from .events import bus
from .seed import INITIAL_STAFF
from . import cloudflare


def staff_to_out(s: Staff) -> dict[str, Any]:
    return {
        "id": s.id,
        "name": s.name,
        "role": s.role,
        "status": s.status,
        "place": s.place or {},
        "client": s.client or "",
        "back": s.back or {"type": "none"},
        "memo": s.memo or "",
        "completedAt": s.completed_at,
        "attachments": [
            {"id": a.id, "name": a.name, "size": a.size, "type": a.type, "date": a.date}
            for a in s.attachments
        ],
        "events": [
            {"id": e.id, "date": e.date, "endDate": e.end_date,
             "title": e.title, "time": e.time, "kind": e.kind}
            for e in s.events
        ],
    }


def next_staff_id(db: Session) -> str:
    rows = db.execute(select(Staff.id)).scalars().all()
    nums = []
    for r in rows:
        try:
            nums.append(int(r[1:]))
        except (ValueError, IndexError):
            pass
    nxt = (max(nums) if nums else 0) + 1
    return f"S{nxt:03d}"


def seed_if_empty(db: Session) -> None:
    if db.execute(select(func.count(Staff.id))).scalar() != 0:
        return
    for i, row in enumerate(INITIAL_STAFF):
        s = Staff(
            id=row["id"],
            name=row["name"],
            role=row["role"],
            status=row["status"],
            place=row["place"],
            client=row["client"],
            back=row["back"],
            memo=row["memo"],
            completed_at=None,
            sort_order=i,
        )
        for a in row.get("attachments", []):
            s.attachments.append(Attachment(
                id=a["id"], name=a["name"], size=a["size"],
                type=a["type"], date=a["date"],
            ))
        db.add(s)
    db.commit()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)
    from .db import SessionLocal
    with SessionLocal() as db:
        seed_if_empty(db)
    yield


app = FastAPI(title="Sakurai Denso Presence Dashboard API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"ok": True}


@app.get("/api/staff", response_model=list[StaffOut])
def list_staff(db: Session = Depends(get_db)):
    rows = db.execute(select(Staff).order_by(Staff.sort_order, Staff.id)).scalars().all()
    return [staff_to_out(s) for s in rows]


@app.post("/api/staff", response_model=StaffOut, status_code=201)
async def create_staff(payload: StaffCreate, db: Session = Depends(get_db)):
    next_id = next_staff_id(db)
    last_order = db.execute(select(func.max(Staff.sort_order))).scalar() or 0
    s = Staff(
        id=next_id,
        name=payload.name,
        role=payload.role,
        status="在席",
        place={"special": "office"},
        client="",
        back={"type": "none"},
        memo="",
        completed_at=None,
        sort_order=last_order + 1,
    )
    db.add(s)
    db.commit()
    db.refresh(s)
    out = staff_to_out(s)
    await bus.publish("staff.created", out)
    return out


@app.patch("/api/staff/{staff_id}", response_model=StaffOut)
async def update_staff(staff_id: str, payload: StaffPatch, db: Session = Depends(get_db)):
    s = db.get(Staff, staff_id)
    if not s:
        raise HTTPException(404, "staff not found")
    data = payload.model_dump(exclude_unset=True)
    if "completedAt" in data:
        s.completed_at = data.pop("completedAt")
    for k, v in data.items():
        setattr(s, k, v)
    db.commit()
    db.refresh(s)
    out = staff_to_out(s)
    await bus.publish("staff.updated", out)
    return out


@app.delete("/api/staff/{staff_id}", status_code=204)
async def delete_staff(staff_id: str, db: Session = Depends(get_db)):
    s = db.get(Staff, staff_id)
    if not s:
        raise HTTPException(404, "staff not found")
    db.delete(s)
    db.commit()
    await bus.publish("staff.deleted", {"id": staff_id})


@app.post("/api/staff/{staff_id}/attachments", response_model=AttachmentOut, status_code=201)
async def add_attachment(staff_id: str, payload: AttachmentIn, db: Session = Depends(get_db)):
    s = db.get(Staff, staff_id)
    if not s:
        raise HTTPException(404, "staff not found")
    a = Attachment(
        id="a" + secrets.token_hex(4),
        staff_id=staff_id,
        name=payload.name,
        size=payload.size,
        type=payload.type,
        date=payload.date,
    )
    db.add(a)
    db.commit()
    db.refresh(s)
    await bus.publish("staff.updated", staff_to_out(s))
    return {"id": a.id, "name": a.name, "size": a.size, "type": a.type, "date": a.date}


@app.delete("/api/staff/{staff_id}/attachments/{attach_id}", status_code=204)
async def remove_attachment(staff_id: str, attach_id: str, db: Session = Depends(get_db)):
    a = db.get(Attachment, attach_id)
    if not a or a.staff_id != staff_id:
        raise HTTPException(404, "attachment not found")
    db.delete(a)
    db.commit()
    s = db.get(Staff, staff_id)
    if s:
        await bus.publish("staff.updated", staff_to_out(s))


MAX_EVENTS_PER_STAFF = 500


@app.post("/api/staff/{staff_id}/events", response_model=EventOut, status_code=201)
async def add_event(staff_id: str, payload: EventIn, db: Session = Depends(get_db)):
    s = db.get(Staff, staff_id)
    if not s:
        raise HTTPException(404, "staff not found")
    # 予定の追加は毎回そのスタッフの全オブジェクト（予定・添付を含む）を SSE で再配信する。
    # 件数が無制限だと N 件目の追加コストが O(N) になり、暴走リトライ 1 つで
    # 同居サービスごと VPS を巻き添えにできてしまう。10 人規模には十分すぎる上限を置く。
    count = db.execute(
        select(func.count(Event.id)).where(Event.staff_id == staff_id)
    ).scalar()
    if count >= MAX_EVENTS_PER_STAFF:
        raise HTTPException(409, f"too many events (max {MAX_EVENTS_PER_STAFF})")
    e = Event(
        id="ev" + secrets.token_hex(6),
        staff_id=staff_id,
        date=payload.date,
        end_date=payload.endDate,
        title=payload.title,
        time=payload.time,
        kind=payload.kind,
    )
    db.add(e)
    db.commit()
    db.refresh(s)
    await bus.publish("staff.updated", staff_to_out(s))
    return {"id": e.id, "date": e.date, "endDate": e.end_date,
            "title": e.title, "time": e.time, "kind": e.kind}


@app.delete("/api/staff/{staff_id}/events/{event_id}", status_code=204)
async def remove_event(staff_id: str, event_id: str, db: Session = Depends(get_db)):
    e = db.get(Event, event_id)
    if not e or e.staff_id != staff_id:
        raise HTTPException(404, "event not found")
    db.delete(e)
    db.commit()
    s = db.get(Staff, staff_id)
    if s:
        await bus.publish("staff.updated", staff_to_out(s))


@app.post("/api/reset", status_code=204)
async def reset_data(db: Session = Depends(get_db)):
    # SQLite は FK の ON DELETE CASCADE が既定で無効なため、子テーブルを先に明示削除する
    db.query(Event).delete()
    db.query(Attachment).delete()
    db.query(Staff).delete()
    db.commit()
    seed_if_empty(db)
    rows = db.execute(select(Staff).order_by(Staff.sort_order, Staff.id)).scalars().all()
    await bus.publish("staff.reset", [staff_to_out(s) for s in rows])


@app.get("/api/access-emails")
async def get_access_emails():
    return {
        "enabled": cloudflare.is_enabled(),
        "emails": await cloudflare.list_emails(),
    }


@app.post("/api/access-emails", status_code=201)
async def add_access_email(payload: dict):
    email = (payload.get("email") or "").strip().lower()
    if "@" not in email:
        raise HTTPException(400, "invalid email")
    current = await cloudflare.list_emails()
    if email in [e.lower() for e in current]:
        return {"emails": current}
    updated = await cloudflare.replace_emails(current + [email])
    return {"emails": updated}


@app.delete("/api/access-emails/{email}", status_code=200)
async def remove_access_email(email: str):
    current = await cloudflare.list_emails()
    kept = [e for e in current if e.lower() != email.lower()]
    if len(kept) == len(current):
        raise HTTPException(404, "email not in group")
    updated = await cloudflare.replace_emails(kept)
    return {"emails": updated}


@app.get("/api/events")
async def sse_events(request: Request):
    q = await bus.subscribe()

    async def gen():
        try:
            yield {"event": "hello", "data": "ok"}
            while True:
                if await request.is_disconnected():
                    break
                try:
                    msg = await asyncio.wait_for(q.get(), timeout=15.0)
                    import json as _json
                    parsed = _json.loads(msg)
                    yield {"event": parsed["event"], "data": _json.dumps(parsed["data"], ensure_ascii=False)}
                except asyncio.TimeoutError:
                    yield {"event": "ping", "data": ""}
        finally:
            bus.unsubscribe(q)

    return EventSourceResponse(gen())
