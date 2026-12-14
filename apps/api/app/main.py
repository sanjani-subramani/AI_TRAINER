"""KCPL CRM training clone: FastAPI app with the same /api/v1 contract as the real Java backend."""
from __future__ import annotations

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from .config import settings
from .core.errors import (
    AuthorizationError,
    BadRequest,
    BusinessException,
    DuplicateMember,
    ErrorCodes,
    NotFound,
    RawResponse,
    business_status,
    error_response,
)
from .db import Base, engine
from .routers import (
    auth,
    call_to_lesson,
    campaigns,
    coach,
    company,
    employees,
    execution,
    files,
    members,
    platform,
    practice_calls,
    trainer,
    trainer_dev,
)
from .services.validation import ValidationFailed

log = logging.getLogger("kcpl.api")

app = FastAPI(title="KCPL CRM Training Clone API", version="2.0.0",
              description="Same API as the real CRM backend, with practice data only. TRAINING MODE.")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_allowed_origins.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _create_tables() -> None:
    Base.metadata.create_all(bind=engine)
    if settings.lead_aging_job:
        from .db import SessionLocal
        from .services.lead_aging import start_daily_job

        start_daily_job(SessionLocal)


# ----------------------------------------------------------------------------- error mapping
@app.exception_handler(BusinessException)
async def _business(_: Request, exc: BusinessException):
    return error_response(exc.code, exc.message, business_status(exc.code))


@app.exception_handler(BadRequest)
async def _bad_request(_: Request, exc: BadRequest):
    return error_response(ErrorCodes.VALIDATION_ERROR, exc.message, 400)


@app.exception_handler(ValidationFailed)
async def _validation(_: Request, exc: ValidationFailed):
    return error_response(ErrorCodes.VALIDATION_ERROR, ", ".join(exc.messages), 400)


@app.exception_handler(NotFound)
async def _not_found(_: Request, exc: NotFound):
    return error_response(ErrorCodes.RESOURCE_NOT_FOUND, exc.message, 404)


@app.exception_handler(DuplicateMember)
async def _duplicate_member(_: Request, exc: DuplicateMember):
    return error_response("DUPLICATE_MEMBER", exc.message, 409)


@app.exception_handler(AuthorizationError)
async def _authz(_: Request, exc: AuthorizationError):
    if "not logged in" in (exc.message or "").lower():
        return error_response("UNAUTHORIZED", exc.message, 401)
    return error_response(ErrorCodes.PERMISSION_DENIED, exc.message, 403)


@app.exception_handler(RawResponse)
async def _raw(_: Request, exc: RawResponse):
    return JSONResponse(status_code=exc.status, content=exc.body)


@app.exception_handler(RequestValidationError)
async def _request_validation(_: Request, exc: RequestValidationError):
    parts = []
    for err in exc.errors():
        loc = [str(x) for x in err.get("loc", []) if x not in ("body", "query", "path")]
        parts.append(f"{'.'.join(loc)}: {err.get('msg')}" if loc else str(err.get("msg")))
    message = ", ".join(parts) or "Invalid request"
    if any(e.get("type") == "json_invalid" for e in exc.errors()):
        message = "Invalid request body: " + message
    return error_response(ErrorCodes.VALIDATION_ERROR, message, 400)


@app.exception_handler(ValueError)
async def _value_error(_: Request, exc: ValueError):
    # JSON bodies that do not parse end here (HttpMessageConversionException in the real backend).
    return error_response(ErrorCodes.VALIDATION_ERROR, f"Invalid request body: {exc}", 400)


@app.exception_handler(StarletteHTTPException)
async def _http(_: Request, exc: StarletteHTTPException):
    if exc.status_code == 404:
        return JSONResponse(status_code=404, content={"message": "No static resource found.", "status": "404 NOT_FOUND",
                                                      "success": False,
                                                      "error": {"code": ErrorCodes.RESOURCE_NOT_FOUND,
                                                                "message": "No static resource found."}})
    if exc.status_code == 405:
        return error_response(ErrorCodes.VALIDATION_ERROR, "Request method is not supported", 405)
    return JSONResponse(status_code=exc.status_code, content={"message": exc.detail})


@app.exception_handler(Exception)
async def _unexpected(_: Request, exc: Exception):
    log.exception("Unexpected error")
    return error_response(ErrorCodes.INTERNAL_SERVER_ERROR, "An unexpected error occurred", 500)


# ----------------------------------------------------------------------------- routers
app.include_router(auth.router)
app.include_router(platform.permissions_router)
app.include_router(platform.page_router)
app.include_router(platform.pincode_router)
app.include_router(platform.departments_router)
app.include_router(platform.actuator_router)
app.include_router(company.company_router)
app.include_router(company.branch_router)
app.include_router(employees.router)
app.include_router(members.router)
app.include_router(files.router)
app.include_router(files.public_router)
app.include_router(files.ai_router)
app.include_router(campaigns.router)
app.include_router(execution.router)
app.include_router(execution.webhook_router)
app.include_router(trainer_dev.router)
app.include_router(trainer.router)
app.include_router(coach.router)
app.include_router(practice_calls.router)
app.include_router(call_to_lesson.router)
