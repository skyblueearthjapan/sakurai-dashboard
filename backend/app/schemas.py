import re
from datetime import date as _date, time as _time
from pydantic import AliasChoices, BaseModel, Field, field_validator, model_validator
from typing import Any

EVENT_KINDS = ("訪問", "工事", "社内", "休み", "その他")
_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_TIME_RE = re.compile(r"^\d{2}:\d{2}$")
# フロントの calExpandEvents が連日予定を展開する上限（calendarCore.js と一致させること）
MAX_SPAN_DAYS = 90


def _valid_date(v: str, field: str) -> str:
    """書式と、実在する日付かどうかの両方を検証する。
    正規表現だけだと 2026-02-30 が通り、フロントで Invalid Date になって
    どのセルにも描画されない（=削除もできない）行が DB に残る。"""
    if not _DATE_RE.match(v):
        raise ValueError(f"{field} must be YYYY-MM-DD")
    try:
        _date.fromisoformat(v)
    except ValueError:
        raise ValueError(f"{field} is not a real calendar date")
    return v


class EventOut(BaseModel):
    id: str
    date: str
    # DB カラムは end_date。ORM から直接組み立てても落ちないよう別名を許す。
    endDate: str | None = Field(
        default=None, validation_alias=AliasChoices("endDate", "end_date")
    )
    title: str
    time: str | None = Field(default=None)
    kind: str

    model_config = {"from_attributes": True, "populate_by_name": True}


class EventIn(BaseModel):
    date: str
    endDate: str | None = None
    title: str = Field(max_length=120)
    time: str | None = None
    kind: str = "その他"

    model_config = {"extra": "forbid"}

    @field_validator("date")
    @classmethod
    def _date_format(cls, v: str) -> str:
        return _valid_date(v, "date")

    @field_validator("endDate", "time", mode="before")
    @classmethod
    def _blank_to_none(cls, v: Any) -> Any:
        return v or None

    @field_validator("endDate")
    @classmethod
    def _end_date_format(cls, v: str | None) -> str | None:
        return _valid_date(v, "endDate") if v is not None else None

    @field_validator("time")
    @classmethod
    def _time_format(cls, v: str | None) -> str | None:
        if v is None:
            return None
        if not _TIME_RE.match(v):
            raise ValueError("time must be HH:MM")
        try:
            _time.fromisoformat(v)
        except ValueError:
            raise ValueError("time is not a real clock time")
        return v

    @field_validator("title")
    @classmethod
    def _title_required(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("title is required")
        return v

    @field_validator("kind")
    @classmethod
    def _kind_known(cls, v: str) -> str:
        if v not in EVENT_KINDS:
            raise ValueError(f"kind must be one of {EVENT_KINDS}")
        return v

    @model_validator(mode="after")
    def _span_sane(self):
        # ゼロ埋め ISO 文字列なので辞書順比較で日付順比較になる
        if self.endDate is not None:
            # 終了日が開始日以前なら単日予定として扱う（フロントの calIsSpan と同じ判定）
            if self.endDate <= self.date:
                self.endDate = None
            else:
                span = (_date.fromisoformat(self.endDate) - _date.fromisoformat(self.date)).days + 1
                if span > MAX_SPAN_DAYS:
                    # 年の打ち間違い（2126-07-11 等）を弾く。フロントは 90 日で展開を打ち切るため、
                    # これを超える予定はスパンバーだけが延々と残り続けて月表示を壊す。
                    raise ValueError(f"span must be {MAX_SPAN_DAYS} days or fewer")
        return self


class AttachmentOut(BaseModel):
    id: str
    name: str
    size: int
    type: str
    date: str

    model_config = {"from_attributes": True}


class AttachmentIn(BaseModel):
    name: str
    size: int = 0
    type: str = ""
    date: str


class StaffBase(BaseModel):
    name: str
    role: str


class StaffCreate(StaffBase):
    pass


class StaffOut(BaseModel):
    id: str
    name: str
    role: str
    status: str
    place: dict[str, Any]
    client: str
    back: dict[str, Any]
    memo: str
    # DB カラムは completed_at。ORM から直接組み立てても落ちないよう別名を許す。
    completedAt: str | None = Field(
        default=None, validation_alias=AliasChoices("completedAt", "completed_at")
    )
    attachments: list[AttachmentOut] = Field(default_factory=list)
    events: list[EventOut] = Field(default_factory=list)

    model_config = {"from_attributes": True, "populate_by_name": True}


class StaffPatch(BaseModel):
    name: str | None = None
    role: str | None = None
    status: str | None = None
    place: dict[str, Any] | None = None
    client: str | None = None
    back: dict[str, Any] | None = None
    memo: str | None = None
    completedAt: str | None = None


class KeyIn(BaseModel):
    """`POST /api/key` の本文。キーはクエリ `?k=` でも受け付けるため必須にしない。"""
    key: str | None = None

    model_config = {"extra": "forbid"}
