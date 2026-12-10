import { useTranslations } from 'next-intl';
import { cx } from '@/common/utils';

const BARS: [number, number][] = [
  [5, 2],
  [9, 1],
  [12, 3],
  [17, 1],
  [20, 2],
  [24, 1],
  [27, 2],
];

/** Marca: mini código de barras sobre el riel amarillo. `inverted` para fondos tinta. */
export function BrandMark({ size = 30, inverted = false }: { size?: number; inverted?: boolean }) {
  const [bg, fg] = inverted ? ['fill-white', 'fill-ink'] : ['fill-ink', 'fill-white'];
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden="true" className="shrink-0">
      <rect width="34" height="34" rx="7" className={bg} />
      {BARS.map(([x, w]) => (
        <rect key={x} x={x} y="6" width={w} height="16" className={fg} />
      ))}
      <rect x="5" y="25" width="24" height="3" rx="1" className="fill-signal" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  const t = useTranslations('app');
  return <span className={cx('type-wordmark', className)}>{t('name')}</span>;
}

/** Inicial del usuario en un círculo. */
export function Avatar({ name, inverted = false }: { name: string; inverted?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        'grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold',
        inverted ? 'bg-white text-ink' : 'bg-ink text-white',
      )}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

/** Bloque gris de carga; reserva el espacio del contenido para no mover la pantalla. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-skeleton
      className={cx('block h-3 rounded-[3px] bg-line/70', className)}
    />
  );
}
