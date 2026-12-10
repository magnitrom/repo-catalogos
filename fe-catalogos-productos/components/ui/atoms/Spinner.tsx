import { cx } from '@/common/utils';

/** Aro de carga: pista tenue y arco de señal. Decorativo; el texto lo anuncia quien lo usa. */
export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        'spinner block size-7 rounded-full border-[3px] border-white/20 border-t-signal',
        className,
      )}
    />
  );
}
