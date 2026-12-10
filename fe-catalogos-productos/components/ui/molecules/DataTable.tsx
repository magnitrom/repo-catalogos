'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';
import type { ReactNode } from 'react';
import { PAGE_SIZE_OPTIONS } from '@/common/constants';
import { SortDirection } from '@/common/enums';
import { cx } from '@/common/utils';
import { pageCount, pageWindow } from '@/core/shared/domain/table-query';
import type { Page, SortState } from '@/core/shared/domain/table-query';
import { Button } from '../atoms/Button';
import { Icon } from '../atoms/Icon';
import { Select } from '../atoms/Input';
import { Tooltip } from '../atoms/Tooltip';

const ARIA_SORT = { [SortDirection.Asc]: 'ascending', [SortDirection.Desc]: 'descending' } as const;

/** Encabezado de columna sin orden (acciones). */
export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <th scope="col" className={cx('px-3.5 py-2.5 font-[650] whitespace-nowrap', className)}>
      {children}
    </th>
  );
}

interface SortableThProps<K extends string> {
  label: string;
  sortKey: K;
  sort: SortState<K> | null;
  onSort: (key: K) => void;
  className?: string;
}

/**
 * Encabezado que ordena al hacer clic: ascendente, descendente y vuelta al orden de la API. El
 * sentido actual lo anuncia `aria-sort` en la celda; la flecha lo muestra.
 */
export function SortableTh<K extends string>({
  label,
  sortKey,
  sort,
  onSort,
  className,
}: SortableThProps<K>) {
  const direction = sort?.key === sortKey ? sort.direction : null;
  return (
    <th
      scope="col"
      aria-sort={direction ? ARIA_SORT[direction] : undefined}
      className={cx('px-2 py-1.5 font-[650] whitespace-nowrap', className)}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cx(
          'group focus-ring inline-flex h-8 items-center gap-1.5 rounded-control px-1.5 transition-colors duration-150 hover:bg-line/60 hover:text-ink',
          direction && 'text-ink',
        )}
      >
        {label}
        <Icon
          name={
            direction === SortDirection.Asc
              ? 'arrowUp'
              : direction === SortDirection.Desc
                ? 'arrowDown'
                : 'sortable'
          }
          className={cx(
            'size-3.5 transition-colors duration-150',
            direction ? 'text-ink' : 'text-line-strong group-hover:text-muted',
          )}
        />
      </button>
    </th>
  );
}

interface SortPickerProps<K extends string> {
  /** Columnas ordenables con su nombre visible. */
  options: readonly { key: K; label: string }[];
  sort: SortState<K> | null;
  onChange: (sort: SortState<K> | null) => void;
  className?: string;
}

/** En pantallas sin encabezados de tabla (tarjetas), el orden se elige aquí. */
export function SortPicker<K extends string>({
  options,
  sort,
  onChange,
  className,
}: SortPickerProps<K>) {
  const t = useTranslations('table');
  const id = useId();
  const descending = sort?.direction === SortDirection.Desc;
  const flipLabel = descending ? t('switchToAsc') : t('switchToDesc');
  return (
    <div className={cx('flex items-center gap-2', className)}>
      <label htmlFor={id} className="text-sm whitespace-nowrap text-muted">
        {t('sortBy')}
      </label>
      <div className="w-48">
        <Select
          id={id}
          value={sort?.key ?? ''}
          onChange={(e) => {
            const key = e.target.value as K | '';
            onChange(key ? { key, direction: sort?.direction ?? SortDirection.Asc } : null);
          }}
        >
          <option value="">{t('sortDefault')}</option>
          {options.map((option) => (
            <option key={option.key} value={option.key}>
              {option.label}
            </option>
          ))}
        </Select>
      </div>
      <Tooltip label={flipLabel} align="end">
        <Button
          variant="secondary"
          iconOnly
          disabled={!sort}
          aria-label={flipLabel}
          onClick={() =>
            sort &&
            onChange({
              key: sort.key,
              direction: descending ? SortDirection.Asc : SortDirection.Desc,
            })
          }
        >
          <Icon name={descending ? 'arrowDown' : 'arrowUp'} />
        </Button>
      </Tooltip>
    </div>
  );
}

interface PaginationProps {
  page: Page<unknown>;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
}

/**
 * Pie de tabla: rango visible, filas por página y navegación. En pantallas estrechas los números
 * se reemplazan por «Página N de M» para que todo quepa en una línea.
 */
export function Pagination({ page, onPage, onPageSize }: PaginationProps) {
  const t = useTranslations('table');
  const sizeId = useId();
  const count = pageCount(page);
  const from = page.total === 0 ? 0 : (page.page - 1) * page.pageSize + 1;
  const to = Math.min(page.total, page.page * page.pageSize);

  return (
    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm">
      <p className="text-muted tabular-nums" aria-live="polite">
        {t('range', { from, to, total: page.total })}
      </p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <div className="flex items-center gap-2">
          <label htmlFor={sizeId} className="whitespace-nowrap text-muted">
            {t('pageSize')}
          </label>
          <div className="w-[84px]">
            <Select
              id={sizeId}
              value={page.pageSize}
              onChange={(e) => onPageSize(Number(e.target.value))}
              className="tabular-nums"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <nav aria-label={t('pagination')} className="flex items-center gap-1">
          <Tooltip label={t('previous')}>
            <Button
              variant="secondary"
              iconOnly
              aria-label={t('previous')}
              disabled={page.page <= 1}
              onClick={() => onPage(page.page - 1)}
            >
              <Icon name="chevronLeft" />
            </Button>
          </Tooltip>
          <ol className="hidden items-center gap-1 sm:flex">
            {pageWindow(page.page, count).map((n, i) =>
              n === null ? (
                <li key={`gap-${i}`} aria-hidden="true" className="w-6 text-center text-muted">
                  …
                </li>
              ) : (
                <li key={n}>
                  <button
                    type="button"
                    aria-label={t('page', { page: n })}
                    aria-current={n === page.page ? 'page' : undefined}
                    onClick={() => onPage(n)}
                    className={cx(
                      'focus-ring h-11 min-w-11 rounded-control px-2 font-[650] tabular-nums transition-colors duration-150',
                      n === page.page
                        ? 'bg-ink text-white'
                        : 'text-ink-2 hover:bg-surface hover:text-ink hover:shadow-[inset_0_0_0_1px_var(--color-line-strong)]',
                    )}
                  >
                    {n}
                  </button>
                </li>
              ),
            )}
          </ol>
          <span className="px-2 whitespace-nowrap text-ink-2 tabular-nums sm:hidden">
            {t('pageOf', { page: page.page, count })}
          </span>
          <Tooltip label={t('next')} align="end">
            <Button
              variant="secondary"
              iconOnly
              aria-label={t('next')}
              disabled={page.page >= count}
              onClick={() => onPage(page.page + 1)}
            >
              <Icon name="chevron" />
            </Button>
          </Tooltip>
        </nav>
      </div>
    </div>
  );
}
