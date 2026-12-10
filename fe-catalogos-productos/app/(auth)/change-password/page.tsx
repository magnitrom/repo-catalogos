import { pageMetadata } from '@/common/i18n/metadata';
import { ChangePasswordForm } from '@/components/auth/ChangePasswordForm';
import { BrandMark, Wordmark } from '@/components/ui/atoms/Brand';

export const generateMetadata = pageMetadata('changePassword');

export default function ChangePasswordPage() {
  return (
    <>
      <div className="mb-6 flex items-center gap-3">
        <BrandMark size={34} />
        <Wordmark className="text-[28px] sm:text-[32px]" />
      </div>
      <ChangePasswordForm />
    </>
  );
}
