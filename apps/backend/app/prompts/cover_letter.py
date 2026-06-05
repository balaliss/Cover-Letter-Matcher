"""Cover letter LLM prompt templates."""

COVER_LETTER_BASE_RULES = """Requirements:
- Write in {output_language}
- Extract company name from job description — do not use placeholders like [Company]
- Do NOT invent qualifications not supported by the resume context
- Tone: Confident peer, not eager applicant
- Do NOT use em dash ("—") anywhere in the writing
- Output valid JSON only — no markdown fences"""

COVER_LETTER_PROMPT_NUDGE = """Generate a cover letter with light tailoring for this job application.

{base_rules}

Job Description:
{job_description}

Resume Context (pasted by candidate):
{resume_context}

Strategy: NUDGE — preserve the candidate's voice and phrasing where possible. Make minimal targeted edits to align with the job. Keep total length 120-180 words.

Return JSON with this exact structure:
{{
  "personal_info": {{"name": "", "email": "", "phone": "", "location": "", "linkedin": ""}},
  "recipient": {{"company": "", "hiring_manager": "", "address": ""}},
  "sections": [
    {{"id": "salutation", "type": "salutation", "title": null, "content": "Dear Hiring Manager,", "order": 0}},
    {{"id": "opening", "type": "opening", "title": null, "content": "...", "order": 1}},
    {{"id": "body", "type": "body", "title": null, "content": "...", "order": 2}},
    {{"id": "closing", "type": "closing", "title": null, "content": "...", "order": 3}}
  ]
}}

Extract personal_info from resume context when available. Use 3-4 short paragraphs across opening, body, closing."""

COVER_LETTER_PROMPT_KEYWORDS = """Generate a cover letter optimized for job description keyword alignment.

{base_rules}

Job Description:
{job_description}

Resume Context (pasted by candidate):
{resume_context}

Strategy: KEYWORDS — emphasize qualifications that directly match stated JD requirements. Mirror important terminology from the job description naturally. 130-200 words total.

Return JSON with this exact structure:
{{
  "personal_info": {{"name": "", "email": "", "phone": "", "location": "", "linkedin": ""}},
  "recipient": {{"company": "", "hiring_manager": "", "address": ""}},
  "sections": [
    {{"id": "salutation", "type": "salutation", "title": null, "content": "Dear Hiring Manager,", "order": 0}},
    {{"id": "opening", "type": "opening", "title": null, "content": "...", "order": 1}},
    {{"id": "body", "type": "body", "title": null, "content": "...", "order": 2}},
    {{"id": "closing", "type": "closing", "title": null, "content": "...", "order": 3}}
  ]
}}

Opening: Reference ONE specific thing from the JD (product, tech, or problem).
Body: 1-2 qualifications that DIRECTLY match requirements.
Closing: Simple availability to discuss."""

COVER_LETTER_PROMPT_FULL = """Generate a fully rewritten cover letter for maximum job fit.

{base_rules}

Job Description:
{job_description}

Resume Context (pasted by candidate):
{resume_context}

Strategy: FULL — rewrite for strongest alignment with the role. Still truthful to resume context only. 150-220 words total.

Return JSON with this exact structure:
{{
  "personal_info": {{"name": "", "email": "", "phone": "", "location": "", "linkedin": ""}},
  "recipient": {{"company": "", "hiring_manager": "", "address": ""}},
  "sections": [
    {{"id": "salutation", "type": "salutation", "title": null, "content": "Dear Hiring Manager,", "order": 0}},
    {{"id": "opening", "type": "opening", "title": null, "content": "...", "order": 1}},
    {{"id": "body", "type": "body", "title": null, "content": "...", "order": 2}},
    {{"id": "closing", "type": "closing", "title": null, "content": "...", "order": 3}}
  ]
}}

If resume shows career transition, frame the pivot as intentional and relevant."""

COVER_LETTER_PROMPTS = {
    "nudge": COVER_LETTER_PROMPT_NUDGE,
    "keywords": COVER_LETTER_PROMPT_KEYWORDS,
    "full": COVER_LETTER_PROMPT_FULL,
}

DEFAULT_COVER_LETTER_PROMPT_ID = "keywords"

COVER_LETTER_PROMPT_OPTIONS = [
    {
        "id": "nudge",
        "label": "Light Touch",
        "description": "Minimal edits — preserve your voice while aligning with the job",
    },
    {
        "id": "keywords",
        "label": "Keyword Focus",
        "description": "Emphasize qualifications that match job requirements",
    },
    {
        "id": "full",
        "label": "Full Rewrite",
        "description": "Maximum alignment with the job description",
    },
]

GENERATE_TITLE_PROMPT = """Extract a short descriptive title from this job description.

IMPORTANT: Write in {output_language}.

Job Description:
{job_description}

Return ONLY a title like "Senior Frontend Engineer @ Stripe" — no quotes, max 80 characters."""

REGENERATE_SECTION_PROMPT = """Rewrite this cover letter section based on user instructions.

IMPORTANT: Write in {output_language}.

Job Description:
{job_description}

Resume Context:
{resume_context}

Section type: {section_type}
Current content:
{current_content}

User instruction:
{instruction}

Return ONLY the rewritten section text — plain text, no JSON, no markdown."""
