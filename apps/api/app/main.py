"""KCPL training clone - backend API.  Run: uvicorn app.main:app --port 8000 (from apps/api)."""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .bootstrap import init_db
from .config import settings
from .routers import accounts, auction, auth, crm, legal_hr, meta, operations, phase7, records, roleplay, sandbox, trainer

ROUTERS = [auth, sandbox, meta, crm, trainer, roleplay, operations, auction, accounts, records, legal_hr, phase7]


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(title="KCPL Training Clone API", version="1.0.0", lifespan=lifespan,
              description="TRAINING MODE - practice data, not the real CRM. Never connects to the real CRM.")
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins.split(","), allow_credentials=True,
                   allow_methods=["*"], allow_headers=["*"])
for r in ROUTERS:
    app.include_router(r.router)


@app.get("/api/health")
def health():
    return {"ok": True, "mode": "training", "db": settings.database_url.split(":")[0]}
