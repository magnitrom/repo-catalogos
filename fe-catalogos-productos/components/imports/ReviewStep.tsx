'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { Icon } from '@/components/ui/atoms/Icon';
import { Alert } from '@/components/ui/molecules/Alert';
import { IMPORT_FIELDS } from '@/core/imports/domain/import-field';
import type { ColumnMapping } from '@/core/imports/domain/import-field';
import { misalignedRows } from '@/core/imports/domain/import-file';
import type { ImportFile } from '@/core/imports/domain/import-file';
import { formatCount, useFileSize } from './ImportBits';

const POLICY = ['evaluate', 'precedence', 'existing', 'rejected'] as const;

/** Paso 3: lo que se va a enviar y qué hará la API con cada fila. */
export function ReviewStep({ file, mapping }: { file: ImportFile; mapping: ColumnMapping }) {
  const t = useTranslations('imports.upload');
  const id = useId();
  const fileSize = useFileSize();
  const mappedCount = IMPORT_FIELDS.filter((f) => mapping[f.key] !== null).length;
  const misaligned = misalignedRows(file).length;

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section
        aria-labelledby={`${id}-recap`}
        className="rounded-panel border border-line bg-surface p-5"
      >
        <h2 id={`${id}-recap`} className="text-[17px] font-bold">
          {t('reviewTitle')}
        </h2>
        <dl className="mt-4 grid gap-4 text-sm">
          <div>
            <dt className="text-muted">{t('reviewFile')}</dt>
            <dd className="mt-0.5 font-[650] break-all">{file.name}</dd>
            <dd className="text-muted">{fileSize(file.size)}</dd>
          </div>
          <div>
            <dt className="text-muted">{t('reviewRows')}</dt>
            <dd className="mt-0.5 text-[28px] leading-8 font-bold tabular-nums">
              {formatCount(file.rows.length)}
            </dd>
          </div>
          <div>
            <dt className="text-muted">{t('reviewMapping')}</dt>
            <dd className="mt-0.5 font-[650]">
              {t('reviewMappingValue', { mapped: mappedCount, total: IMPORT_FIELDS.length })}
            </dd>
          </div>
        </dl>
        {misaligned > 0 && (
          <div className="mt-4">
            <Alert
              tone="warn"
              title={t('misalignedTitle', { count: misaligned, columns: file.headers.length })}
            />
          </div>
        )}
      </section>

      <section aria-labelledby={`${id}-policy`} className="rounded-panel bg-ink p-5 text-white">
        <h2 id={`${id}-policy`} className="text-[17px] font-bold">
          {t('policyTitle')}
        </h2>
        <ul className="mt-4 grid gap-3.5">
          {POLICY.map((item) => (
            <li key={item} className="flex gap-3 text-[14.5px] leading-[21px] text-white/85">
              <Icon name="check" className="mt-0.5 text-signal" />
              {t(`policy.${item}`)}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
