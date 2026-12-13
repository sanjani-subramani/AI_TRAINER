"""Page resource bundles and configurations (the real PageService; Firestore replaced by a table)."""
from __future__ import annotations

import copy

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import PageDocument

RESOURCE_BUNDLE = "RESOURCE_BUNDLE"
CONFIGURATION = "CONFIGURATION"


def _find(db: Session, kind: str, page: str, service_type: str, language: str = "") -> PageDocument | None:
    return db.scalar(select(PageDocument).where(
        PageDocument.kind == kind,
        PageDocument.page_name == (page or "").upper(),
        PageDocument.service_type == (service_type or ""),
        PageDocument.language == (language or "").upper(),
    ))


def get_resource_bundle(db: Session, page: str, language: str, service_type: str) -> dict | None:
    doc = _find(db, RESOURCE_BUNDLE, page, service_type, language)
    return copy.deepcopy(doc.body) if doc else None


def save_resource_bundle(db: Session, dto: dict) -> dict:
    page = dto.get("pageName") or ""
    language = dto.get("language") or "EN"
    service_type = dto.get("serviceType") or ""
    doc = _find(db, RESOURCE_BUNDLE, page, service_type, language)
    if doc is None:
        doc = PageDocument(kind=RESOURCE_BUNDLE, page_name=page.upper(), service_type=service_type,
                           language=language.upper(), body=dto)
        db.add(doc)
    else:
        merged = copy.deepcopy(doc.body)
        merged.update({k: v for k, v in dto.items() if v is not None})
        doc.body = merged
    db.commit()
    return copy.deepcopy(doc.body)


def get_configuration(db: Session, page: str, service_type: str) -> dict | None:
    doc = _find(db, CONFIGURATION, page, service_type)
    return copy.deepcopy(doc.body) if doc else None


def save_configuration(db: Session, dto: dict) -> dict:
    page = dto.get("pageName") or ""
    service_type = dto.get("serviceType") or ""
    doc = _find(db, CONFIGURATION, page, service_type)
    if doc is None:
        doc = PageDocument(kind=CONFIGURATION, page_name=page.upper(), service_type=service_type, language="", body=dto)
        db.add(doc)
    else:
        doc.body = dto
    db.commit()
    return copy.deepcopy(doc.body)


def bundle_text(bundle: dict | None, key: str, field: str, fallback: str) -> str:
    """AuthController.bundleText."""
    if not bundle or not bundle.get("resourceBundle"):
        return fallback
    resource = bundle["resourceBundle"].get(key)
    if resource is None:
        return fallback
    return resource.get(field)
