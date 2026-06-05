"""Cover letter management endpoints."""

from __future__ import annotations

import logging
from typing import Any

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import Response

from app.config import settings
from app.config_cache import get_content_language, load_config as _load_config
from app.database import db
from app.pdf import PDFRenderError, render_resume_pdf
from app.prompts.cover_letter import (
    COVER_LETTER_PROMPT_OPTIONS,
    DEFAULT_COVER_LETTER_PROMPT_ID,
)
from app.schemas.cover_letter import (
    CoverLetterData,
    CoverLetterFetchResponse,
    CoverLetterListResponse,
    CoverLetterSummary,
    CreateCoverLetterRequest,
    GenerateCoverLetterConfirmRequest,
    GenerateCoverLetterConfirmResponse,
    GenerateCoverLetterPreviewRequest,
    GenerateCoverLetterPreviewResponse,
    RegenerateSectionRequest,
    RegenerateSectionResponse,
    UpdateCoverLetterRequest,
    default_cover_letter_sections,
    record_from_db,
)
from app.services.cover_letter_generator import (
    calculate_section_diffs,
    generate_cover_letter_data,
    generate_cover_letter_title,
    hash_cover_letter_data,
)
from app.services.section_regenerator import regenerate_section

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/cover-letters", tags=["Cover Letters"])


def _resolve_prompt_id(prompt_id: str | None) -> str:
    option_ids = {option["id"] for option in COVER_LETTER_PROMPT_OPTIONS}
    selected = prompt_id or _load_config().get(
        "default_cover_letter_prompt_id",
        DEFAULT_COVER_LETTER_PROMPT_ID,
    )
    return selected if selected in option_ids else DEFAULT_COVER_LETTER_PROMPT_ID


def _build_initial_data(resume_context: str) -> CoverLetterData:
    return CoverLetterData(
        resume_context=resume_context.strip(),
        sections=default_cover_letter_sections(),
    )


@router.post("", response_model=CoverLetterFetchResponse)
async def create_cover_letter(request: CreateCoverLetterRequest) -> CoverLetterFetchResponse:
    """Create a draft cover letter with pasted resume context and job description."""
    job = db.create_job(content=request.job_description.strip())
    data = _build_initial_data(request.resume_context)
    title = request.title

    doc = db.create_cover_letter(
        job_id=job["job_id"],
        data=data.model_dump(),
        title=title,
    )
    db.update_job(job["job_id"], {"cover_letter_id": doc["cover_letter_id"]})

    return CoverLetterFetchResponse(data=record_from_db(doc))


@router.get("", response_model=CoverLetterListResponse)
async def list_cover_letters() -> CoverLetterListResponse:
    """List all cover letters."""
    items = [
        CoverLetterSummary(
            cover_letter_id=doc["cover_letter_id"],
            job_id=doc["job_id"],
            title=doc.get("title"),
            created_at=doc["created_at"],
            updated_at=doc["updated_at"],
        )
        for doc in db.list_cover_letters()
    ]
    items.sort(key=lambda x: x.updated_at, reverse=True)
    return CoverLetterListResponse(data=items)


@router.get("/{cover_letter_id}", response_model=CoverLetterFetchResponse)
async def get_cover_letter(cover_letter_id: str) -> CoverLetterFetchResponse:
    """Get cover letter by ID."""
    doc = db.get_cover_letter(cover_letter_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Cover letter not found")
    return CoverLetterFetchResponse(data=record_from_db(doc))


@router.patch("/{cover_letter_id}", response_model=CoverLetterFetchResponse)
async def update_cover_letter(
    cover_letter_id: str, request: UpdateCoverLetterRequest
) -> CoverLetterFetchResponse:
    """Update cover letter sections, personal info, or formatting."""
    doc = db.get_cover_letter(cover_letter_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Cover letter not found")

    updates: dict[str, Any] = {}
    if request.data is not None:
        updates["data"] = request.data.model_dump()
    if request.title is not None:
        updates["title"] = request.title

    if not updates:
        return CoverLetterFetchResponse(data=record_from_db(doc))

    try:
        updated = db.update_cover_letter(cover_letter_id, updates)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e

    return CoverLetterFetchResponse(data=record_from_db(updated))


@router.delete("/{cover_letter_id}")
async def delete_cover_letter(cover_letter_id: str) -> dict[str, str]:
    """Delete a cover letter."""
    if not db.delete_cover_letter(cover_letter_id):
        raise HTTPException(status_code=404, detail="Cover letter not found")
    return {"message": "Cover letter deleted"}


@router.post("/generate/preview", response_model=GenerateCoverLetterPreviewResponse)
async def generate_preview(
    request: GenerateCoverLetterPreviewRequest,
) -> GenerateCoverLetterPreviewResponse:
    """Generate cover letter preview with section diffs."""
    doc = db.get_cover_letter(request.cover_letter_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Cover letter not found")

    job = db.get_job(request.job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job description not found")

    prompt_id = _resolve_prompt_id(request.prompt_id)
    language = get_content_language()
    warnings: list[str] = []

    before_data = CoverLetterData.model_validate(doc.get("data") or {})
    try:
        after_data = await generate_cover_letter_data(
            current_data=before_data,
            job_description=job["content"],
            language=language,
            prompt_id=prompt_id,
        )
        title = await generate_cover_letter_title(job["content"], language=language)
    except Exception as e:
        logger.error("Cover letter generation failed: %s", e)
        raise HTTPException(
            status_code=500,
            detail="Cover letter generation failed. Please try again.",
        ) from e

    diff_summary, section_diffs = calculate_section_diffs(before_data, after_data)
    preview_hash = hash_cover_letter_data(after_data.model_dump())

    preview_hashes = job.get("preview_hashes")
    if not isinstance(preview_hashes, dict):
        preview_hashes = {}
    preview_hashes[prompt_id] = preview_hash
    try:
        db.update_job(
            request.job_id,
            {
                "preview_hash": preview_hash,
                "preview_prompt_id": prompt_id,
                "preview_hashes": preview_hashes,
            },
        )
    except Exception as e:
        logger.warning("Failed to persist preview hash: %s", e)
        warnings.append("Could not save preview state")

    return GenerateCoverLetterPreviewResponse(
        cover_letter_id=request.cover_letter_id,
        job_id=request.job_id,
        data=after_data,
        title=title,
        diff_summary=diff_summary,
        section_diffs=section_diffs,
        preview_hash=preview_hash,
        warnings=warnings,
    )


@router.post("/generate/confirm", response_model=GenerateCoverLetterConfirmResponse)
async def generate_confirm(
    request: GenerateCoverLetterConfirmRequest,
) -> GenerateCoverLetterConfirmResponse:
    """Confirm and persist AI-generated cover letter."""
    doc = db.get_cover_letter(request.cover_letter_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Cover letter not found")

    job = db.get_job(request.job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job description not found")

    request_hash = hash_cover_letter_data(request.data.model_dump())
    allowed_hashes: set[str] = set()

    preview_hashes = job.get("preview_hashes")
    if isinstance(preview_hashes, dict):
        allowed_hashes.update(
            value for value in preview_hashes.values() if isinstance(value, str)
        )
    preview_hash = job.get("preview_hash")
    if isinstance(preview_hash, str):
        allowed_hashes.add(preview_hash)

    if request.preview_hash not in allowed_hashes and request_hash != request.preview_hash:
        raise HTTPException(
            status_code=409,
            detail="Preview hash mismatch. Please regenerate the preview.",
        )

    if request_hash != request.preview_hash:
        raise HTTPException(
            status_code=409,
            detail="Submitted data does not match preview. Please regenerate.",
        )

    language = get_content_language()
    title = request.data.recipient.company or None
    try:
        generated_title = await generate_cover_letter_title(job["content"], language=language)
        title = generated_title
    except Exception as e:
        logger.warning("Title generation failed: %s", e)

    try:
        updated = db.update_cover_letter(
            request.cover_letter_id,
            {
                "data": request.data.model_dump(),
                "title": title,
                "preview_hash": request.preview_hash,
            },
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e

    record = record_from_db(updated)
    return GenerateCoverLetterConfirmResponse(
        cover_letter_id=record.cover_letter_id,
        job_id=record.job_id,
        data=record.data,
        title=record.title,
    )


@router.post(
    "/{cover_letter_id}/regenerate-section",
    response_model=RegenerateSectionResponse,
)
async def regenerate_section_endpoint(
    cover_letter_id: str,
    request: RegenerateSectionRequest,
) -> RegenerateSectionResponse:
    """Regenerate a single section with user instructions."""
    doc = db.get_cover_letter(cover_letter_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Cover letter not found")

    job = db.get_job(doc["job_id"])
    if not job:
        raise HTTPException(status_code=404, detail="Job description not found")

    data = CoverLetterData.model_validate(doc.get("data") or {})
    section = next((s for s in data.sections if s.id == request.section_id), None)
    if not section:
        raise HTTPException(status_code=404, detail="Section not found")

    language = get_content_language()
    try:
        new_content = await regenerate_section(
            data=data,
            section=section,
            job_description=job["content"],
            instruction=request.instruction,
            language=language,
        )
    except Exception as e:
        logger.error("Section regeneration failed: %s", e)
        raise HTTPException(
            status_code=500,
            detail="Section regeneration failed. Please try again.",
        ) from e

    for s in data.sections:
        if s.id == request.section_id:
            s.content = new_content
            break

    db.update_cover_letter(cover_letter_id, {"data": data.model_dump()})

    return RegenerateSectionResponse(section_id=request.section_id, content=new_content)


@router.get("/{cover_letter_id}/pdf")
async def download_cover_letter_pdf(
    cover_letter_id: str,
    pageSize: str = Query("A4", pattern="^(A4|LETTER)$"),
    lang: str | None = None,
) -> Response:
    """Generate and download cover letter PDF."""
    doc = db.get_cover_letter(cover_letter_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Cover letter not found")

    data = CoverLetterData.model_validate(doc.get("data") or {})
    if not any(s.content.strip() for s in data.sections):
        raise HTTPException(status_code=400, detail="Cover letter has no content")

    template = data.formatting.template
    url = (
        f"{settings.frontend_base_url}/print/cover-letters/{cover_letter_id}"
        f"?pageSize={pageSize}&template={template}"
    )
    if lang:
        url = f"{url}&lang={lang}"

    try:
        pdf_bytes = await render_resume_pdf(
            url, pageSize, selector=".cover-letter-print"
        )
    except PDFRenderError as e:
        raise HTTPException(status_code=503, detail=str(e)) from e

    filename = f"cover_letter_{cover_letter_id}.pdf"
    if doc.get("title"):
        safe = "".join(c if c.isalnum() or c in " -_" else "_" for c in doc["title"][:60])
        filename = f"{safe.strip() or cover_letter_id}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
