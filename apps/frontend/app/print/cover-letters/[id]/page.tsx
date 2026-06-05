/**
 * Cover Letter Print Page — template-aware PDF render target
 */

import { API_BASE } from '@/lib/api/client';
import { translate } from '@/lib/i18n/server';
import { resolveLocale } from '@/lib/i18n/locale';
import type { CoverLetterTemplateType } from '@/lib/types/cover-letter';

const PAGE_DIMENSIONS = {
  A4: { width: 210, height: 297 },
  LETTER: { width: 215.9, height: 279.4 },
} as const;

type PageSize = 'A4' | 'LETTER';

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{
    pageSize?: string;
    lang?: string;
    template?: string;
  }>;
};

interface PrintData {
  data: {
    personal_info: Record<string, string>;
    recipient: Record<string, string>;
    sections: Array<{ id: string; type: string; content: string; order: number }>;
    formatting: {
      template: CoverLetterTemplateType;
      margins: { top: number; bottom: number; left: number; right: number };
      header_font: string;
      body_font: string;
      font_size: number;
      line_height: number;
      compact_mode: boolean;
    };
  };
  title?: string;
}

async function fetchPrintData(coverLetterId: string): Promise<PrintData> {
  const res = await fetch(`${API_BASE}/cover-letters/${encodeURIComponent(coverLetterId)}`, {
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Failed to load cover letter (${res.status})`);
  const payload = await res.json();
  return { data: payload.data.data, title: payload.data.title };
}

const HEADER_FONT: Record<string, string> = {
  serif: 'Georgia, serif',
  'sans-serif': 'system-ui, sans-serif',
  mono: 'monospace',
};

const BODY_FONT: Record<string, string> = {
  serif: 'Georgia, serif',
  'sans-serif': 'system-ui, sans-serif',
  mono: 'monospace',
};

const FONT_SIZE: Record<number, string> = {
  1: '10pt',
  2: '10.5pt',
  3: '11pt',
  4: '12pt',
  5: '13pt',
};

export default async function PrintCoverLetterPage({ params, searchParams }: PageProps) {
  const resolvedParams = await params;
  const resolvedSearch = searchParams ? await searchParams : undefined;
  const pageSize: PageSize = resolvedSearch?.pageSize === 'LETTER' ? 'LETTER' : 'A4';
  const pageDims = PAGE_DIMENSIONS[pageSize];
  const locale = resolveLocale(resolvedSearch?.lang);

  const { data: clData } = await fetchPrintData(resolvedParams.id);
  const formatting = clData.formatting;
  const template =
    (resolvedSearch?.template as CoverLetterTemplateType) || formatting.template || 'classic';
  const margins = formatting.margins;
  const compact = formatting.compact_mode ? 0.85 : 1;

  const today = new Date().toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const nameFallback = translate(locale, 'coverLetter.preview.defaultName');
  const personalInfo = clData.personal_info;
  const recipient = clData.recipient;
  const sections = [...clData.sections].sort((a, b) => a.order - b.order);

  const bodyFont = BODY_FONT[formatting.body_font] || BODY_FONT.serif;
  const headerFont = HEADER_FONT[formatting.header_font] || HEADER_FONT.serif;
  const fontSize = FONT_SIZE[formatting.font_size] || '11pt';

  return (
    <div
      className="cover-letter-print bg-white"
      style={{
        width: `${pageDims.width}mm`,
        minHeight: `${pageDims.height}mm`,
        padding: `${margins.top * compact}mm ${margins.right * compact}mm ${margins.bottom * compact}mm ${margins.left * compact}mm`,
        boxSizing: 'border-box',
        fontFamily: bodyFont,
        fontSize,
        lineHeight: 1.55,
        color: '#000000',
      }}
    >
      {template === 'modern' ? (
        <header
          style={{
            marginBottom: '8mm',
            padding: '4mm',
            backgroundColor: '#1D4ED8',
            color: '#fff',
            fontFamily: headerFont,
          }}
        >
          <h1 style={{ fontSize: '16pt', fontWeight: 'bold', margin: 0 }}>
            {personalInfo.name || nameFallback}
          </h1>
          <div style={{ marginTop: '2mm', fontSize: '9pt', fontFamily: 'monospace', opacity: 0.9 }}>
            {[personalInfo.email, personalInfo.phone, personalInfo.location]
              .filter(Boolean)
              .join(' · ')}
          </div>
        </header>
      ) : (
        <header
          style={{
            marginBottom: '8mm',
            paddingBottom: template === 'minimal' ? '2mm' : '4mm',
            borderBottom: template === 'minimal' ? 'none' : '2px solid #000',
            fontFamily: headerFont,
          }}
        >
          <h1 style={{ fontSize: '18pt', fontWeight: 'bold', margin: 0 }}>
            {personalInfo.name || nameFallback}
          </h1>
          <div
            style={{ marginTop: '2mm', fontSize: '9pt', fontFamily: 'monospace', color: '#666' }}
          >
            {[personalInfo.email, personalInfo.phone, personalInfo.location, personalInfo.linkedin]
              .filter(Boolean)
              .join(' · ')}
          </div>
        </header>
      )}

      {recipient.company && (
        <div
          style={{
            marginBottom: '6mm',
            fontSize: '10pt',
            fontFamily: 'monospace',
            whiteSpace: 'pre-wrap',
          }}
        >
          {recipient.hiring_manager && (
            <p style={{ margin: '0 0 1mm' }}>{recipient.hiring_manager}</p>
          )}
          <p style={{ margin: '0 0 1mm' }}>{recipient.company}</p>
          {recipient.address && <p style={{ margin: 0 }}>{recipient.address}</p>}
        </div>
      )}

      <div
        style={{ marginBottom: '8mm', fontSize: '10pt', fontFamily: 'monospace', color: '#666' }}
      >
        {today}
      </div>

      <div>
        {sections.map((section) =>
          section.content.trim() ? (
            <p
              key={section.id}
              style={{ margin: '0 0 4mm 0', textAlign: 'justify', whiteSpace: 'pre-wrap' }}
            >
              {section.content}
            </p>
          ) : null
        )}
      </div>
    </div>
  );
}
