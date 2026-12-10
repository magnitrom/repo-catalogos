'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { usePathname } from 'next/navigation';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';
import { AppRoute, isRouteActive } from '@/common/constants';
import { cx } from '@/common/utils';
import { useSession } from '@/lib/session/SessionProvider';
import { BrandMark, Wordmark } from '../atoms/Brand';
import { Icon } from '../atoms/Icon';
import { Tooltip } from '../atoms/Tooltip';
import { NAV_ITEMS } from './navigation';

/** Fila de la barra: el icono queda siempre en el mismo sitio, expandida o contraída. */
const ROW = cx(
  'group/row focus-ring-dark flex h-11 w-full items-center gap-3 overflow-hidden rounded-control px-[15px] text-[15px] font-semibold',
  'transition-[background-color,color] duration-150',
);
/**
 * Al pasar el cursor: fondo tenue, texto blanco y el icono se adelanta 2 px. Sin la marca amarilla,
 * que es solo del enlace activo: así nunca se confunde dónde se está con dónde está el cursor.
 */
const ROW_IDLE = 'text-white/70 hover:bg-white/[0.07] hover:text-white active:bg-white/[0.12]';
const ROW_ACTIVE = 'bg-white/[0.12] text-white shadow-[inset_3px_0_0_var(--color-signal)]';
/** Icono de una fila: amarillo si es la pantalla actual, se adelanta al pasar el cursor si no. */
const rowIcon = (active: boolean) =>
  cx(
    'transition-[translate,color] duration-150 ease-[var(--ease-arrive)]',
    active ? 'text-signal' : 'group-hover/row:translate-x-0.5',
  );

/** Texto de una fila: se desvanece al contraer y sigue siendo el nombre accesible del enlace. */
function RowLabel({ collapsed, children }: { collapsed: boolean; children: string }) {
  return (
    <span
      className={cx(
        'whitespace-nowrap transition-opacity duration-150',
        collapsed ? 'opacity-0' : 'opacity-100 delay-75',
      )}
    >
      {children}
    </span>
  );
}

/**
 * Barra lateral fija con la navegación por permiso. Se contrae a solo iconos con una transición
 * de ancho; contraída, cada enlace muestra su nombre en un tooltip a la derecha (D-11).
 */
export function Sidebar() {
  const t = useTranslations();
  const pathname = usePathname();
  const { can } = useSession();
  const [collapsed, toggle] = useSidebarCollapsed();
  const toggleLabel = collapsed ? t('nav.expand') : t('nav.collapse');

  return (
    <aside
      aria-label={t('nav.navigation')}
      className={cx(
        'sticky top-0 hidden h-dvh shrink-0 flex-col bg-ink px-3 pt-5 pb-3 text-white md:flex',
        'transition-[width] duration-200 ease-[var(--ease-arrive)]',
        collapsed ? 'w-[72px]' : 'w-64',
      )}
    >
      <Link
        href={AppRoute.Catalog}
        aria-label={t('app.goHome')}
        className="focus-ring-dark mb-7 flex items-center gap-2.5 overflow-hidden rounded-control py-0.5 pl-2.5"
      >
        <BrandMark size={28} inverted />
        <span
          className={cx(
            'transition-opacity duration-150',
            collapsed ? 'opacity-0' : 'opacity-100 delay-75',
          )}
        >
          <Wordmark className="text-lg" />
        </span>
      </Link>

      <nav aria-label={t('nav.main')}>
        <ul className="grid gap-0.5">
          {NAV_ITEMS.filter((item) => can(item.permission)).map((item) => {
            const active = isRouteActive(pathname, item.href);
            const label = t(`nav.${item.labelKey}`);
            return (
              <li key={item.href}>
                <Tooltip label={label} side="right" enabled={collapsed} className="flex w-full">
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cx(ROW, active ? ROW_ACTIVE : ROW_IDLE)}
                  >
                    <Icon name={item.icon} className={rowIcon(active)} />
                    <RowLabel collapsed={collapsed}>{label}</RowLabel>
                  </Link>
                </Tooltip>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-auto border-t border-white/10 pt-3">
        <Tooltip label={toggleLabel} side="right" enabled={collapsed} className="flex w-full">
          <button
            type="button"
            onClick={toggle}
            aria-label={toggleLabel}
            aria-expanded={!collapsed}
            className={cx(ROW, ROW_IDLE)}
          >
            <Icon
              name="chevronLeft"
              className={cx(
                'transition-transform duration-200 ease-[var(--ease-arrive)]',
                collapsed && 'rotate-180',
              )}
            />
            <RowLabel collapsed={collapsed}>{t('nav.collapse')}</RowLabel>
          </button>
        </Tooltip>
      </div>
    </aside>
  );
}
