import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Icon } from '../atoms/Icon';

interface FieldProps {
  id: string;
  label: string;
  optional?: boolean;
  /** Texto a la derecha de la etiqueta, por ejemplo un contador. */
  aside?: ReactNode;
  help?: string;
  error?: string;
  children: ReactNode;
}

/**
 * Etiqueta visible, ayuda y error debajo del campo. El control debe usar `id`, y
 * `aria-describedby={describedBy(id, …)}` para que el lector de pantalla lea el error.
 */
export function Field({ id, label, optional, aside, help, error, children }: FieldProps) {
  const t = useTranslations('common');
  return (
    <div className="grid content-start gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-[650]">
          {label} {optional && <span className="font-normal text-muted">{t('optional')}</span>}
        </label>
        {aside && <span className="text-[13px] text-muted tabular-nums">{aside}</span>}
      </div>
      {children}
      {error ? (
        <p
          id={`${id}-error`}
          className="flex animate-reveal items-start gap-1.5 text-[13.5px] leading-[19px] font-[550] text-danger"
        >
          <Icon name="alert" className="mt-0.5 size-4" />
          {error}
        </p>
      ) : (
        help && (
          <p id={`${id}-help`} className="text-[13px] leading-[18px] text-muted">
            {help}
          </p>
        )
      )}
    </div>
  );
}

/** Ids que describen el campo según tenga error o ayuda. */
export function describedBy(id: string, error?: string, help?: string): string | undefined {
  if (error) return `${id}-error`;
  if (help) return `${id}-help`;
  return undefined;
}
