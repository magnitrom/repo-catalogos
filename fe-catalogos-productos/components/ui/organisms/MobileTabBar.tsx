'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { usePathname } from 'next/navigation';
import { isRouteActive } from '@/common/constants';
import { cx } from '@/common/utils';
import { useSession } from '@/lib/session/SessionProvider';
import { Icon } from '../atoms/Icon';
import { NAV_ITEMS } from './navigation';

/** En móvil la navegación pasa a una barra inferior con objetivos táctiles de 44 px o más. */
export function MobileTabBar() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const { can } = useSession();
  const items = NAV_ITEMS.filter((item) => can(item.permission));

  return (
    <nav
      aria-label={t('main')}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid h-16" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
        {items.map((item) => {
          const active = isRouteActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'focus-ring flex h-full flex-col items-center justify-center gap-0.5 text-xs font-semibold',
                  active ? 'text-ink shadow-[inset_0_3px_0_var(--color-signal)]' : 'text-muted',
                )}
              >
                <Icon name={item.icon} />
                {t(item.shortLabelKey ?? item.labelKey)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
