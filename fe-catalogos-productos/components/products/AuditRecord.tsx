import type { Product } from '@/lib/contracts/types';
import { formatUtc } from '@/lib/format/date';
import { cx } from '@/lib/format/class-names';

/**
 * Registro de alta y modificación. Lo fija la API; se muestra de solo lectura y nunca se envía
 * (ADR-014). `compact` es la variante punteada que va dentro del formulario.
 */
export function AuditRecord({ product, compact = false }: { product: Product; compact?: boolean }) {
  const items = [
    { label: 'Alta', at: product.dateAdded, by: product.addedBy },
    { label: 'Última modificación', at: product.updatedDate, by: product.modifiedBy },
  ];
  return (
    <dl
      className={cx(
        'grid sm:grid-cols-2',
        compact
          ? 'gap-4 rounded-control border border-dashed border-line-strong bg-surface-2 px-3.5 py-3 text-sm text-ink-2'
          : 'rounded-panel border border-line bg-surface',
      )}
    >
      {items.map((item, i) => (
        <div
          key={item.label}
          className={cx(
            !compact && 'px-5 py-4',
            !compact && i > 0 && 'border-t border-line sm:border-t-0 sm:border-l',
          )}
        >
          <dt className="text-[13px] font-semibold text-muted">{item.label}</dt>
          <dd className={cx('tabular-nums', !compact && 'mt-0.5 font-semibold')}>
            {formatUtc(item.at)} UTC
            {compact ? (
              ` por ${item.by}`
            ) : (
              <span className="block text-[13px] font-normal text-muted">por {item.by}</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
