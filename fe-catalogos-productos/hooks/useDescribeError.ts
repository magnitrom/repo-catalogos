'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { isApiError } from '@/core/shared/domain/api-error';

export interface ErrorDescription {
  message: string;
  requestId?: string;
}

/**
 * Mensaje y código de seguimiento de cualquier error. Los de la API se muestran tal cual (vienen en
 * español); los demás son un fallo de conexión.
 */
export function useDescribeError() {
  const t = useTranslations('errors');
  return useCallback(
    (error: unknown): ErrorDescription =>
      isApiError(error)
        ? { message: error.message, requestId: error.requestId || undefined }
        : { message: t('network') },
    [t],
  );
}
