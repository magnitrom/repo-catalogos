import type { ReactNode } from 'react';
import { cx } from '@/common/utils';

interface TooltipProps {
  /** Texto corto de la acción; el control conserva su propio `aria-label`. */
  label: string;
  children: ReactNode;
  /** `top` (por defecto) sobre el control; `right` a su derecha, para la barra lateral contraída. */
  side?: 'top' | 'right';
  /** Con `side="top"`: `end` alinea el globo al borde derecho, para controles al final de una fila. */
  align?: 'center' | 'end';
  /** Clases del contenedor, por ejemplo `flex w-full` cuando el control ocupa todo el ancho. */
  className?: string;
  /** `false` lo apaga sin cambiar la estructura (por ejemplo, con la barra lateral expandida). */
  enabled?: boolean;
}

/**
 * Etiqueta flotante de un control de solo icono. Aparece al pasar el cursor (con una pausa breve,
 * para no encenderse al cruzar la tabla) y al llegar con el teclado. Es decorativa para el lector
 * de pantalla, que ya oye el `aria-label` del control: por eso reemplaza al `title` nativo, que
 * mostraría un segundo globo.
 */
export function Tooltip({
  label,
  children,
  side = 'top',
  align = 'center',
  className,
  enabled = true,
}: TooltipProps) {
  return (
    <span className={cx('group/tip relative inline-flex', className)}>
      {children}
      {enabled && (
        <span
          aria-hidden="true"
          className={cx(
            'pointer-events-none absolute z-40 rounded-tag bg-ink px-2 py-1 text-[12.5px] leading-4 font-semibold whitespace-nowrap text-white opacity-0 shadow-float transition-opacity duration-150',
            'group-hover/tip:opacity-100 group-hover/tip:delay-300 group-has-[:focus-visible]/tip:opacity-100 group-has-[:focus-visible]/tip:delay-0',
            side === 'right'
              ? 'top-1/2 left-[calc(100%+10px)] -translate-y-1/2'
              : cx(
                  'bottom-[calc(100%+6px)]',
                  align === 'center' ? 'left-1/2 -translate-x-1/2' : 'right-0',
                ),
          )}
        >
          {label}
        </span>
      )}
    </span>
  );
}
