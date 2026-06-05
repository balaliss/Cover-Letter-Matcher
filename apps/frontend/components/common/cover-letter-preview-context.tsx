'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import type { CoverLetterData, GeneratePreviewResult } from '@/lib/types/cover-letter';

export interface PendingCoverLetterResult extends GeneratePreviewResult {
  promptId?: string;
}

interface CoverLetterPreviewContextValue {
  pendingResult: PendingCoverLetterResult | null;
  setPendingResult: (result: PendingCoverLetterResult | null) => void;
  confirmedData: CoverLetterData | null;
  setConfirmedData: (data: CoverLetterData | null) => void;
}

const CoverLetterPreviewContext = createContext<CoverLetterPreviewContextValue | null>(null);

export function CoverLetterPreviewProvider({ children }: { children: React.ReactNode }) {
  const [pendingResult, setPendingResultState] = useState<PendingCoverLetterResult | null>(null);
  const [confirmedData, setConfirmedDataState] = useState<CoverLetterData | null>(null);

  const setPendingResult = useCallback((result: PendingCoverLetterResult | null) => {
    setPendingResultState(result);
  }, []);

  const setConfirmedData = useCallback((data: CoverLetterData | null) => {
    setConfirmedDataState(data);
  }, []);

  return (
    <CoverLetterPreviewContext.Provider
      value={{ pendingResult, setPendingResult, confirmedData, setConfirmedData }}
    >
      {children}
    </CoverLetterPreviewContext.Provider>
  );
}

export function useCoverLetterPreview() {
  const ctx = useContext(CoverLetterPreviewContext);
  if (!ctx) {
    throw new Error('useCoverLetterPreview must be used within CoverLetterPreviewProvider');
  }
  return ctx;
}
