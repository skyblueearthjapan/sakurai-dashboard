from sqlalchemy import String, Integer, ForeignKey, JSON, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from datetime import datetime, timezone
from .db import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Staff(Base):
    __tablename__ = "staff"

    id: Mapped[str] = mapped_column(String(8), primary_key=True)
    name: Mapped[str] = mapped_column(String(64), nullable=False)
    role: Mapped[str] = mapped_column(String(16), nullable=False)
    status: Mapped[str] = mapped_column(String(8), nullable=False, default="在席")
    place: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    client: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    back: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    memo: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    completed_at: Mapped[str | None] = mapped_column(String(8), nullable=True, default=None)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    attachments: Mapped[list["Attachment"]] = relationship(
        back_populates="staff",
        cascade="all, delete-orphan",
        order_by="Attachment.created_at",
    )

    events: Mapped[list["Event"]] = relationship(
        back_populates="staff",
        cascade="all, delete-orphan",
        order_by="Event.date, Event.time, Event.created_at",
    )


class Attachment(Base):
    __tablename__ = "attachments"

    id: Mapped[str] = mapped_column(String(16), primary_key=True)
    staff_id: Mapped[str] = mapped_column(String(8), ForeignKey("staff.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    size: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    type: Mapped[str] = mapped_column(String(16), nullable=False, default="")
    date: Mapped[str] = mapped_column(String(10), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=_utcnow)

    staff: Mapped[Staff] = relationship(back_populates="attachments")


class Event(Base):
    """予定カレンダーの1件。date/end_date/time はローカル日付・時刻の文字列で保持する
    （Date/DateTime に変換するとタイムゾーンで日付がずれるため）。"""
    __tablename__ = "events"

    id: Mapped[str] = mapped_column(String(16), primary_key=True)
    staff_id: Mapped[str] = mapped_column(String(8), ForeignKey("staff.id", ondelete="CASCADE"))
    date: Mapped[str] = mapped_column(String(10), nullable=False)
    end_date: Mapped[str | None] = mapped_column(String(10), nullable=True, default=None)
    title: Mapped[str] = mapped_column(String(120), nullable=False)
    time: Mapped[str | None] = mapped_column(String(5), nullable=True, default=None)
    kind: Mapped[str] = mapped_column(String(8), nullable=False, default="その他")
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=_utcnow)

    staff: Mapped[Staff] = relationship(back_populates="events")
