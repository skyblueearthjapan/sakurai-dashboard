from pydantic import BaseModel, Field
from typing import Any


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
    completedAt: str | None = Field(default=None)
    attachments: list[AttachmentOut] = Field(default_factory=list)

    model_config = {"from_attributes": True}


class StaffPatch(BaseModel):
    name: str | None = None
    role: str | None = None
    status: str | None = None
    place: dict[str, Any] | None = None
    client: str | None = None
    back: dict[str, Any] | None = None
    memo: str | None = None
    completedAt: str | None = None
