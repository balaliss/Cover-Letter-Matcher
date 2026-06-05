'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Card, CardTitle, CardDescription } from '@/components/ui/card';
import { Plus, Settings, Loader2 } from 'lucide-react';
import { fetchCoverLetterList, deleteCoverLetter } from '@/lib/api/cover-letter';
import type { CoverLetterSummary } from '@/lib/types/cover-letter';
import { useStatusCache } from '@/lib/context/status-cache';
import { useTranslations } from '@/lib/i18n';

export default function DashboardPage() {
  const { t, locale } = useTranslations();
  const router = useRouter();
  const { status: systemStatus, isLoading: statusLoading } = useStatusCache();
  const [coverLetters, setCoverLetters] = useState<CoverLetterSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const isLlmConfigured = !statusLoading && systemStatus?.llm_configured;

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const items = await fetchCoverLetterList();
      setCoverLetters(items);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadList();
    const onFocus = () => loadList();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadList]);

  const formatDate = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return t('common.unknown');
    const dateLocale =
      locale === 'es' ? 'es-ES' : locale === 'zh' ? 'zh-CN' : locale === 'ja' ? 'ja-JP' : 'en-US';
    return date.toLocaleDateString(dateLocale, { month: 'short', day: '2-digit', year: 'numeric' });
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setIsDeleting(true);
    try {
      await deleteCoverLetter(deleteId);
      setDeleteId(null);
      await loadList();
    } catch (err) {
      console.error(err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex-1 bg-[#F0F0E8] px-4 py-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="font-serif text-3xl font-bold uppercase tracking-tight">
              {t('dashboard.title')}
            </h1>
            <p className="font-mono text-sm text-gray-600 mt-1">{t('dashboard.subtitle')}</p>
          </div>
          <Link href="/settings">
            <Button variant="outline" size="sm" className="gap-2">
              <Settings className="w-4 h-4" />
              {t('nav.settings')}
            </Button>
          </Link>
        </div>

        {!isLlmConfigured && (
          <div className="border-2 border-[#F97316] bg-[#FFF7ED] p-4 mb-6 font-mono text-xs">
            <p className="font-bold uppercase text-[#C2410C]">
              {t('dashboard.llmNotConfiguredTitle')}
            </p>
            <p className="text-[#C2410C] mt-1">{t('dashboard.llmNotConfiguredMessage')}</p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card
            className="border-2 border-black border-dashed cursor-pointer hover:shadow-[4px_4px_0px_0px_#000] transition-shadow"
            onClick={() => router.push('/create')}
          >
            <div className="p-6 flex flex-col items-center justify-center min-h-[140px] text-center">
              <Plus className="w-8 h-8 mb-2" />
              <CardTitle className="font-mono text-sm uppercase">
                {t('dashboard.createNew')}
              </CardTitle>
              <CardDescription className="font-mono text-xs mt-1">
                {t('dashboard.createNewDescription')}
              </CardDescription>
            </div>
          </Card>

          {loading ? (
            <div className="col-span-full flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          ) : (
            coverLetters.map((cl) => (
              <Card
                key={cl.cover_letter_id}
                className="border-2 border-black hover:shadow-[4px_4px_0px_0px_#000] transition-shadow"
              >
                <div className="p-4">
                  <CardTitle className="font-serif text-lg line-clamp-2">
                    {cl.title || t('dashboard.untitled')}
                  </CardTitle>
                  <CardDescription className="font-mono text-xs mt-2">
                    {t('dashboard.edited', { date: formatDate(cl.updated_at) })}
                  </CardDescription>
                  <div className="flex gap-2 mt-4">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => router.push(`/cover-letters/${cl.cover_letter_id}`)}
                    >
                      {t('common.preview')}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => router.push(`/builder?coverLetterId=${cl.cover_letter_id}`)}
                    >
                      {t('common.edit')}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setDeleteId(cl.cover_letter_id)}
                    >
                      {t('common.delete')}
                    </Button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title={t('dashboard.deleteTitle')}
        description={t('dashboard.deleteDescription')}
        confirmLabel={t('common.delete')}
        variant="danger"
        confirmDisabled={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
