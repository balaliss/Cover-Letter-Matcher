'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dropdown } from '@/components/ui/dropdown';
import { useCoverLetterPreview } from '@/components/common/cover-letter-preview-context';
import {
  createCoverLetter,
  previewGenerateCoverLetter,
  confirmGenerateCoverLetter,
} from '@/lib/api/cover-letter';
import { fetchPromptConfig, type PromptOption } from '@/lib/api/config';
import { useStatusCache } from '@/lib/context/status-cache';
import { Loader2, ArrowLeft, Settings } from 'lucide-react';
import { useTranslations } from '@/lib/i18n';
import { CoverLetterDiffModal } from '@/components/tailor/cover-letter-diff-modal';

export default function CreatePage() {
  const { t } = useTranslations();
  const router = useRouter();
  const { setPendingResult, setConfirmedData } = useCoverLetterPreview();
  const { status: systemStatus, isLoading: statusLoading } = useStatusCache();

  const [resumeContext, setResumeContext] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [promptOptions, setPromptOptions] = useState<PromptOption[]>([]);
  const [selectedPromptId, setSelectedPromptId] = useState('keywords');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDiffModal, setShowDiffModal] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [diffConfirmError, setDiffConfirmError] = useState<string | null>(null);
  const pendingRef = useRef<Awaited<ReturnType<typeof previewGenerateCoverLetter>> | null>(null);

  const isLlmConfigured = !statusLoading && systemStatus?.llm_configured;
  const canSubmit =
    resumeContext.trim().length > 0 && jobDescription.trim().length >= 50 && isLlmConfigured;

  useEffect(() => {
    fetchPromptConfig()
      .then((config) => {
        setPromptOptions(config.prompt_options || []);
        setSelectedPromptId(config.default_prompt_id || 'keywords');
      })
      .catch(console.error);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter') e.stopPropagation();
  };

  const handleGenerate = async () => {
    if (!canSubmit) return;
    setIsLoading(true);
    setError(null);
    setDiffConfirmError(null);
    try {
      const record = await createCoverLetter(resumeContext.trim(), jobDescription.trim());
      const preview = await previewGenerateCoverLetter(
        record.cover_letter_id,
        record.job_id,
        selectedPromptId
      );
      pendingRef.current = preview;
      setPendingResult({ ...preview, promptId: selectedPromptId });
      setShowDiffModal(true);
    } catch (err) {
      setError((err as Error).message || t('create.errors.generateFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirm = useCallback(async () => {
    const pending = pendingRef.current;
    if (!pending) return;
    setIsConfirming(true);
    setDiffConfirmError(null);
    try {
      await confirmGenerateCoverLetter(
        pending.cover_letter_id,
        pending.job_id,
        pending.preview_hash,
        pending.data,
        selectedPromptId
      );
      setConfirmedData(pending.data);
      setShowDiffModal(false);
      router.push(`/builder?coverLetterId=${pending.cover_letter_id}`);
    } catch (err) {
      setDiffConfirmError((err as Error).message || t('create.errors.confirmFailed'));
    } finally {
      setIsConfirming(false);
    }
  }, [router, selectedPromptId, setConfirmedData, t]);

  return (
    <div className="flex-1 bg-[#F0F0E8]">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 font-mono text-sm hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            {t('nav.backToDashboard')}
          </Link>
          {!isLlmConfigured && (
            <Link
              href="/settings"
              className="flex items-center gap-2 font-mono text-xs text-[#DC2626]"
            >
              <Settings className="w-4 h-4" />
              {t('nav.goToSettings')}
            </Link>
          )}
        </div>

        <h1 className="font-serif text-3xl font-bold uppercase tracking-tight mb-2">
          {t('create.title')}
        </h1>
        <p className="font-mono text-sm text-gray-600 mb-8">{t('create.subtitle')}</p>

        <div className="space-y-6">
          <div>
            <label className="font-mono text-xs font-bold uppercase block mb-2">
              {t('create.resumeContextLabel')}
            </label>
            <Textarea
              value={resumeContext}
              onChange={(e) => setResumeContext(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t('create.resumeContextPlaceholder')}
              className="min-h-[160px] font-mono text-sm border-2 border-black rounded-none"
            />
          </div>

          <div>
            <label className="font-mono text-xs font-bold uppercase block mb-2">
              {t('create.jobDescriptionLabel')}
            </label>
            <Textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t('create.jobDescriptionPlaceholder')}
              className="min-h-[200px] font-mono text-sm border-2 border-black rounded-none"
            />
            <p className="font-mono text-[10px] text-gray-500 mt-1">
              {t('create.minChars', { count: jobDescription.trim().length })}
            </p>
          </div>

          {promptOptions.length > 0 && (
            <div>
              <label className="font-mono text-xs font-bold uppercase block mb-2">
                {t('create.strategyLabel')}
              </label>
              <Dropdown
                value={selectedPromptId}
                onChange={setSelectedPromptId}
                options={promptOptions.map((o) => ({
                  id: o.id,
                  label: o.label,
                  description: o.description,
                }))}
              />
              <p className="font-mono text-[10px] text-gray-500 mt-1">
                {promptOptions.find((o) => o.id === selectedPromptId)?.description}
              </p>
            </div>
          )}

          {error && (
            <div className="border-2 border-red-600 bg-red-50 p-3 font-mono text-xs text-red-700">
              {error}
            </div>
          )}

          <Button
            onClick={handleGenerate}
            disabled={!canSubmit || isLoading}
            className="w-full gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {t('common.generating')}
              </>
            ) : (
              t('create.generateButton')
            )}
          </Button>
        </div>
      </div>

      <CoverLetterDiffModal
        isOpen={showDiffModal}
        isConfirming={isConfirming}
        onClose={() => setShowDiffModal(false)}
        onReject={() => {
          setShowDiffModal(false);
          pendingRef.current = null;
        }}
        onConfirm={handleConfirm}
        diffSummary={pendingRef.current?.diff_summary}
        sectionDiffs={pendingRef.current?.section_diffs}
        errorMessage={diffConfirmError ?? undefined}
      />
    </div>
  );
}
