"""Per-section cover letter regeneration service."""

from app.llm import complete
from app.prompts import get_language_name
from app.prompts.cover_letter import REGENERATE_SECTION_PROMPT
from app.schemas.cover_letter import CoverLetterData, CoverLetterSection


async def regenerate_section(
    data: CoverLetterData,
    section: CoverLetterSection,
    job_description: str,
    instruction: str,
    language: str = "en",
) -> str:
    """Regenerate a single cover letter section from user instructions."""
    output_language = get_language_name(language)

    prompt = REGENERATE_SECTION_PROMPT.format(
        output_language=output_language,
        job_description=job_description,
        resume_context=data.resume_context,
        section_type=section.type,
        current_content=section.content,
        instruction=instruction.strip(),
    )

    result = await complete(
        prompt=prompt,
        system_prompt=(
            "You rewrite cover letter sections professionally. "
            "Return only the section text, no labels or formatting."
        ),
        max_tokens=1024,
    )
    return result.strip()
