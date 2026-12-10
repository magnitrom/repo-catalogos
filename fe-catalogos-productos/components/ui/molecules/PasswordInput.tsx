'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { ComponentProps } from 'react';
import { cx } from '@/common/utils';
import { Button } from '../atoms/Button';
import { Input } from '../atoms/Input';

/** Contraseña con «Mostrar / Ocultar» para revisar lo escrito antes de enviar. */
export function PasswordInput({ className, ...props }: Omit<ComponentProps<'input'>, 'type'>) {
  const t = useTranslations('auth');
  const [visible, setVisible] = useState(false);
  return (
    <span className="relative block">
      <Input type={visible ? 'text' : 'password'} className={cx('pr-24', className)} {...props} />
      <Button
        variant="ghost"
        size="sm"
        className="absolute top-1 right-1"
        aria-pressed={visible}
        onClick={() => setVisible((v) => !v)}
      >
        {visible ? t('hidePassword') : t('showPassword')}
      </Button>
    </span>
  );
}
