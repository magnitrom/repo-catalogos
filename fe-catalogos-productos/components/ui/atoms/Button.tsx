import Link from 'next/link';
import type { ComponentProps } from 'react';
import { cx } from '@/common/utils';

/**
 * `row` y `rowDanger`: acciones de solo icono dentro de una fila. La fila ya se aclara al pasar el
 * cursor, así que el botón no puede usar ese mismo fondo: toma borde y fondo blanco, y `rowDanger`
 * se pone rojo para avisar antes del clic.
 */
type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'row' | 'rowDanger';
type Size = 'md' | 'sm';

interface Look {
  variant?: Variant;
  size?: Size;
  /** Solo icono: requiere `aria-label`. */
  iconOnly?: boolean;
  /** Acción destructiva secundaria: texto rojo sin fondo (solo con `secondary` o `ghost`). */
  destructive?: boolean;
  block?: boolean;
}

// Fondo con borde, texto y estado al pasar el cursor van por separado para que `destructive`
// no compita; el color del borde vive solo en SURFACE porque dos clases de color no se ordenan.
const SURFACE: Record<Variant, string> = {
  primary: 'border-transparent bg-ink',
  secondary: 'border-line-strong bg-surface',
  danger: 'border-transparent bg-danger',
  ghost: 'border-transparent bg-transparent',
  row: 'border-transparent bg-transparent',
  rowDanger: 'border-transparent bg-transparent',
};
const TEXT: Record<Variant, string> = {
  primary: 'text-white',
  secondary: 'text-ink',
  danger: 'text-white',
  ghost: 'text-ink',
  row: 'text-ink-2',
  rowDanger: 'text-ink-2',
};
const HOVER: Record<Variant, string> = {
  primary: 'hover:bg-ink-2',
  secondary: 'hover:border-ink',
  danger: 'hover:bg-danger-ink',
  ghost: 'hover:bg-surface-2',
  // `aria-expanded`: el botón que abrió un menú se queda marcado mientras el menú está abierto.
  row: 'hover:border-line-strong hover:bg-surface hover:text-ink aria-expanded:border-line-strong aria-expanded:bg-surface aria-expanded:text-ink',
  rowDanger: 'hover:border-danger-line hover:bg-danger-soft hover:text-danger',
};

/** Clases del botón, compartidas por `<Button>` y `<ButtonLink>`. */
export function buttonClasses({
  variant = 'primary',
  size = 'md',
  iconOnly,
  destructive,
  block,
}: Look): string {
  return cx(
    'focus-ring inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control border font-[650] transition-colors duration-150',
    'disabled:cursor-not-allowed disabled:opacity-55',
    SURFACE[variant],
    destructive
      ? 'text-danger hover:border-danger hover:bg-danger-soft'
      : cx(TEXT[variant], HOVER[variant]),
    size === 'md' ? 'h-11 text-[15px]' : 'h-9 text-sm',
    iconOnly ? (size === 'md' ? 'w-10' : 'w-9') : size === 'md' ? 'px-[18px]' : 'px-3',
    block && 'w-full',
  );
}

export function Button({
  variant,
  size,
  iconOnly,
  destructive,
  block,
  className,
  type = 'button',
  ...props
}: ComponentProps<'button'> & Look) {
  return (
    <button
      type={type}
      className={cx(buttonClasses({ variant, size, iconOnly, destructive, block }), className)}
      {...props}
    />
  );
}

/** Navegación con aspecto de botón. Nunca para escrituras (gobernanza 8). */
export function ButtonLink({
  variant,
  size,
  iconOnly,
  destructive,
  block,
  className,
  ...props
}: ComponentProps<typeof Link> & Look) {
  return (
    <Link
      className={cx(buttonClasses({ variant, size, iconOnly, destructive, block }), className)}
      {...props}
    />
  );
}
