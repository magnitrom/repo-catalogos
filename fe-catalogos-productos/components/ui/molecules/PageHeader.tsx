import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Icon } from '../atoms/Icon';

export interface Crumb {
  label: string;
  href?: string;
}

interface PageHeaderProps {
  title: ReactNode;
  lede?: ReactNode;
  crumbs?: Crumb[];
  actions?: ReactNode;
}

/** Ruta, título de pantalla, entradilla y acciones principales a la derecha. */
export function PageHeader({ title, lede, crumbs, actions }: PageHeaderProps) {
  const t = useTranslations('nav');
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        {crumbs && crumbs.length > 0 && (
          <nav aria-label={t('breadcrumb')} className="mb-2">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
              {crumbs.map((c, i) => {
                const last = i === crumbs.length - 1;
                return (
                  <li key={`${c.label}-${i}`} className="flex items-center gap-1.5">
                    {c.href && !last ? (
                      <Link
                        href={c.href}
                        className="focus-ring rounded-tag hover:text-ink hover:underline"
                      >
                        {c.label}
                      </Link>
                    ) : (
                      <span
                        aria-current={last ? 'page' : undefined}
                        className={last ? 'font-semibold text-ink' : ''}
                      >
                        {c.label}
                      </span>
                    )}
                    {!last && <Icon name="chevron" className="size-3.5" />}
                  </li>
                );
              })}
            </ol>
          </nav>
        )}
        <h1 className="type-screen">{title}</h1>
        {lede && <p className="mt-1.5 max-w-[680px] text-muted">{lede}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
    </div>
  );
}
