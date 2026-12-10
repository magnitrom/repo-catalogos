'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';
import { cx } from '@/lib/format/class-names';
import { useSession } from '@/lib/session/SessionProvider';
import { BrandMark, Wordmark } from '../atoms/Brand';
import { Icon } from '../atoms/Icon';
import { NAV_ITEMS, isActive } from './navigation';

/**
 * Barra lateral fija con la navegación por permiso. Se contrae a solo iconos; el nombre de cada
 * enlace queda como título y para lectores de pantalla (D-11).
 */
export function Sidebar() {
  const pathname = usePathname();
  const { can } = useSession();
  const [collapsed, toggle] = useSidebarCollapsed();
  const toggleLabel = collapsed ? 'Expandir menú' : 'Contraer menú';

  return (
    <aside
      aria-label="Navegación"
      className={cx(
        'sticky top-0 hidden h-dvh shrink-0 flex-col bg-ink px-3 pt-5 pb-3 text-white md:flex',
        collapsed ? 'w-[72px]' : 'w-64',
      )}
    >
      <div
        className={cx(
          'flex items-center justify-between gap-2 pb-7',
          collapsed ? 'flex-col gap-3.5' : 'pl-2.5',
        )}
      >
        <Link
          href="/catalog"
          aria-label="Catálogo UPC, ir al catálogo"
          className="focus-ring-dark inline-flex items-center gap-2.5 rounded-control"
        >
          <BrandMark size={28} inverted />
          {!collapsed && <Wordmark className="text-lg" />}
        </Link>
        <button
          type="button"
          onClick={toggle}
          aria-label={toggleLabel}
          title={toggleLabel}
          aria-expanded={!collapsed}
          className="focus-ring-dark grid size-9 place-items-center rounded-control text-white/70 transition-colors duration-150 hover:bg-white/10 hover:text-white"
        >
          <Icon name="panel" />
        </button>
      </div>
      <nav aria-label="Principal">
        <ul className="grid gap-0.5">
          {NAV_ITEMS.filter((item) => can(item.permission)).map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  title={collapsed ? item.label : undefined}
                  className={cx(
                    'focus-ring-dark flex h-11 items-center gap-3 rounded-control text-[15px] font-semibold transition-colors duration-150',
                    collapsed ? 'justify-center' : 'px-3',
                    active
                      ? 'bg-white/10 text-white shadow-[inset_3px_0_0_var(--color-signal)]'
                      : 'text-white/70 hover:bg-white/5 hover:text-white',
                  )}
                >
                  <Icon name={item.icon} />
                  <span className={collapsed ? 'sr-only' : undefined}>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
