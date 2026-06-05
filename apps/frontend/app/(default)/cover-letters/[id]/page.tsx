'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { CoverLetterPreviewPanel } from '@/components/builder/cover-letter-preview-panel';
import { fetchCoverLetter, downloadCoverLetterPdf } from '@/lib/api/cover-letter';
import type { CoverLetterData } from '@/lib/types/cover-letter';
import { ArrowLeft, Download, Edit, Loader2 } from 'lucide-react';
import { useTranslations } from '@/lib/i18n';
import { downloadBlobAsFile } from '@/lib/utils/download';

export default function CoverLetterViewerPage() {
  const { t } = useTranslations();
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = useState<CoverLetterData | null>(null);
  const [title, setTitle] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    fetchCoverLetter(id)
      .then((record) => {
        setData(record.data);
        setTitle(record.title);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownload = async () => {
    if (!data) return;
    setDownloading(true);
    try {
      const blob = await downloadCoverLetterPdf(id, data.formatting.page_size);
      const filename = title
        ? `${title.replace(/[^\w\s-]/g, '').trim()}.pdf`
        : `cover_letter_${id}.pdf`;
      downloadBlobAsFile(blob, filename);
    } catch (err) {
      console.error(err);
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#F0F0E8]">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#F0F0E8] font-mono text-sm">
        {t('coverLetterViewer.notFound')}
      </div>
    );
  }

  return (
    <div className="flex-1 bg-[#F0F0E8] px-4 py-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 font-mono text-sm hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            {t('nav.backToDashboard')}
          </Link>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/builder?coverLetterId=${id}`)}
            >
              <Edit className="w-4 h-4 mr-1" />
              {t('common.edit')}
            </Button>
            <Button size="sm" onClick={handleDownload} disabled={downloading}>
              {downloading ? (
                <Loader2 className="w-4 h-4 animate-spin mr-1" />
              ) : (
                <Download className="w-4 h-4 mr-1" />
              )}
              {t('common.download')}
            </Button>
          </div>
        </div>
        {title && <h1 className="font-serif text-2xl font-bold mb-6">{title}</h1>}
        <CoverLetterPreviewPanel data={data} className="mx-auto" />
      </div>
    </div>
  );
}
