"""Integration tests for cover letter API."""

from unittest.mock import AsyncMock, patch
from uuid import uuid4

import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app


@pytest.fixture
def client():
    transport = ASGITransport(app=app)
    return AsyncClient(transport=transport, base_url="http://test")


def _sample_cover_letter_doc(job_id: str | None = None) -> dict:
    cl_id = str(uuid4())
    jid = job_id or str(uuid4())
    return {
        "cover_letter_id": cl_id,
        "job_id": jid,
        "title": None,
        "data": {
            "personal_info": {"name": "", "email": "", "phone": "", "location": "", "linkedin": ""},
            "recipient": {"company": "", "hiring_manager": "", "address": ""},
            "sections": [
                {"id": "salutation", "type": "salutation", "content": "", "order": 0},
                {"id": "opening", "type": "opening", "content": "", "order": 1},
                {"id": "body", "type": "body", "content": "", "order": 2},
                {"id": "closing", "type": "closing", "content": "", "order": 3},
            ],
            "resume_context": "Engineer with Python experience.",
            "formatting": {
                "template": "classic",
                "page_size": "A4",
                "margins": {"top": 25, "bottom": 25, "left": 25, "right": 25},
                "header_font": "serif",
                "body_font": "serif",
                "font_size": 3,
                "line_height": 3,
                "compact_mode": False,
            },
        },
        "preview_hash": None,
        "created_at": "2026-01-01T00:00:00Z",
        "updated_at": "2026-01-01T00:00:00Z",
    }


class TestCoverLetterCRUD:
    """CRUD endpoints for /api/v1/cover-letters"""

    @patch("app.routers.cover_letters.db")
    async def test_create_and_list(self, mock_db, client):
        doc = _sample_cover_letter_doc()
        mock_db.create_job.return_value = {"job_id": doc["job_id"], "content": "job text"}
        mock_db.create_cover_letter.return_value = doc
        mock_db.update_job.return_value = doc
        mock_db.list_cover_letters.return_value = [doc]

        async with client:
            create_resp = await client.post(
                "/api/v1/cover-letters",
                json={
                    "resume_context": "Software engineer with 5 years Python experience.",
                    "job_description": "We are hiring a senior backend engineer with FastAPI experience and cloud skills.",
                },
            )
        assert create_resp.status_code == 200
        data = create_resp.json()["data"]
        assert data["cover_letter_id"] == doc["cover_letter_id"]

        async with client:
            list_resp = await client.get("/api/v1/cover-letters")
        assert list_resp.status_code == 200
        assert len(list_resp.json()["data"]) == 1

    @patch("app.routers.cover_letters.db")
    async def test_get_update_delete(self, mock_db, client):
        doc = _sample_cover_letter_doc()
        updated = {**doc, "title": "PM @ Acme"}
        updated["data"] = {**doc["data"], "personal_info": {**doc["data"]["personal_info"], "name": "Jane Doe"}}

        mock_db.get_cover_letter.side_effect = [doc, doc, updated]
        mock_db.update_cover_letter.return_value = updated
        mock_db.delete_cover_letter.return_value = True

        async with client:
            get_resp = await client.get(f"/api/v1/cover-letters/{doc['cover_letter_id']}")
        assert get_resp.status_code == 200

        async with client:
            patch_resp = await client.patch(
                f"/api/v1/cover-letters/{doc['cover_letter_id']}",
                json={"data": updated["data"], "title": "PM @ Acme"},
            )
        assert patch_resp.status_code == 200
        assert patch_resp.json()["data"]["title"] == "PM @ Acme"

        async with client:
            del_resp = await client.delete(f"/api/v1/cover-letters/{doc['cover_letter_id']}")
        assert del_resp.status_code == 200


class TestCoverLetterGenerate:
    """Preview/confirm flow with mocked LLM."""

    @patch("app.routers.cover_letters.db")
    @patch("app.services.cover_letter_generator.complete_json", new_callable=AsyncMock)
    @patch("app.services.cover_letter_generator.complete", new_callable=AsyncMock)
    async def test_preview_and_confirm(self, mock_complete, mock_complete_json, mock_db, client):
        doc = _sample_cover_letter_doc()
        job = {"job_id": doc["job_id"], "content": "PM role at Acme", "preview_hashes": {}}

        mock_db.get_cover_letter.return_value = doc
        mock_db.get_job.return_value = job
        mock_db.update_job.return_value = job
        mock_db.update_cover_letter.return_value = {**doc, "title": "PM @ Acme Corp"}

        mock_complete_json.return_value = {
            "personal_info": {"name": "Jane Doe", "email": "j@example.com"},
            "recipient": {"company": "Acme Corp"},
            "sections": [
                {"id": "salutation", "type": "salutation", "content": "Dear Hiring Manager,", "order": 0},
                {"id": "opening", "type": "opening", "content": "I am excited to apply.", "order": 1},
                {"id": "body", "type": "body", "content": "My experience fits well.", "order": 2},
                {"id": "closing", "type": "closing", "content": "Best regards,", "order": 3},
            ],
        }
        mock_complete.return_value = "Product Manager @ Acme Corp"

        async with client:
            preview_resp = await client.post(
                "/api/v1/cover-letters/generate/preview",
                json={
                    "cover_letter_id": doc["cover_letter_id"],
                    "job_id": doc["job_id"],
                    "prompt_id": "keywords",
                },
            )
        assert preview_resp.status_code == 200
        preview = preview_resp.json()
        assert preview["preview_hash"]
        assert preview["section_diffs"]

        job["preview_hashes"] = {"keywords": preview["preview_hash"]}
        mock_db.get_job.return_value = job

        async with client:
            confirm_resp = await client.post(
                "/api/v1/cover-letters/generate/confirm",
                json={
                    "cover_letter_id": doc["cover_letter_id"],
                    "job_id": doc["job_id"],
                    "preview_hash": preview["preview_hash"],
                    "data": preview["data"],
                },
            )
        assert confirm_resp.status_code == 200
