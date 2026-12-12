"""Creates tables and the default training logins on first start.

Default logins are TEST credentials for this training app only (also listed in README.md).
"""
from sqlalchemy import select

from .db import Base, SessionLocal, engine
from .models import User
from .security import hash_password

DEFAULT_USERS = [
    # username, password, full name, role, branch
    ("admin", "admin123", "Training Admin", "admin", "YPR"),
    ("supervisor", "super123", "Priya Supervisor", "supervisor", "YPR"),
    ("trainee1", "train123", "Anu Telecaller", "telecaller", "YPR"),
    ("trainee2", "train123", "Ravi Operations", "operations", "RNR"),
    ("trainee3", "train123", "Kiran Collection", "collection_agent", "SMG"),
    ("trainee4", "train123", "Meena Accounts", "accounts", "YPR"),
    ("trainee5", "train123", "Arjun DSR", "dsr", "SGR"),
]


def init_db() -> None:
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        if db.scalar(select(User).limit(1)) is None:
            sup_id = None
            for username, pw, name, role, branch in DEFAULT_USERS:
                u = User(username=username, password_hash=hash_password(pw), full_name=name, role=role,
                         branch_code=branch, supervisor_id=sup_id)
                db.add(u)
                db.flush()
                if role == "supervisor":
                    sup_id = u.id
            db.commit()
