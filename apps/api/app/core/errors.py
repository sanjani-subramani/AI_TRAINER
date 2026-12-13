"""Error types and the ApiResponse envelope, copied from the real crm-common / GlobalExceptionHandler.

Success: {"success": true, "data": ...}
Error:   {"message": "...", "status": "404 NOT_FOUND", "success": false, "error": {"code", "message"}}
"""
from __future__ import annotations

from http import HTTPStatus
from typing import Any

from fastapi.responses import JSONResponse

from .serialize import to_json


class ErrorCodes:
    CAMPAIGN_NOT_FOUND = "CAMPAIGN_NOT_FOUND"
    COMPANY_CONFIG_NOT_FOUND = "COMPANY_CONFIG_NOT_FOUND"
    CAMPAIGN_ALREADY_EXISTS = "CAMPAIGN_ALREADY_EXISTS"
    LEAD_NOT_FOUND = "LEAD_NOT_FOUND"
    LEAD_NOT_IN_CAMPAIGN = "LEAD_NOT_IN_CAMPAIGN"
    LEAD_ALREADY_ASSIGNED = "LEAD_ALREADY_ASSIGNED"
    LEAD_PHONE_ALREADY_EXISTS = "LEAD_PHONE_ALREADY_EXISTS"
    LEAD_NOT_ASSIGNED = "LEAD_NOT_ASSIGNED"
    INVALID_ASSIGNMENT = "INVALID_ASSIGNMENT"
    VALIDATION_ERROR = "VALIDATION_ERROR"
    DATABASE_ERROR = "DATABASE_ERROR"
    DATABASE_DUPLICATE_KEY = "DATABASE_DUPLICATE_KEY"
    BRANCH_ALREADY_EXISTS = "BRANCH_ALREADY_EXISTS"
    RESOURCE_NOT_FOUND = "RESOURCE_NOT_FOUND"
    INTERNAL_SERVER_ERROR = "INTERNAL_SERVER_ERROR"
    FILE_TYPE_NOT_ALLOWED = "FILE_TYPE_NOT_ALLOWED"
    FILE_TOO_LARGE = "FILE_TOO_LARGE"
    FILE_NOT_FOUND = "FILE_NOT_FOUND"
    FILE_STORAGE_ERROR = "FILE_STORAGE_ERROR"
    DOCUMENT_TYPE_NOT_SUPPORTED = "DOCUMENT_TYPE_NOT_SUPPORTED"
    METADATA_EXTRACTION_FAILED = "METADATA_EXTRACTION_FAILED"
    PERMISSION_DENIED = "PERMISSION_DENIED"
    # TRAINING CLONE only (AI Trainer)
    AI_SERVICE_UNAVAILABLE = "AI_SERVICE_UNAVAILABLE"


def http_status_text(code: int) -> str:
    """Spring's HttpStatus.toString(), e.g. '404 NOT_FOUND'."""
    try:
        phrase = HTTPStatus(code).phrase
    except ValueError:
        return str(code)
    # Spring names differ from Python's phrases in a few places.
    special = {413: "PAYLOAD_TOO_LARGE", 422: "UNPROCESSABLE_ENTITY", 423: "LOCKED"}
    name = special.get(code, phrase.upper().replace(" ", "_").replace("-", "_").replace("'", ""))
    return f"{code} {name}"


class BusinessException(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code
        self.message = message


class BadRequest(Exception):
    """Java IllegalArgumentException -> 400 VALIDATION_ERROR."""

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class NotFound(Exception):
    """Java NoSuchElementException -> 404 RESOURCE_NOT_FOUND."""

    def __init__(self, message: str = "Requested element not found"):
        super().__init__(message)
        self.message = message


class DuplicateMember(Exception):
    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class AuthorizationError(Exception):
    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class RawResponse(Exception):
    """Return a raw (non-envelope) error body, as the real auth/member endpoints do."""

    def __init__(self, status: int, body: Any):
        super().__init__(str(body))
        self.status = status
        self.body = body


def business_status(code: str) -> int:
    """GlobalExceptionHandler.mapBusinessErrorToStatus."""
    if code in (ErrorCodes.CAMPAIGN_NOT_FOUND, ErrorCodes.LEAD_NOT_FOUND, ErrorCodes.LEAD_NOT_IN_CAMPAIGN,
                ErrorCodes.RESOURCE_NOT_FOUND):
        return 404
    if code in (ErrorCodes.LEAD_ALREADY_ASSIGNED, ErrorCodes.INVALID_ASSIGNMENT,
                ErrorCodes.LEAD_PHONE_ALREADY_EXISTS, ErrorCodes.BRANCH_ALREADY_EXISTS):
        return 409
    if code == ErrorCodes.LEAD_NOT_ASSIGNED:
        return 400
    if code == ErrorCodes.FILE_TYPE_NOT_ALLOWED:
        return 415
    if code == ErrorCodes.FILE_TOO_LARGE:
        return 413
    if code in (ErrorCodes.FILE_STORAGE_ERROR, ErrorCodes.AI_SERVICE_UNAVAILABLE):
        return 503
    if code == ErrorCodes.DOCUMENT_TYPE_NOT_SUPPORTED:
        return 400
    if code == ErrorCodes.METADATA_EXTRACTION_FAILED:
        return 502
    return 400


def error_body(code: str, message: str, status: int) -> dict:
    return {
        "message": message,
        "status": http_status_text(status),
        "success": False,
        "error": {"code": code, "message": message},
    }


def error_response(code: str, message: str, status: int) -> JSONResponse:
    return JSONResponse(status_code=status, content=error_body(code, message, status))


def ok(data: Any = None) -> dict:
    """ApiResponse.ok(data). Null fields are left out, like @JsonInclude(NON_NULL)."""
    body: dict = {"success": True}
    if data is not None:
        body["data"] = to_json(data)
    return body
