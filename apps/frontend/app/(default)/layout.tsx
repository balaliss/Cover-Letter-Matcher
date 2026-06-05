import { CoverLetterPreviewProvider } from '@/components/common/cover-letter-preview-context';
import { StatusCacheProvider } from '@/lib/context/status-cache';
import { LanguageProvider } from '@/lib/context/language-context';
import { LocalizedErrorBoundary } from '@/components/common/error-boundary';

export default function DefaultLayout({ children }: { children: React.ReactNode }) {
  return (
    <StatusCacheProvider>
      <LanguageProvider>
        <CoverLetterPreviewProvider>
          <LocalizedErrorBoundary>
            <main className="min-h-screen flex flex-col">{children}</main>
          </LocalizedErrorBoundary>
        </CoverLetterPreviewProvider>
      </LanguageProvider>
    </StatusCacheProvider>
  );
}
