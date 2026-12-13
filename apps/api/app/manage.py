"""Small admin tool for training logins. Run from apps/api:

    ..\\..\\.venv\\Scripts\\python -m app.manage list
    ..\\..\\.venv\\Scripts\\python -m app.manage add <username> <password> "<Full name>" <role> [branch]
    ..\\..\\.venv\\Scripts\\python -m app.manage password <username> <new-password>
    ..\\..\\.venv\\Scripts\\python -m app.manage disable <username>

Roles: see app/roles.py (telecaller, dsr, collection_agent, operations, accounts, supervisor, admin).
New trainees report to the first supervisor. Their practice data is created on first login.
"""
from __future__ import annotations

import sys

from sqlalchemy import select

from .bootstrap import init_db
from .db import SessionLocal
from .models import User
from .roles import ROLES
from .security import hash_password


def main(argv: list[str]) -> int:
    init_db()
    if not argv or argv[0] not in ("list", "add", "password", "disable"):
        print(__doc__)
        return 1
    cmd, args = argv[0], argv[1:]
    with SessionLocal() as db:
        if cmd == "list":
            for u in db.scalars(select(User).order_by(User.id)):
                print(f"{u.username:15} {u.role:17} {u.branch_code:5} {'active' if u.active else 'disabled':9} {u.full_name}")
            return 0
        if cmd == "add":
            if len(args) < 4:
                print("add needs: <username> <password> \"<Full name>\" <role> [branch]")
                return 1
            username, pw, name, role = args[:4]
            if role not in ROLES:
                print(f"Unknown role {role}. Use one of: {', '.join(ROLES)}")
                return 1
            if len(pw) < 6:
                print("Password must be at least 6 characters")
                return 1
            if db.scalar(select(User).where(User.username == username)):
                print(f"{username} already exists")
                return 1
            sup = db.scalar(select(User).where(User.role == "supervisor").order_by(User.id))
            db.add(User(username=username, password_hash=hash_password(pw), full_name=name, role=role,
                        branch_code=args[4] if len(args) > 4 else "YPR", supervisor_id=sup.id if sup else None))
            db.commit()
            print(f"Added {username} ({ROLES[role]['label']})")
            return 0
        u = db.scalar(select(User).where(User.username == args[0])) if args else None
        if not u:
            print("User not found")
            return 1
        if cmd == "password":
            if len(args) < 2 or len(args[1]) < 6:
                print("password needs: <username> <new-password> (at least 6 characters)")
                return 1
            u.password_hash = hash_password(args[1])
        else:
            u.active = False
        db.commit()
        print("Done")
        return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
