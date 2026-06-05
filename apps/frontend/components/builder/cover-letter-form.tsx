'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { useTranslations } from '@/lib/i18n';
import type {
  CoverLetterData,
  CoverLetterFormatting,
  CoverLetterSection,
} from '@/lib/types/cover-letter';
import { COVER_LETTER_TEMPLATE_OPTIONS } from '@/lib/types/cover-letter';

interface CoverLetterFormProps {
  data: CoverLetterData;
  onChange: (data: CoverLetterData) => void;
  onRegenerateSection: (sectionId: string, instruction: string) => Promise<void>;
  isRegenerating: string | null;
}

export function CoverLetterForm({
  data,
  onChange,
  onRegenerateSection,
  isRegenerating,
}: CoverLetterFormProps) {
  const { t } = useTranslations();
  const [regenSectionId, setRegenSectionId] = React.useState<string | null>(null);
  const [regenInstruction, setRegenInstruction] = React.useState('');

  const updatePersonal = (field: keyof CoverLetterData['personal_info'], value: string) => {
    onChange({
      ...data,
      personal_info: { ...data.personal_info, [field]: value },
    });
  };

  const updateRecipient = (field: keyof CoverLetterData['recipient'], value: string) => {
    onChange({
      ...data,
      recipient: { ...data.recipient, [field]: value },
    });
  };

  const updateSection = (sectionId: string, content: string) => {
    onChange({
      ...data,
      sections: data.sections.map((s) => (s.id === sectionId ? { ...s, content } : s)),
    });
  };

  const updateFormatting = (updates: Partial<CoverLetterFormatting>) => {
    onChange({
      ...data,
      formatting: { ...data.formatting, ...updates },
    });
  };

  const handleRegen = async (sectionId: string) => {
    if (!regenInstruction.trim()) return;
    await onRegenerateSection(sectionId, regenInstruction.trim());
    setRegenSectionId(null);
    setRegenInstruction('');
  };

  const inputClass =
    'w-full p-2 font-mono text-sm border-2 border-black bg-white focus:outline-none focus:ring-2 focus:ring-blue-700';

  return (
    <div className="space-y-6 p-4 overflow-y-auto h-full">
      <section>
        <h3 className="font-mono text-xs font-bold uppercase mb-3 border-b border-black pb-1">
          {t('coverLetterBuilder.personalInfo')}
        </h3>
        <div className="grid gap-2">
          {(['name', 'email', 'phone', 'location', 'linkedin'] as const).map((field) => (
            <input
              key={field}
              className={inputClass}
              placeholder={t(`coverLetterBuilder.fields.${field}`)}
              value={data.personal_info[field]}
              onChange={(e) => updatePersonal(field, e.target.value)}
            />
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-mono text-xs font-bold uppercase mb-3 border-b border-black pb-1">
          {t('coverLetterBuilder.recipient')}
        </h3>
        <div className="grid gap-2">
          {(['company', 'hiring_manager', 'address'] as const).map((field) => (
            <input
              key={field}
              className={inputClass}
              placeholder={t(`coverLetterBuilder.fields.${field}`)}
              value={data.recipient[field]}
              onChange={(e) => updateRecipient(field, e.target.value)}
            />
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-mono text-xs font-bold uppercase mb-3 border-b border-black pb-1">
          {t('coverLetterBuilder.template')}
        </h3>
        <div className="grid gap-2">
          {COVER_LETTER_TEMPLATE_OPTIONS.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => updateFormatting({ template: tpl.id })}
              className={cn(
                'text-left p-3 border-2 border-black font-mono text-xs',
                data.formatting.template === tpl.id
                  ? 'bg-black text-white'
                  : 'bg-white hover:bg-[#F5F5F0]'
              )}
            >
              <span className="font-bold block">{tpl.name}</span>
              <span className="opacity-80">{tpl.description}</span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-mono text-xs font-bold uppercase mb-3 border-b border-black pb-1">
          {t('coverLetterBuilder.formatting')}
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <label className="font-mono text-[10px] uppercase">
            {t('coverLetterBuilder.pageSize')}
            <select
              className={cn(inputClass, 'mt-1')}
              value={data.formatting.page_size}
              onChange={(e) =>
                updateFormatting({
                  page_size: e.target.value as CoverLetterFormatting['page_size'],
                })
              }
            >
              <option value="A4">A4</option>
              <option value="LETTER">Letter</option>
            </select>
          </label>
          <label className="font-mono text-[10px] uppercase flex items-end gap-2 pb-2">
            <input
              type="checkbox"
              checked={data.formatting.compact_mode}
              onChange={(e) => updateFormatting({ compact_mode: e.target.checked })}
            />
            {t('coverLetterBuilder.compactMode')}
          </label>
        </div>
      </section>

      {data.sections
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((section) => (
          <SectionEditor
            key={section.id}
            section={section}
            inputClass={inputClass}
            onUpdate={(content) => updateSection(section.id, content)}
            regenOpen={regenSectionId === section.id}
            onRegenOpen={() => setRegenSectionId(section.id)}
            onRegenClose={() => {
              setRegenSectionId(null);
              setRegenInstruction('');
            }}
            regenInstruction={regenInstruction}
            onRegenInstructionChange={setRegenInstruction}
            onRegen={() => handleRegen(section.id)}
            isRegenerating={isRegenerating === section.id}
          />
        ))}
    </div>
  );
}

function SectionEditor({
  section,
  inputClass,
  onUpdate,
  regenOpen,
  onRegenOpen,
  onRegenClose,
  regenInstruction,
  onRegenInstructionChange,
  onRegen,
  isRegenerating,
}: {
  section: CoverLetterSection;
  inputClass: string;
  onUpdate: (content: string) => void;
  regenOpen: boolean;
  onRegenOpen: () => void;
  onRegenClose: () => void;
  regenInstruction: string;
  onRegenInstructionChange: (v: string) => void;
  onRegen: () => void;
  isRegenerating: boolean;
}) {
  const { t } = useTranslations();

  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-mono text-xs font-bold uppercase">
          {t(`coverLetter.sections.${section.type}`)}
        </h3>
        <button
          type="button"
          onClick={onRegenOpen}
          className="font-mono text-[10px] uppercase underline"
        >
          {t('coverLetterBuilder.regenerate')}
        </button>
      </div>
      <textarea
        value={section.content}
        onChange={(e) => onUpdate(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.stopPropagation();
        }}
        className={cn(inputClass, 'min-h-[100px] resize-y')}
      />
      {regenOpen && (
        <div className="mt-2 p-3 border-2 border-black bg-[#F5F5F0] space-y-2">
          <textarea
            value={regenInstruction}
            onChange={(e) => onRegenInstructionChange(e.target.value)}
            placeholder={t('coverLetterBuilder.regenPlaceholder')}
            className={cn(inputClass, 'min-h-[60px]')}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onRegen}
              disabled={isRegenerating}
              className="font-mono text-xs px-3 py-1 bg-black text-white"
            >
              {isRegenerating ? t('common.generating') : t('common.apply')}
            </button>
            <button type="button" onClick={onRegenClose} className="font-mono text-xs underline">
              {t('common.cancel')}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
