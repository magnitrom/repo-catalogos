'use client';

import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import type { DragEvent } from 'react';
import { cx } from '@/common/utils';
import { Button } from '@/components/ui/atoms/Button';
import { Icon } from '@/components/ui/atoms/Icon';
import { Spinner } from '@/components/ui/atoms/Spinner';
import { Alert } from '@/components/ui/molecules/Alert';
import { IMPORT_FIELDS } from '@/core/imports/domain/import-field';
import { ImportLimits, misalignedRows } from '@/core/imports/domain/import-file';
import type { ImportFile, ImportFileProblem } from '@/core/imports/domain/import-file';
import { formatCount, useFileSize } from './ImportBits';

export type FileProblem = ImportFileProblem | 'unreadable';

interface Props {
  file: ImportFile | null;
  problem: FileProblem | null;
  reading: boolean;
  onPick: (file: File) => void;
  onClear: () => void;
}

const MAX_LISTED_LINES = 6;

/** Paso 1: elegir el CSV (arrastrar o buscar) y ver el formato de referencia. */
export function FileStep({ file, problem, reading, onPick, onClear }: Props) {
  const t = useTranslations('imports');
  const fileSize = useFileSize();
  const inputId = useId();
  const [dragging, setDragging] = useState(false);
  const limits = {
    size: fileSize(ImportLimits.MaxFileBytes),
    rows: formatCount(ImportLimits.MaxRows),
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files[0];
    if (dropped) onPick(dropped);
  };

  const misaligned = file ? misalignedRows(file) : [];
  const listed =
    misaligned.slice(0, MAX_LISTED_LINES).join(', ') +
    (misaligned.length > MAX_LISTED_LINES ? '…' : '');

  return (
    <div className="grid grid-cols-1 gap-6">
      {file ? (
        <div className="flex animate-reveal flex-wrap items-center gap-x-4 gap-y-3 rounded-panel border border-line bg-surface p-4">
          <span className="grid size-11 place-items-center rounded-control bg-signal-soft">
            <Icon name="file" className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-[650]">{file.name}</p>
            <p className="text-sm text-muted tabular-nums">
              {t('upload.fileMeta', {
                size: fileSize(file.size),
                rows: file.rows.length,
                columns: file.headers.length,
              })}
            </p>
            <p className="text-sm text-muted">
              {t(`upload.delimiter.${file.delimiter === ';' ? 'semicolon' : 'comma'}`)}
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={onClear}>
            <Icon name="refresh" />
            {t('upload.change')}
          </Button>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cx(
            'grid min-h-56 cursor-pointer place-items-center rounded-panel border-2 border-dashed p-6 text-center transition-colors duration-150',
            'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink',
            dragging
              ? 'border-ink bg-signal-soft'
              : 'border-line-strong bg-surface hover:border-ink hover:bg-surface-2',
          )}
        >
          <input
            id={inputId}
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            disabled={reading}
            onChange={(e) => {
              const picked = e.target.files?.[0];
              if (picked) onPick(picked);
              e.target.value = '';
            }}
          />
          {reading ? (
            <span className="grid justify-items-center gap-3 text-muted">
              <Spinner />
              {t('upload.reading')}
            </span>
          ) : (
            <span className="grid justify-items-center gap-1.5">
              <span
                className={cx(
                  'mb-2 grid size-12 place-items-center rounded-full transition-colors duration-150',
                  dragging ? 'bg-ink text-signal' : 'bg-paper text-ink',
                )}
              >
                <Icon name="upload" className="size-6" />
              </span>
              <span className="text-[17px] font-bold">
                {dragging ? t('upload.dropActive') : t('upload.drop')}
              </span>
              {!dragging && (
                <span className="text-sm text-muted">
                  {t('upload.dropOr')}{' '}
                  <span className="font-[650] text-ink underline underline-offset-2">
                    {t('upload.choose')}
                  </span>
                </span>
              )}
              <span className="mt-2 max-w-md text-[13px] text-muted">
                {t('upload.dropHelp', limits)}
              </span>
            </span>
          )}
        </label>
      )}

      {problem && <Alert tone="danger">{t(`upload.problem.${problem}`, limits)}</Alert>}
      {misaligned.length > 0 && file && (
        <Alert
          tone="warn"
          title={t('upload.misalignedTitle', {
            count: misaligned.length,
            columns: file.headers.length,
          })}
        >
          {t('upload.misalignedBody', { count: misaligned.length, lines: listed })}
        </Alert>
      )}

      <section aria-labelledby={`${inputId}-format`}>
        <h2 id={`${inputId}-format`} className="text-[17px] font-bold">
          {t('upload.formatTitle')}
        </h2>
        <p className="mt-1 text-sm text-muted">{t('upload.formatLede')}</p>
        <div className="mt-3 overflow-x-auto rounded-panel border border-line bg-surface">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="bg-surface-2 text-left text-[13px] text-muted">
                <th scope="col" className="px-3.5 py-2.5 font-[650]">
                  {t('upload.formatColumns.column')}
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-[650]">
                  {t('upload.formatColumns.field')}
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-[650]">
                  {t('upload.formatColumns.rule')}
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-[650]">
                  {t('upload.formatColumns.example')}
                </th>
              </tr>
            </thead>
            <tbody>
              {IMPORT_FIELDS.map((f) => (
                <tr key={f.key} className="border-t border-line align-top">
                  <td className="px-3.5 py-2.5">
                    <code className="font-[650] text-ink">{f.header}</code>
                    <span
                      className={cx(
                        'mt-1 block text-[12px]',
                        f.required ? 'font-[650] text-ink-2' : 'text-muted',
                      )}
                    >
                      {f.required ? t('upload.required') : t('upload.optional')}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5">{t(`fields.${f.key}`)}</td>
                  <td className="px-3.5 py-2.5 text-ink-2">{t(`fieldRules.${f.key}`)}</td>
                  <td className="max-w-56 truncate px-3.5 py-2.5 text-muted">{f.example}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
