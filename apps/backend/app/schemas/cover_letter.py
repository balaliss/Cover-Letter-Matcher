"""Pydantic models for cover letter data and API contracts."""

from typing import Any, Literal
from uuid import uuid4

from pydantic import BaseModel, Field


CoverLetterSectionType = Literal["salutation", "opening", "body", "closing", "custom"]
CoverLetterTemplateType = Literal["classic", "modern", "minimal"]


class CoverLetterSection(BaseModel):
    """A single section of a cover letter."""

    id: str = Field(default_factory=lambda: str(uuid4()))
    type: CoverLetterSectionType = "body"
    title: str | None = None
    content: str = ""
    order: int = 0


class CoverLetterPersonalInfo(BaseModel):
    """Sender contact information."""

    name: str = ""
    email: str = ""
    phone: str = ""
    location: str = ""
    linkedin: str = ""


class CoverLetterRecipient(BaseModel):
    """Recipient / company details."""

    company: str = ""
    hiring_manager: str = ""
    address: str = ""


class CoverLetterMarginSettings(BaseModel):
    top: float = 25
    bottom: float = 25
    left: float = 25
    right: float = 25


class CoverLetterFormatting(BaseModel):
    """Template and typography settings for cover letter output."""

    template: CoverLetterTemplateType = "classic"
    page_size: Literal["A4", "LETTER"] = "A4"
    margins: CoverLetterMarginSettings = Field(default_factory=CoverLetterMarginSettings)
    header_font: Literal["serif", "sans-serif", "mono"] = "serif"
    body_font: Literal["serif", "sans-serif", "mono"] = "serif"
    font_size: Literal[1, 2, 3, 4, 5] = 3
    line_height: Literal[1, 2, 3, 4, 5] = 3
    compact_mode: bool = False


class CoverLetterData(BaseModel):
    """Structured cover letter content."""

    personal_info: CoverLetterPersonalInfo = Field(default_factory=CoverLetterPersonalInfo)
    recipient: CoverLetterRecipient = Field(default_factory=CoverLetterRecipient)
    sections: list[CoverLetterSection] = Field(default_factory=list)
    resume_context: str = ""
    formatting: CoverLetterFormatting = Field(default_factory=CoverLetterFormatting)


def default_cover_letter_sections() -> list[CoverLetterSection]:
    """Empty scaffold for a new cover letter."""
    return [
        CoverLetterSection(type="salutation", order=0, content=""),
        CoverLetterSection(type="opening", order=1, content=""),
        CoverLetterSection(type="body", order=2, content=""),
        CoverLetterSection(type="closing", order=3, content=""),
    ]


class CoverLetterSummary(BaseModel):
    """List item for dashboard."""

    cover_letter_id: str
    job_id: str
    title: str | None = None
    created_at: str
    updated_at: str


class CoverLetterRecord(BaseModel):
    """Full cover letter record."""

    cover_letter_id: str
    job_id: str
    title: str | None = None
    data: CoverLetterData
    preview_hash: str | None = None
    created_at: str
    updated_at: str


class CreateCoverLetterRequest(BaseModel):
    """Create a draft cover letter with pasted inputs."""

    resume_context: str = Field(min_length=1)
    job_description: str = Field(min_length=50)
    title: str | None = None


class UpdateCoverLetterRequest(BaseModel):
    """Update cover letter data."""

    data: CoverLetterData | None = None
    title: str | None = None


class GenerateCoverLetterPreviewRequest(BaseModel):
    """Request AI preview generation."""

    cover_letter_id: str
    job_id: str
    prompt_id: str | None = None


class GenerateCoverLetterConfirmRequest(BaseModel):
    """Confirm and persist AI-generated cover letter."""

    cover_letter_id: str
    job_id: str
    preview_hash: str
    data: CoverLetterData
    prompt_id: str | None = None


class CoverLetterSectionDiff(BaseModel):
    """Before/after diff for a single section."""

    section_id: str
    section_type: str
    before: str
    after: str


class CoverLetterDiffSummary(BaseModel):
    """Summary stats for cover letter diff preview."""

    sections_changed: int = 0
    words_added: int = 0
    words_removed: int = 0


class GenerateCoverLetterPreviewResponse(BaseModel):
    """Preview response with diffs and hash."""

    cover_letter_id: str
    job_id: str
    data: CoverLetterData
    title: str | None = None
    diff_summary: CoverLetterDiffSummary
    section_diffs: list[CoverLetterSectionDiff]
    preview_hash: str
    warnings: list[str] = Field(default_factory=list)


class GenerateCoverLetterConfirmResponse(BaseModel):
    """Confirm response after persisting generated content."""

    cover_letter_id: str
    job_id: str
    data: CoverLetterData
    title: str | None = None


class RegenerateSectionRequest(BaseModel):
    """Regenerate a single section with user instructions."""

    section_id: str
    instruction: str = Field(min_length=1, max_length=2000)


class RegenerateSectionResponse(BaseModel):
    """Updated section content after regeneration."""

    section_id: str
    content: str


class CoverLetterListResponse(BaseModel):
    """List of cover letters."""

    data: list[CoverLetterSummary]


class CoverLetterFetchResponse(BaseModel):
    """Single cover letter fetch response."""

    data: CoverLetterRecord


def record_from_db(doc: dict[str, Any]) -> CoverLetterRecord:
    """Build CoverLetterRecord from a TinyDB document."""
    data_raw = doc.get("data") or {}
    return CoverLetterRecord(
        cover_letter_id=doc["cover_letter_id"],
        job_id=doc["job_id"],
        title=doc.get("title"),
        data=CoverLetterData.model_validate(data_raw),
        preview_hash=doc.get("preview_hash"),
        created_at=doc["created_at"],
        updated_at=doc["updated_at"],
    )
