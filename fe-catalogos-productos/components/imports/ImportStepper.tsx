'use client';

import { useTranslations } from 'next-intl';
import { cx } from '@/common/utils';
import { Icon } from '@/components/ui/atoms/Icon';

export const IMPORT_STEPS = ['file', 'mapping', 'review'] as const;
export type ImportStep = (typeof IMPORT_STEPS)[number];

/**
 * Los pasos de la carga, numerados porque son una secuencia. Se puede volver a uno ya hecho; los
 * siguientes se abren con «Siguiente», que comprueba que el paso actual esté completo.
 */
export function ImportStepper({
  current,
  onStep,
}: {
  current: ImportStep;
  onStep: (step: ImportStep) => void;
}) {
  const t = useTranslations('imports.upload');
  const index = IMPORT_STEPS.indexOf(current);
  return (
    <nav aria-label={t('stepsLabel')} className="mb-6">
      <p className="mb-2 text-sm text-muted sm:hidden">
        {t('stepOf', { current: index + 1, total: IMPORT_STEPS.length })}
      </p>
      <ol className="flex items-center gap-2 sm:gap-3">
        {IMPORT_STEPS.map((step, i) => {
          const done = i < index;
          const active = i === index;
          const content = (
            <>
              <span
                aria-hidden="true"
                className={cx(
                  'grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-bold tabular-nums transition-colors duration-200',
                  active && 'bg-ink text-white',
                  done && 'bg-signal text-ink',
                  !active && !done && 'border border-line-strong text-muted',
                )}
              >
                {done ? <Icon name="check" className="size-3.5" /> : i + 1}
              </span>
              <span
                className={cx(
                  'text-sm font-[650] whitespace-nowrap',
                  active ? 'text-ink' : 'text-muted',
                  !active && 'max-sm:sr-only',
                )}
              >
                {t(`steps.${step}`)}
              </span>
            </>
          );
          return (
            <li key={step} className="flex min-w-0 items-center gap-2 sm:gap-3">
              {done ? (
                <button
                  type="button"
                  onClick={() => onStep(step)}
                  className="focus-ring flex items-center gap-2 rounded-control py-1 pr-1.5 transition-colors duration-150 hover:text-ink"
                >
                  {content}
                </button>
              ) : (
                <span
                  aria-current={active ? 'step' : undefined}
                  className="flex items-center gap-2 py-1"
                >
                  {content}
                </span>
              )}
              {i < IMPORT_STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cx('h-px w-6 sm:w-12', i < index ? 'bg-ink' : 'bg-line-strong')}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
