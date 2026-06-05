'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { useTranslations } from '@/lib/i18n';
import type { CoverLetterData, CoverLetterTemplateType } from '@/lib/types/cover-letter';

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

const LINE_HEIGHT: Record<number, number> = {
  1: 1.35,
  2: 1.45,
  3: 1.55,
  4: 1.65,
  5: 1.75,
};

interface CoverLetterPreviewProps {
  data: CoverLetterData;
  className?: string;
}

export function CoverLetterPreviewPanel({ data, className }: CoverLetterPreviewProps) {
  const { t, locale } = useTranslations();
  const template: CoverLetterTemplateType = data.formatting.template;
  const { personal_info: personalInfo, recipient, sections, formatting } = data;

  const today = new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  const sortedSections = sections.slice().sort((a, b) => a.order - b.order);
  const bodyFont = BODY_FONT[formatting.body_font] || BODY_FONT.serif;
  const headerFont = HEADER_FONT[formatting.header_font] || HEADER_FONT.serif;
  const fontSize = FONT_SIZE[formatting.font_size] || '11pt';
  const lineHeight = LINE_HEIGHT[formatting.line_height] || 1.55;
  const compact = formatting.compact_mode ? 0.85 : 1;

  const pageWidth = formatting.page_size === 'A4' ? '210mm' : '8.5in';
  const pageMinHeight = formatting.page_size === 'A4' ? '297mm' : '11in';

  return (
    <div
      className={cn('bg-white border-2 border-black shadow-[4px_4px_0px_0px_#000]', className)}
      style={{
        maxWidth: pageWidth,
        minHeight: pageMinHeight,
        padding: `${formatting.margins.top * compact}mm ${formatting.margins.right * compact}mm ${formatting.margins.bottom * compact}mm ${formatting.margins.left * compact}mm`,
        fontFamily: bodyFont,
        fontSize,
        lineHeight,
        color: '#000',
      }}
    >
      {template === 'modern' ? (
        <header className="mb-6 p-4 bg-[#1D4ED8] text-white" style={{ fontFamily: headerFont }}>
          <h1 className="text-xl font-bold">
            {personalInfo.name || t('coverLetter.preview.defaultName')}
          </h1>
          <div className="text-xs mt-2 opacity-90 font-mono flex flex-wrap gap-x-3">
            {personalInfo.email && <span>{personalInfo.email}</span>}
            {personalInfo.phone && <span>{personalInfo.phone}</span>}
            {personalInfo.location && <span>{personalInfo.location}</span>}
          </div>
        </header>
      ) : (
        <header
          className={cn('mb-6', template !== 'minimal' && 'border-b-2 border-black pb-3')}
          style={{ fontFamily: headerFont }}
        >
          <h1 className="text-xl font-bold">
            {personalInfo.name || t('coverLetter.preview.defaultName')}
          </h1>
          <div className="text-xs mt-2 text-gray-600 font-mono flex flex-wrap gap-x-3">
            {personalInfo.email && <span>{personalInfo.email}</span>}
            {personalInfo.phone && <span>{personalInfo.phone}</span>}
            {personalInfo.location && <span>{personalInfo.location}</span>}
            {personalInfo.linkedin && <span>{personalInfo.linkedin}</span>}
          </div>
        </header>
      )}

      {recipient.company && (
        <div className="mb-4 font-mono text-xs text-gray-700 whitespace-pre-wrap">
          {recipient.hiring_manager && <p>{recipient.hiring_manager}</p>}
          <p>{recipient.company}</p>
          {recipient.address && <p>{recipient.address}</p>}
        </div>
      )}

      <div className="mb-6 font-mono text-xs text-gray-600">{today}</div>

      <div className="space-y-4">
        {sortedSections.map((section) =>
          section.content.trim() ? (
            <p key={section.id} className="whitespace-pre-wrap text-justify">
              {section.content}
            </p>
          ) : null
        )}
        {!sortedSections.some((s) => s.content.trim()) && (
          <p className="text-center text-gray-400 font-mono text-sm py-8">
            {t('coverLetter.preview.emptyDescription')}
          </p>
        )}
      </div>
    </div>
  );
}
