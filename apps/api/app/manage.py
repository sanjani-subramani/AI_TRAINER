"""Admin tool for the training clone. Run from apps/api with the repo's virtual environment:

    ..\\..\\.venv\\Scripts\\python -m app.manage init            create tables, seed practice data, create the
                                                         fake logins and PRINT their passwords once
    ..\\..\\.venv\\Scripts\\python -m app.manage reseed          rebuild the seed and every sandbox (keeps logins)
    ..\\..\\.venv\\Scripts\\python -m app.manage list            list logins
    ..\\..\\.venv\\Scripts\\python -m app.manage password <user> [new-password]   (random if omitted; printed once)
    ..\\..\\.venv\\Scripts\\python -m app.manage unlock <user>   clear the 5-failed-attempts lock
    ..\\..\\.venv\\Scripts\\python -m app.manage reset <user>    reset that login's practice data
    ..\\..\\.venv\\Scripts\\python -m app.manage reset-progress <user>   clear that login's AI Trainer progress
                                                         (tasks, lessons, quiz answers, practice calls, flags, sign-off)
    ..\\..\\.venv\\Scripts\\python -m app.manage add-trainee <user> "<Display name>"
    ..\\..\\.venv\\Scripts\\python -m app.manage approve-content   approve every real-CRM lesson, quiz, tour,
                                                         task, customer and the facts (practice examples stay draft)

Passwords are never stored in files or docs; only their hashes are in the database.
"""
from __future__ import annotations

import sys

from sqlalchemy import select

from .core.security import hash_password, random_password
from .core.serialize import now_utc
from .db import Base, SessionLocal, engine
from .models import Sandbox, TrainingLogin
from .seed import data
from .seed.builder import build_template, login_employee_codes
from .services.sandbox import clear_sandbox, ensure_sandbox, reset_sandbox


def sandbox_for(user: str) -> str:
    return f"sbx-{user}"


def _create_login(db, user: str, troles: str, display: str, codes: dict, supervisor: str | None) -> str:
    code, member = codes.get(user, (None, None))
    password = random_password()
    db.add(TrainingLogin(user_name=user, pswd=hash_password(password), failed_attempts=0, training_role=troles,
                         display_name=display, home_sandbox=sandbox_for(user), employee_id=code, member_id=member,
                         supervisor_user_name=supervisor, active=True, created_at=now_utc()))
    ensure_sandbox(db, sandbox_for(user), user)
    return password


def cmd_init(reseed: bool = False) -> int:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        build_template(db)
        db.commit()
        codes = login_employee_codes(db)
        created = []
        for user, troles, _role, _dept, display in data.LOGINS:
            login = db.scalar(select(TrainingLogin).where(TrainingLogin.user_name == user))
            if login is None:
                pw = _create_login(db, user, troles, display, codes, "supervisor" if troles == "trainee" else None)
                created.append((user, pw))
            else:
                login.employee_id, login.member_id = codes.get(user, (login.employee_id, login.member_id))
        # Rebuild every existing sandbox from the new template.
        for box in db.scalars(select(Sandbox).where(Sandbox.id != "template")).all():
            clear_sandbox(db, box.id)
            from .services.sandbox import copy_template

            copy_template(db, box.id)
        # Extra trainees added later keep pointing at a copy of trainee1's employee record.
        for login in db.scalars(select(TrainingLogin)).all():
            if login.employee_id is None and login.training_role == "trainee":
                login.employee_id, login.member_id = codes.get("trainee1", (None, None))
        db.commit()
    if created:
        print("Training logins created. Write these passwords down now; they are not shown again:")
        for user, pw in created:
            print(f"  {user:12} {pw}")
    elif not reseed:
        print("Logins already exist (passwords unchanged). Use 'password <user>' to set a new one.")
    print("Practice data ready.")
    return 0


def main(argv: list[str]) -> int:
    if not argv:
        print(__doc__)
        return 1
    cmd, args = argv[0], argv[1:]
    if cmd == "init":
        return cmd_init()
    if cmd == "reseed":
        return cmd_init(reseed=True)
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        if cmd == "list":
            for lg in db.scalars(select(TrainingLogin).order_by(TrainingLogin.id)):
                state = "locked" if (lg.failed_attempts or 0) >= 5 else ("active" if lg.active else "disabled")
                print(f"{lg.user_name:12} {lg.training_role:10} {lg.employee_id or '-':10} {state:8} {lg.display_name}")
            return 0
        if cmd == "approve-content":
            from .services.trainer import content

            done = content.approve_all(db, "admin", now_utc())
            db.commit()
            print(f"Approved {len(done)} content file(s)" + "".join(f"\n  {p}" for p in done))
            return 0
        if cmd == "add-trainee":
            if not args:
                print('add-trainee needs: <user> ["Display name"]')
                return 1
            user = args[0]
            if db.scalar(select(TrainingLogin).where(TrainingLogin.user_name == user)):
                print(f"{user} already exists")
                return 1
            codes = login_employee_codes(db)
            # ASSUMPTION A-112: extra trainees act as the employee record of trainee1 inside their own sandbox.
            codes[user] = codes.get("trainee1", (None, None))
            pw = _create_login(db, user, "trainee", args[1] if len(args) > 1 else user, codes, "supervisor")
            db.commit()
            print(f"Added {user}. Password (shown once): {pw}")
            return 0
        login = db.scalar(select(TrainingLogin).where(TrainingLogin.user_name == args[0])) if args else None
        if login is None:
            print("Login not found")
            return 1
        if cmd == "password":
            pw = args[1] if len(args) > 1 else random_password()
            if len(pw) < 6:
                print("Password must be at least 6 characters")
                return 1
            login.pswd = hash_password(pw)
            login.failed_attempts = 0
            db.commit()
            print(f"New password for {login.user_name}" + (f" (shown once): {pw}" if len(args) < 2 else " set."))
            return 0
        if cmd == "unlock":
            login.failed_attempts = 0
            db.commit()
            print(f"{login.user_name} unlocked")
            return 0
        if cmd == "reset":
            reset_sandbox(db, login.home_sandbox)
            print(f"Practice data of {login.user_name} reset")
            return 0
        if cmd == "reset-progress":
            from .models import (
                AnswerLog, AskLog, ComplianceFlag, LessonProgress, RoleplaySession, Signoff, TaskAttempt, TeachBack,
                TourProgress,
            )

            for model in (AnswerLog, AskLog, ComplianceFlag, LessonProgress, RoleplaySession, Signoff, TaskAttempt,
                          TeachBack, TourProgress):
                column = model.trainee_user_name if model is Signoff else model.user_name
                db.query(model).filter(column == login.user_name).delete()
            db.commit()
            print(f"AI Trainer progress of {login.user_name} cleared")
            return 0
    print(__doc__)
    return 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
