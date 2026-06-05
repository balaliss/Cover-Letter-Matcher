import { API_BASE, apiDelete, apiFetch, apiPatch, apiPost } from './client';
import type {
  CoverLetterData,
  CoverLetterRecord,
  CoverLetterSummary,
  GeneratePreviewResult,
} from '@/lib/types/cover-letter';

export async function createCoverLetter(
  resumeContext: string,
  jobDescription: string
): Promise<CoverLetterRecord> {
  const res = await apiPost('/cover-letters', {
    resume_context: resumeContext,
    job_description: jobDescription,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Failed to create cover letter (${res.status}): ${text}`);
  }
  const payload = (await res.json()) as { data: CoverLetterRecord };
  return payload.data;
}

export async function fetchCoverLetterList(): Promise<CoverLetterSummary[]> {
  const res = await apiFetch('/cover-letters');
  if (!res.ok) {
    throw new Error(`Failed to fetch cover letters (${res.status})`);
  }
  const payload = (await res.json()) as { data: CoverLetterSummary[] };
  return payload.data;
}

export async function fetchCoverLetter(coverLetterId: string): Promise<CoverLetterRecord> {
  const res = await apiFetch(`/cover-letters/${encodeURIComponent(coverLetterId)}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch cover letter (${res.status})`);
  }
  const payload = (await res.json()) as { data: CoverLetterRecord };
  return payload.data;
}

export async function updateCoverLetterData(
  coverLetterId: string,
  data: CoverLetterData,
  title?: string
): Promise<CoverLetterRecord> {
  const body: { data: CoverLetterData; title?: string } = { data };
  if (title !== undefined) body.title = title;
  const res = await apiPatch(`/cover-letters/${encodeURIComponent(coverLetterId)}`, body);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Failed to update cover letter (${res.status}): ${text}`);
  }
  const payload = (await res.json()) as { data: CoverLetterRecord };
  return payload.data;
}

export async function deleteCoverLetter(coverLetterId: string): Promise<void> {
  const res = await apiDelete(`/cover-letters/${encodeURIComponent(coverLetterId)}`);
  if (!res.ok) {
    throw new Error(`Failed to delete cover letter (${res.status})`);
  }
}

export async function previewGenerateCoverLetter(
  coverLetterId: string,
  jobId: string,
  promptId?: string
): Promise<GeneratePreviewResult> {
  const res = await apiPost(
    '/cover-letters/generate/preview',
    { cover_letter_id: coverLetterId, job_id: jobId, prompt_id: promptId },
    240_000
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Preview generation failed (${res.status}): ${text}`);
  }
  return (await res.json()) as GeneratePreviewResult;
}

export async function confirmGenerateCoverLetter(
  coverLetterId: string,
  jobId: string,
  previewHash: string,
  data: CoverLetterData,
  promptId?: string
): Promise<CoverLetterRecord> {
  const res = await apiPost('/cover-letters/generate/confirm', {
    cover_letter_id: coverLetterId,
    job_id: jobId,
    preview_hash: previewHash,
    data,
    prompt_id: promptId,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Confirm failed (${res.status}): ${text}`);
  }
  const payload = (await res.json()) as {
    cover_letter_id: string;
    job_id: string;
    data: CoverLetterData;
    title: string | null;
  };
  return {
    cover_letter_id: payload.cover_letter_id,
    job_id: payload.job_id,
    title: payload.title,
    data: payload.data,
    preview_hash: previewHash,
    created_at: '',
    updated_at: '',
  };
}

export async function regenerateCoverLetterSection(
  coverLetterId: string,
  sectionId: string,
  instruction: string
): Promise<string> {
  const res = await apiPost(
    `/cover-letters/${encodeURIComponent(coverLetterId)}/regenerate-section`,
    { section_id: sectionId, instruction }
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Section regeneration failed (${res.status}): ${text}`);
  }
  const payload = (await res.json()) as { content: string };
  return payload.content;
}

export function getCoverLetterPdfUrl(
  coverLetterId: string,
  pageSize: 'A4' | 'LETTER' = 'A4',
  lang?: string
): string {
  const params = new URLSearchParams({ pageSize });
  if (lang) params.set('lang', lang);
  return `${API_BASE}/cover-letters/${encodeURIComponent(coverLetterId)}/pdf?${params.toString()}`;
}

export async function downloadCoverLetterPdf(
  coverLetterId: string,
  pageSize: 'A4' | 'LETTER' = 'A4',
  lang?: string
): Promise<Blob> {
  const url = getCoverLetterPdfUrl(coverLetterId, pageSize, lang);
  const res = await apiFetch(url);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`PDF download failed (${res.status}): ${text}`);
  }
  return res.blob();
}
