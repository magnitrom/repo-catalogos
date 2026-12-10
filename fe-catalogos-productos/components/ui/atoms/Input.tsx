import type { ComponentProps } from 'react';
import { cx } from '@/common/utils';
import { Icon } from './Icon';

const CONTROL = cx(
  'h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-ink',
  'transition-[border-color] duration-150 placeholder:text-muted focus-ring focus-visible:border-ink',
  'disabled:bg-surface-2 disabled:text-muted read-only:border-line read-only:bg-surface-2',
  'aria-invalid:border-2 aria-invalid:border-danger aria-invalid:px-[11px]',
);

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cx(CONTROL, className)} {...props} />;
}

/** Selector nativo: accesible y con el teclado del sistema; la flecha es de la línea gráfica. */
export function Select({ className, ...props }: ComponentProps<'select'>) {
  return (
    <span className="relative block">
      <select className={cx(CONTROL, 'appearance-none pr-10', className)} {...props} />
      <Icon
        name="chevronDown"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
      />
    </span>
  );
}
