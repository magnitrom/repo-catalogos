import type { Permission, Role } from '@/lib/contracts/types';
import { groupUpc } from '@/lib/format/upc';
import { cx } from '@/lib/format/class-names';

const AISLE_COLORS: Record<string, string> = {
  BEB: 'bg-aisle-beb',
  LAC: 'bg-aisle-lac',
  SNK: 'bg-aisle-snk',
  LIM: 'bg-aisle-lim',
  PAN: 'bg-aisle-pan',
};

/** Color de pasillo de una categoría; las desconocidas usan el neutro. */
export function aisleColor(categoryCode: string): string {
  return AISLE_COLORS[categoryCode] ?? 'bg-aisle-none';
}

/** Chip de pasillo: el color acompaña al código, nunca lo reemplaza. */
export function AisleChip({ code }: { code: string }) {
  return (
    <span className="inline-flex h-[26px] items-center gap-[7px] whitespace-nowrap rounded-tag border border-line bg-surface pr-[9px] pl-2 text-[13px] font-[650] tracking-[0.02em]">
      <span aria-hidden="true" className={cx('size-2 rounded-[2px]', aisleColor(code))} />
      {code}
    </span>
  );
}

const ROLE_LABEL: Record<Role, string> = { admin: 'Administrador', manager: 'Manager' };

export function RoleBadge({ role }: { role: Role }) {
  return (
    <span
      className={cx(
        'inline-flex h-6 items-center whitespace-nowrap rounded-full px-[9px] text-[12.5px] font-[650]',
        role === 'admin' ? 'bg-ink text-white' : 'border border-ink text-ink',
      )}
    >
      {ROLE_LABEL[role]}
    </span>
  );
}

export function PermissionChip({ permission }: { permission: Permission }) {
  return (
    <span className="inline-flex h-6 items-center whitespace-nowrap rounded-tag border border-line bg-surface-2 px-2 text-[12.5px] text-ink-2">
      {permission}
    </span>
  );
}

/** Código UPC agrupado 1-5-5-1 con cifras de ancho fijo. */
export function UpcCode({ value, className }: { value: string; className?: string }) {
  return <span className={cx('upc', className)}>{groupUpc(value)}</span>;
}

/** Descripción del producto; la vacía se muestra como tal, sin inventar texto (ADR-017). */
export function ProductName({ description }: { description: string | null }) {
  return description ? (
    <>{description}</>
  ) : (
    <span className="italic text-muted">Sin descripción</span>
  );
}
