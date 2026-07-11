from pathlib import Path
from sqlalchemy import create_engine, event as sa_event
from sqlalchemy.orm import sessionmaker, DeclarativeBase
import os

DB_PATH = os.environ.get("SD_DB_PATH", "/data/db.sqlite")
Path(DB_PATH).parent.mkdir(parents=True, exist_ok=True)

engine = create_engine(
    f"sqlite:///{DB_PATH}",
    connect_args={"check_same_thread": False},
    future=True,
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


@sa_event.listens_for(engine, "connect")
def _enable_sqlite_foreign_keys(dbapi_conn, _record):
    """SQLite は外部キー制約が既定で無効。有効化しないとモデルの ON DELETE CASCADE が
    ただの飾りになり、親を消しても子が孤児として残りうる。書き込み時のみ効くので、
    既存データの再検証は走らない（＝既存 DB に対して安全）。"""
    cur = dbapi_conn.cursor()
    cur.execute("PRAGMA foreign_keys=ON")
    cur.close()


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
