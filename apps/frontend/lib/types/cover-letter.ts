/** Cover letter types matching backend schemas */

export type CoverLetterSectionType = 'salutation' | 'opening' | 'body' | 'closing' | 'custom';
export type CoverLetterTemplateType = 'classic' | 'modern' | 'minimal';
export type PageSize = 'A4' | 'LETTER';

export interface CoverLetterSection {
  id: string;
  type: CoverLetterSectionType;
  title?: string | null;
  content: string;
  order: number;
}

export interface CoverLetterPersonalInfo {
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
}

export interface CoverLetterRecipient {
  company: string;
  hiring_manager: string;
  address: string;
}

export interface CoverLetterMarginSettings {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface CoverLetterFormatting {
  template: CoverLetterTemplateType;
  page_size: PageSize;
  margins: CoverLetterMarginSettings;
  header_font: 'serif' | 'sans-serif' | 'mono';
  body_font: 'serif' | 'sans-serif' | 'mono';
  font_size: 1 | 2 | 3 | 4 | 5;
  line_height: 1 | 2 | 3 | 4 | 5;
  compact_mode: boolean;
}

export interface CoverLetterData {
  personal_info: CoverLetterPersonalInfo;
  recipient: CoverLetterRecipient;
  sections: CoverLetterSection[];
  resume_context: string;
  formatting: CoverLetterFormatting;
}

export interface CoverLetterRecord {
  cover_letter_id: string;
  job_id: string;
  title: string | null;
  data: CoverLetterData;
  preview_hash: string | null;
  created_at: string;
  updated_at: string;
}

export interface CoverLetterSummary {
  cover_letter_id: string;
  job_id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
}

export interface CoverLetterSectionDiff {
  section_id: string;
  section_type: string;
  before: string;
  after: string;
}

export interface CoverLetterDiffSummary {
  sections_changed: number;
  words_added: number;
  words_removed: number;
}

export interface GeneratePreviewResult {
  cover_letter_id: string;
  job_id: string;
  data: CoverLetterData;
  title: string | null;
  diff_summary: CoverLetterDiffSummary;
  section_diffs: CoverLetterSectionDiff[];
  preview_hash: string;
  warnings: string[];
}

export const DEFAULT_COVER_LETTER_FORMATTING: CoverLetterFormatting = {
  template: 'classic',
  page_size: 'A4',
  margins: { top: 25, bottom: 25, left: 25, right: 25 },
  header_font: 'serif',
  body_font: 'serif',
  font_size: 3,
  line_height: 3,
  compact_mode: false,
};

export const DEFAULT_COVER_LETTER_SECTIONS: CoverLetterSection[] = [
  { id: 'salutation', type: 'salutation', content: '', order: 0 },
  { id: 'opening', type: 'opening', content: '', order: 1 },
  { id: 'body', type: 'body', content: '', order: 2 },
  { id: 'closing', type: 'closing', content: '', order: 3 },
];

export function createEmptyCoverLetterData(resumeContext = ''): CoverLetterData {
  return {
    personal_info: { name: '', email: '', phone: '', location: '', linkedin: '' },
    recipient: { company: '', hiring_manager: '', address: '' },
    sections: DEFAULT_COVER_LETTER_SECTIONS.map((s) => ({ ...s })),
    resume_context: resumeContext,
    formatting: {
      ...DEFAULT_COVER_LETTER_FORMATTING,
      margins: { ...DEFAULT_COVER_LETTER_FORMATTING.margins },
    },
  };
}

export const COVER_LETTER_TEMPLATE_OPTIONS = [
  {
    id: 'classic' as const,
    name: 'Classic',
    description: 'Traditional serif letter with header rule',
  },
  { id: 'modern' as const, name: 'Modern', description: 'Clean sans-serif with bold header block' },
  { id: 'minimal' as const, name: 'Minimal', description: 'Compact spacing, understated layout' },
];
