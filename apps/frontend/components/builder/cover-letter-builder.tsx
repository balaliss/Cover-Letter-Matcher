'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { CoverLetterForm } from './cover-letter-form';
import { CoverLetterPreviewPanel } from './cover-letter-preview-panel';
import { useCoverLetterPreview } from '@/components/common/cover-letter-preview-context';
import {
  fetchCoverLetter,
  updateCoverLetterData,
  downloadCoverLetterPdf,
  regenerateCoverLetterSection,
} from '@/lib/api/cover-letter';
import type { CoverLetterData } from '@/lib/types/cover-letter';
import { createEmptyCoverLetterData } from '@/lib/types/cover-letter';
import { ArrowLeft, Download, Loader2, Save } from 'lucide-react';
import { useTranslations } from '@/lib/i18n';
import { downloadBlobAsFile } from '@/lib/utils/download';

const DRAFT_KEY = 'cover_letter_builder_draft';

function CoverLetterBuilderInner() {
  const { t } = useTranslations();
  const router = useRouter();
  const searchParams = useSearchParams();
  const coverLetterId = searchParams.get('coverLetterId');
  const { confirmedData } = useCoverLetterPreview();

  const [data, setData] = useState<CoverLetterData>(createEmptyCoverLetterData());
  const [title, setTitle] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [regeneratingSection, setRegeneratingSection] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!coverLetterId) {
      router.push('/dashboard');
      return;
    }

    const load = async () => {
      setIsLoading(true);
      try {
        if (confirmedData) {
          setData(confirmedData);
        }
        const record = await fetchCoverLetter(coverLetterId);
        setData(record.data);
        setTitle(record.title);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [coverLetterId, confirmedData, router]);

  useEffect(() => {
    if (coverLetterId && data) {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ coverLetterId, data }));
    }
  }, [coverLetterId, data]);

  const handleSave = useCallback(async () => {
    if (!coverLetterId) return;
    setIsSaving(true);
    setError(null);
    try {
      const updated = await updateCoverLetterData(coverLetterId, data, title ?? undefined);
      setTitle(updated.title);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSaving(false);
    }
  }, [coverLetterId, data, title]);

  const handleDownload = async () => {
    if (!coverLetterId) return;
    setIsDownloading(true);
    try {
      await handleSave();
      const blob = await downloadCoverLetterPdf(coverLetterId, data.formatting.page_size);
      const filename = title
        ? `${title.replace(/[^\w\s-]/g, '').trim()}.pdf`
        : `cover_letter_${coverLetterId}.pdf`;
      downloadBlobAsFile(blob, filename);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleRegenerateSection = async (sectionId: string, instruction: string) => {
    if (!coverLetterId) return;
    setRegeneratingSection(sectionId);
    try {
      const newContent = await regenerateCoverLetterSection(coverLetterId, sectionId, instruction);
      setData((prev) => ({
        ...prev,
        sections: prev.sections.map((s) =>
          s.id === sectionId ? { ...s, content: newContent } : s
        ),
      }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRegeneratingSection(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#F0F0E8]">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-[#F0F0E8]">
      <header className="border-b-2 border-black bg-white px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => router.push('/dashboard')}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="font-serif text-lg font-bold uppercase">
              {t('coverLetterBuilder.title')}
            </h1>
            {title && <p className="font-mono text-xs text-gray-600">{title}</p>}
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleSave}
            disabled={isSaving}
            className="gap-2"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isSaving ? t('common.saving') : t('common.save')}
          </Button>
          <Button size="sm" onClick={handleDownload} disabled={isDownloading} className="gap-2">
            {isDownloading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            {t('common.download')}
          </Button>
        </div>
      </header>

      {error && (
        <div className="mx-4 mt-2 border-2 border-red-600 bg-red-50 p-2 font-mono text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 min-h-0">
        <div className="border-r-2 border-black bg-[#F5F5F0] overflow-hidden">
          <CoverLetterForm
            data={data}
            onChange={setData}
            onRegenerateSection={handleRegenerateSection}
            isRegenerating={regeneratingSection}
          />
        </div>
        <div className="overflow-y-auto p-6 flex justify-center bg-[#E8E8E0]">
          <CoverLetterPreviewPanel data={data} />
        </div>
      </div>
    </div>
  );
}

export function CoverLetterBuilder() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      }
    >
      <CoverLetterBuilderInner />
    </Suspense>
  );
}
