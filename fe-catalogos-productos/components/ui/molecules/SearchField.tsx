'use client';

import { useTranslations } from 'next-intl';
import { useId, useRef } from 'react';
import { cx } from '@/common/utils';
import { Icon } from '../atoms/Icon';
import { Tooltip } from '../atoms/Tooltip';

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** Nombre accesible del campo, por ejemplo «Buscar productos». */
  label: string;
  /** Ejemplo de lo que se puede escribir; no reemplaza a `label`. */
  placeholder?: string;
  className?: string;
}

/**
 * Buscador rápido de una tabla. Filtra mientras se escribe (la espera entre teclas la pone quien
 * pide los datos); Escape lo vacía y la «×» también.
 */
export function SearchField({ value, onChange, label, placeholder, className }: SearchFieldProps) {
  const t = useTranslations('table');
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className={cx('relative', className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Icon
        name="search"
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
      />
      <input
        ref={ref}
        id={id}
        type="search"
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && value) {
            e.preventDefault();
            onChange('');
          }
        }}
        className={cx(
          'h-11 w-full rounded-control border border-line-strong bg-surface pr-10 pl-9 text-base text-ink',
          'transition-[border-color] duration-150 placeholder:text-muted focus-ring focus-visible:border-ink',
          '[&::-webkit-search-cancel-button]:appearance-none',
        )}
      />
      {value && (
        <span className="absolute top-1/2 right-1 -translate-y-1/2">
          <Tooltip label={t('clearSearch')} align="end">
            <button
              type="button"
              aria-label={t('clearSearch')}
              onClick={() => {
                onChange('');
                ref.current?.focus();
              }}
              className="focus-ring grid size-8 place-items-center rounded-control text-muted transition-colors duration-150 hover:bg-surface-2 hover:text-ink"
            >
              <Icon name="x" className="size-4" />
            </button>
          </Tooltip>
        </span>
      )}
    </div>
  );
}
