'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/atoms/Button';
import { Icon } from '@/components/ui/atoms/Icon';
import { Alert } from '@/components/ui/molecules/Alert';
import { Dialog } from '@/components/ui/organisms/Dialog';
import type { TemporaryPassword } from '@/core/users/domain/managed-user';

/**
 * Contraseña temporal recién generada (alta o restablecimiento). Se muestra una sola vez y el
 * Front no la guarda: al cerrar, desaparece.
 */
export function TempPasswordDialog({
  temp,
  onClose,
}: {
  temp: TemporaryPassword;
  onClose: () => void;
}) {
  const t = useTranslations();
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(temp.temporaryPassword);
    setCopied(true);
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('users.tempTitle')}
      footer={<Button onClick={onClose}>{t('common.done')}</Button>}
    >
      <p className="text-[15px] text-ink-2">
        {t.rich('users.tempBody', {
          username: temp.username,
          b: (chunks) => <b className="break-all">{chunks}</b>,
        })}
      </p>
      <div className="flex items-center justify-between gap-3 rounded-control border border-line-strong py-2.5 pr-2.5 pl-4">
        <code className="text-xl font-[650] tracking-[0.06em] break-all [font-variant-numeric:tabular-nums_slashed-zero]">
          {temp.temporaryPassword}
        </code>
        <Button variant="secondary" size="sm" autoFocus onClick={copy}>
          <Icon name={copied ? 'check' : 'copy'} />
          {copied ? t('common.copied') : t('common.copy')}
        </Button>
      </div>
      <Alert tone="warn">{t('users.tempWarning')}</Alert>
    </Dialog>
  );
}
