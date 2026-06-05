"""Cover letter AI generation with multi-strategy prompts and diff calculation."""

from __future__ import annotations

import hashlib
import json
import re
import unicodedata
from typing import Any

from app.llm import complete, complete_json
from app.prompts import get_language_name
from app.prompts.cover_letter import (
    COVER_LETTER_BASE_RULES,
    COVER_LETTER_PROMPTS,
    DEFAULT_COVER_LETTER_PROMPT_ID,
    GENERATE_TITLE_PROMPT,
)
from app.schemas.cover_letter import (
    CoverLetterData,
    CoverLetterDiffSummary,
    CoverLetterSection,
    CoverLetterSectionDiff,
    default_cover_letter_sections,
)


def _normalize_payload(value: Any) -> Any:
    if isinstance(value, dict):
        return {k: _normalize_payload(v) for k, v in sorted(value.items())}
    if isinstance(value, list):
        return [_normalize_payload(item) for item in value]
    if isinstance(value, str):
        return unicodedata.normalize("NFC", value).strip()
    return value


def hash_cover_letter_data(data: dict[str, Any]) -> str:
    """Hash canonicalized cover letter data for preview/confirm validation."""
    normalized = _normalize_payload(data)
    serialized = json.dumps(
        normalized,
        sort_keys=True,
        separators=(",", ":"),
        ensure_ascii=False,
        default=str,
    )
    return hashlib.sha256(serialized.encode("utf-8")).hexdigest()


def _word_count(text: str) -> int:
    return len(re.findall(r"\b\w+\b", text))


def calculate_section_diffs(
    before: CoverLetterData,
    after: CoverLetterData,
) -> tuple[CoverLetterDiffSummary, list[CoverLetterSectionDiff]]:
    """Compare two cover letter states at section level."""
    before_map = {s.type: s for s in before.sections}
    after_map = {s.type: s for s in after.sections}

    diffs: list[CoverLetterSectionDiff] = []
    words_added = 0
    words_removed = 0

    all_types = list(dict.fromkeys([s.type for s in before.sections + after.sections]))
    for section_type in all_types:
        before_section = before_map.get(section_type)
        after_section = after_map.get(section_type)
        before_text = (before_section.content if before_section else "").strip()
        after_text = (after_section.content if after_section else "").strip()

        if before_text != after_text:
            before_words = _word_count(before_text)
            after_words = _word_count(after_text)
            words_added += max(0, after_words - before_words)
            words_removed += max(0, before_words - after_words)
            diffs.append(
                CoverLetterSectionDiff(
                    section_id=(after_section or before_section).id if (after_section or before_section) else section_type,
                    section_type=section_type,
                    before=before_text,
                    after=after_text,
                )
            )

    summary = CoverLetterDiffSummary(
        sections_changed=len(diffs),
        words_added=words_added,
        words_removed=words_removed,
    )
    return summary, diffs


def _merge_generated_data(
    current: CoverLetterData,
    generated: dict[str, Any],
) -> CoverLetterData:
    """Merge LLM output into existing data, preserving formatting and resume context."""
    personal_info = generated.get("personal_info") or {}
    recipient = generated.get("recipient") or {}
    sections_raw = generated.get("sections") or []

    sections: list[CoverLetterSection] = []
    for idx, section in enumerate(sections_raw):
        if not isinstance(section, dict):
            continue
        sections.append(
            CoverLetterSection(
                id=str(section.get("id") or f"section-{idx}"),
                type=section.get("type", "body"),
                title=section.get("title"),
                content=str(section.get("content") or "").strip(),
                order=int(section.get("order", idx)),
            )
        )

    if not sections:
        sections = default_cover_letter_sections()

    merged_personal = current.personal_info.model_dump()
    for key, value in personal_info.items():
        if value:
            merged_personal[key] = value

    merged_recipient = current.recipient.model_dump()
    for key, value in recipient.items():
        if value:
            merged_recipient[key] = value

    from app.schemas.cover_letter import CoverLetterPersonalInfo, CoverLetterRecipient

    return CoverLetterData(
        personal_info=CoverLetterPersonalInfo.model_validate(merged_personal),
        recipient=CoverLetterRecipient.model_validate(merged_recipient),
        sections=sections,
        resume_context=current.resume_context,
        formatting=current.formatting,
    )


async def generate_cover_letter_data(
    current_data: CoverLetterData,
    job_description: str,
    language: str = "en",
    prompt_id: str | None = None,
) -> CoverLetterData:
    """Generate structured cover letter via LLM."""
    selected_id = prompt_id or DEFAULT_COVER_LETTER_PROMPT_ID
    prompt_template = COVER_LETTER_PROMPTS.get(
        selected_id, COVER_LETTER_PROMPTS[DEFAULT_COVER_LETTER_PROMPT_ID]
    )
    output_language = get_language_name(language)
    base_rules = COVER_LETTER_BASE_RULES.format(output_language=output_language)

    prompt = prompt_template.format(
        base_rules=base_rules,
        job_description=job_description,
        resume_context=current_data.resume_context,
        output_language=output_language,
    )

    result = await complete_json(
        prompt=prompt,
        system_prompt=(
            "You are a professional career coach. Generate structured cover letter JSON "
            "that is truthful to the candidate's resume context."
        ),
        max_tokens=2048,
    )

    return _merge_generated_data(current_data, result)


async def generate_cover_letter_title(
    job_description: str,
    language: str = "en",
) -> str:
    """Generate a short title from job description."""
    output_language = get_language_name(language)
    prompt = GENERATE_TITLE_PROMPT.format(
        job_description=job_description,
        output_language=output_language,
    )
    result = await complete(
        prompt=prompt,
        system_prompt="You extract job titles and company names from job descriptions.",
        max_tokens=60,
        temperature=0.3,
    )
    title = result.strip().strip("\"'")
    return title[:80]
