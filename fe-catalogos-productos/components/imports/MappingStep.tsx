'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { cx } from '@/common/utils';
import { Icon } from '@/components/ui/atoms/Icon';
import { Select } from '@/components/ui/atoms/Input';
import {
  IMPORT_FIELDS,
  isSuggested,
  mappedValue,
  mappingProblems,
  unusedColumns,
} from '@/core/imports/domain/import-field';
import type { ColumnMapping, ImportFieldKey } from '@/core/imports/domain/import-field';
import { ImportLimits } from '@/core/imports/domain/import-file';
import type { ImportFile } from '@/core/imports/domain/import-file';

interface Props {
  file: ImportFile;
  mapping: ColumnMapping;
  onChange: (mapping: ColumnMapping) => void;
}

const SAMPLE_VALUES = 3;

/** Una celda tal como viene; la vacía se marca, para que no parezca un error de lectura. */
function Cell({ value }: { value: string | null }) {
  const t = useTranslations('imports.upload');
  return value ? (
    <span className="whitespace-pre">{value}</span>
  ) : (
    <span className="italic text-muted">{t('emptySample')}</span>
  );
}

/**
 * Paso 2: qué columna del archivo llena cada campo. Se propone por el nombre de la columna y se
 * puede cambiar; abajo se ven las primeras filas leídas con ese mapeo.
 */
export function MappingStep({ file, mapping, onChange }: Props) {
  const t = useTranslations('imports');
  const id = useId();
  const problems = mappingProblems(mapping);
  const repeatedOf = (key: ImportFieldKey) => problems.repeated.find((r) => r.fields.includes(key));
  const unused = unusedColumns(file.headers, mapping);
  const preview = file.rows.slice(0, ImportLimits.PreviewRows);
  const mapped = IMPORT_FIELDS.filter((f) => mapping[f.key] !== null);
  const columnName = (index: number) => file.headers[index] || `#${index + 1}`;

  return (
    <div className="grid grid-cols-1 gap-7">
      <section aria-labelledby={`${id}-mapping`}>
        <h2 id={`${id}-mapping`} className="text-[17px] font-bold">
          {t('upload.mappingTitle')}
        </h2>
        <p className="mt-1 text-sm text-muted">{t('upload.mappingLede')}</p>

        <div className="mt-3 overflow-hidden rounded-panel border border-line bg-surface">
          <div className="hidden grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.2fr)] gap-4 bg-surface-2 px-4 py-2.5 text-[13px] font-[650] text-muted md:grid">
            <span>{t('upload.mappingColumns.field')}</span>
            <span>{t('upload.mappingColumns.column')}</span>
            <span>{t('upload.mappingColumns.sample')}</span>
          </div>
          <ul>
            {IMPORT_FIELDS.map((f) => {
              const selectId = `${id}-${f.key}`;
              const statusId = `${selectId}-status`;
              const column = mapping[f.key];
              const missing = problems.missing.includes(f.key);
              const repeated = repeatedOf(f.key);
              const invalid = missing || Boolean(repeated);
              const samples = file.rows
                .map((row) => mappedValue(row, mapping, f.key))
                .slice(0, SAMPLE_VALUES);
              return (
                <li
                  key={f.key}
                  className={cx(
                    'grid gap-x-4 gap-y-2 border-t border-line px-4 py-3 first:border-t-0 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.2fr)] md:first:border-t',
                    invalid && 'bg-danger-soft/40',
                  )}
                >
                  <div>
                    <label htmlFor={selectId} className="font-[650]">
                      {t(`fields.${f.key}`)}
                    </label>
                    <span className="ml-2 text-[12px] text-muted">
                      {f.required ? t('upload.required') : t('upload.optional')}
                    </span>
                    <p className="mt-0.5 text-[13px] text-muted">{t(`fieldRules.${f.key}`)}</p>
                  </div>
                  <div>
                    <Select
                      id={selectId}
                      value={column ?? ''}
                      aria-invalid={invalid || undefined}
                      aria-describedby={statusId}
                      onChange={(e) =>
                        onChange({
                          ...mapping,
                          [f.key]: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                    >
                      <option value="">{t('upload.notMapped')}</option>
                      {file.headers.map((header, index) => (
                        <option key={index} value={index}>
                          {columnName(index)}
                        </option>
                      ))}
                    </Select>
                    <p
                      id={statusId}
                      className={cx(
                        'mt-1.5 flex items-center gap-1.5 text-[13px]',
                        invalid ? 'font-[650] text-danger' : 'text-muted',
                      )}
                    >
                      {missing ? (
                        <>
                          <Icon name="alert" className="size-3.5" />
                          {t('upload.missingField')}
                        </>
                      ) : repeated ? (
                        <>
                          <Icon name="alert" className="size-3.5" />
                          {t('upload.repeatedColumn', {
                            column: columnName(repeated.column),
                            fields: repeated.fields
                              .filter((k) => k !== f.key)
                              .map((k) => t(`fields.${k}`))
                              .join(', '),
                          })}
                        </>
                      ) : column === null ? (
                        t('upload.notMapped')
                      ) : isSuggested(mapping, file.headers, f.key) ? (
                        <>
                          <Icon name="check" className="size-3.5 text-success" />
                          {t('upload.detected')}
                        </>
                      ) : (
                        t('upload.chosen')
                      )}
                    </p>
                  </div>
                  <ul
                    className="grid min-w-0 content-start gap-1 text-[13.5px]"
                    aria-label={t('upload.mappingColumns.sample')}
                  >
                    {column === null ? (
                      <li className="text-muted">—</li>
                    ) : (
                      samples.map((value, i) => (
                        <li
                          key={i}
                          className="min-w-0 truncate rounded-tag bg-surface-2 px-2 py-0.5 text-ink-2"
                        >
                          <Cell value={value} />
                        </li>
                      ))
                    )}
                  </ul>
                </li>
              );
            })}
          </ul>
        </div>

        {unused.length > 0 && (
          <p className="mt-3 text-sm text-muted">
            {t('upload.unusedColumns', {
              count: unused.length,
              names: unused.map((i) => `«${columnName(i)}»`).join(', '),
            })}
          </p>
        )}
      </section>

      <section aria-labelledby={`${id}-preview`}>
        <h2 id={`${id}-preview`} className="text-[17px] font-bold">
          {t('upload.previewTitle')}
        </h2>
        <div className="mt-3 overflow-x-auto rounded-panel border border-line bg-surface">
          <table className="w-full border-collapse text-[13.5px]">
            <thead>
              <tr className="bg-surface-2 text-left text-[13px] text-muted">
                <th scope="col" className="px-3 py-2.5 font-[650]">
                  {t('upload.previewLine')}
                </th>
                {mapped.map((f) => (
                  <th key={f.key} scope="col" className="px-3 py-2.5 font-[650] whitespace-nowrap">
                    {t(`fields.${f.key}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {preview.map((row, i) => (
                <tr key={i} className="border-t border-line">
                  <td className="px-3 py-2 text-muted tabular-nums">{i + 2}</td>
                  {mapped.map((f) => (
                    <td key={f.key} className="max-w-64 truncate px-3 py-2 whitespace-nowrap">
                      <Cell value={mappedValue(row, mapping, f.key)} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
