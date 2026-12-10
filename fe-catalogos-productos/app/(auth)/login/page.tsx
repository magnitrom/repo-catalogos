import { useTranslations } from 'next-intl';
import { Suspense } from 'react';
import { pageMetadata } from '@/common/i18n/metadata';
import { LoginForm } from '@/components/auth/LoginForm';
import { BrandMark, Wordmark } from '@/components/ui/atoms/Brand';

export const generateMetadata = pageMetadata('login');

export default function LoginPage() {
  const t = useTranslations('auth');
  return (
    <>
      <div className="flex items-center gap-3">
        <BrandMark size={34} />
        <Wordmark className="text-[28px] sm:text-[32px]" />
      </div>
      <p className="mt-2 mb-6 text-muted">{t('tagline')}</p>
      <Suspense
        fallback={
          <div className="h-[420px] rounded-panel border border-line border-t-[6px] border-t-signal bg-surface" />
        }
      >
        <LoginForm />
      </Suspense>
      <p className="mt-4 text-center text-sm text-muted">{t('forgotPassword')}</p>
    </>
  );
}
