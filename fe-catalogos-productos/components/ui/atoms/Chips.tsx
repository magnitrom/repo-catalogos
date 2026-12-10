import { useTranslations } from 'next-intl';
import { AISLE_COLORS, AISLE_COLOR_FALLBACK } from '@/common/constants';
import { SystemRole } from '@/common/enums';
import type { Permission } from '@/common/enums';
import { cx, groupUpc } from '@/common/utils';

/** Color de pasillo de una categoría; las desconocidas usan el neutro. */
export function aisleColor(categoryCode: string): string {
  return AISLE_COLORS[categoryCode] ?? AISLE_COLOR_FALLBACK;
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

const isSystemRole = (role: string): role is SystemRole =>
  (Object.values(SystemRole) as string[]).includes(role);

/**
 * Rol de un usuario. Los del sistema tienen nombre traducido; para un rol propio se pasa `name`
 * (el que devuelve `GET /roles`) o se muestra su código.
 */
export function RoleBadge({ role, name }: { role: string; name?: string }) {
  const t = useTranslations('roleNames');
  const label = name ?? (isSystemRole(role) ? t(role) : role);
  return (
    <span
      className={cx(
        'inline-flex h-6 items-center whitespace-nowrap rounded-full px-[9px] text-[12.5px] font-[650]',
        role === SystemRole.Admin ? 'bg-ink text-white' : 'border border-ink text-ink',
      )}
    >
      {label}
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
  const t = useTranslations('products');
  return description ? (
    <>{description}</>
  ) : (
    <span className="italic text-muted">{t('noDescription')}</span>
  );
}
