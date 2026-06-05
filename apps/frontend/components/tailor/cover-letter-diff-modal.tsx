'use client';

import { useState, useEffect, useRef } from 'react';
import { ChevronDown, ChevronRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useTranslations } from '@/lib/i18n';
import type { CoverLetterDiffSummary, CoverLetterSectionDiff } from '@/lib/types/cover-letter';

interface CoverLetterDiffModalProps {
  isOpen: boolean;
  isConfirming?: boolean;
  onClose: () => void;
  onReject: () => void;
  onConfirm: () => void;
  diffSummary?: CoverLetterDiffSummary;
  sectionDiffs?: CoverLetterSectionDiff[];
  errorMessage?: string;
}

export function CoverLetterDiffModal({
  isOpen,
  isConfirming = false,
  onClose,
  onReject,
  onConfirm,
  diffSummary,
  sectionDiffs,
  errorMessage,
}: CoverLetterDiffModalProps) {
  const { t } = useTranslations();
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [elapsed, setElapsed] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (sectionDiffs?.length) {
      setExpanded(new Set(sectionDiffs.map((d) => d.section_id)));
    }
  }, [sectionDiffs]);

  useEffect(() => {
    if (isConfirming) {
      setElapsed(0);
      intervalRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setElapsed(0);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isConfirming]);

  const toggle = (id: string) => {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpanded(next);
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isConfirming) onClose();
      }}
    >
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col p-6 bg-[#F0F0E8] border-2 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,0.1)]">
        <DialogHeader className="border-b-2 border-black pb-4 bg-white -mx-6 -mt-6 px-6 pt-6">
          <DialogTitle className="font-serif text-2xl font-bold uppercase tracking-tight">
            {t('create.diffModal.title')}
          </DialogTitle>
          <p className="font-mono text-xs text-gray-600 mt-2">{t('create.diffModal.subtitle')}</p>
        </DialogHeader>

        {diffSummary && (
          <div className="border-2 border-black bg-white p-4 mt-4 grid grid-cols-3 gap-4">
            <Stat
              label={t('create.diffModal.sectionsChanged')}
              value={diffSummary.sections_changed}
            />
            <Stat label={t('create.diffModal.wordsAdded')} value={diffSummary.words_added} />
            <Stat label={t('create.diffModal.wordsRemoved')} value={diffSummary.words_removed} />
          </div>
        )}

        {errorMessage && (
          <div className="mt-4 border-2 border-red-600 bg-red-50 p-3 font-mono text-xs text-red-700">
            {errorMessage}
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto mt-4 space-y-3">
          {sectionDiffs?.map((diff) => (
            <div key={diff.section_id} className="border-2 border-black bg-white">
              <button
                type="button"
                className="w-full flex items-center justify-between p-3 font-mono text-xs font-bold uppercase hover:bg-[#F5F5F0]"
                onClick={() => toggle(diff.section_id)}
              >
                <span>{t(`coverLetter.sections.${diff.section_type}`)}</span>
                {expanded.has(diff.section_id) ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
              {expanded.has(diff.section_id) && (
                <div className="p-3 border-t-2 border-black grid md:grid-cols-2 gap-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase text-gray-500 mb-1">
                      {t('create.diffModal.before')}
                    </p>
                    <p className="font-serif text-sm whitespace-pre-wrap">{diff.before || '—'}</p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase text-[#15803D] mb-1">
                      {t('create.diffModal.after')}
                    </p>
                    <p className="font-serif text-sm whitespace-pre-wrap">{diff.after || '—'}</p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="flex justify-end items-center gap-3 pt-4 border-t-2 border-black bg-white -mx-6 -mb-6 px-6 py-4">
          <Button variant="outline" onClick={onReject} disabled={isConfirming}>
            {t('create.diffModal.reject')}
          </Button>
          <Button onClick={onConfirm} disabled={isConfirming} className="gap-2">
            {isConfirming ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {t('common.saving')} ({elapsed}s)
              </>
            ) : (
              t('create.diffModal.confirm')
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="font-mono text-[10px] uppercase text-gray-500">{label}</p>
      <p className="font-serif text-2xl font-bold">{value}</p>
    </div>
  );
}
