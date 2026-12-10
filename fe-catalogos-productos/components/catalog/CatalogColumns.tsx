'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { ButtonLink } from '@/components/ui/atoms/Button';
import { ProductName, UpcCode, aisleColor } from '@/components/ui/atoms/Chips';
import { Skeleton } from '@/components/ui/atoms/Brand';
import { Icon } from '@/components/ui/atoms/Icon';
import { PageHeader } from '@/components/ui/molecules/PageHeader';
import type { Crumb } from '@/components/ui/molecules/PageHeader';
import { ErrorState } from '@/components/ui/molecules/States';
import { useCategories, useSubcategories } from '@/hooks/useCatalog';
import { useProducts } from '@/hooks/useProducts';
import { AppRoute, DEFAULT_LOCALE, appPath } from '@/common/constants';
import { Permission, QueryParam } from '@/common/enums';
import { cx, formatUtcDate } from '@/common/utils';
import { useSession } from '@/lib/session/SessionProvider';

/**
 * Catálogo en tres columnas: categoría → subcategoría → productos (HU-01). La selección vive en la
 * URL (`?category=&subcategory=`) para poder compartirla y volver atrás. En móvil se ve un nivel por
 * pantalla.
 */
export function CatalogColumns() {
  const t = useTranslations('catalog');
  const params = useSearchParams();
  const category = params.get(QueryParam.Category) ?? undefined;
  const subcategory = params.get(QueryParam.Subcategory) ?? undefined;
  const { can } = useSession();

  const categories = useCategories();
  const subcategories = useSubcategories(category);
  const products = useProducts();

  const all = products.data ?? [];
  const inCategory = (code: string) => all.filter((p) => p.categoryCode === code).length;
  const inSub = (code: string) => all.filter((p) => p.subCategoryCode === code).length;
  const shown = subcategory ? all.filter((p) => p.subCategoryCode === subcategory) : [];
  shown.sort((a, b) =>
    (a.upcDescription ?? '').localeCompare(b.upcDescription ?? '', DEFAULT_LOCALE),
  );

  const level = subcategory ? 3 : category ? 2 : 1;
  const crumbs: Crumb[] = [{ label: t('title'), href: AppRoute.Catalog }];
  if (category) crumbs.push({ label: category, href: appPath.catalog(category) });
  if (subcategory) crumbs.push({ label: subcategory });

  const error = categories.error ?? products.error ?? subcategories.error;
  const totalSubs = new Set(all.map((p) => p.subCategoryCode)).size;

  return (
    <>
      <PageHeader
        crumbs={level > 1 ? crumbs : undefined}
        title={t('title')}
        lede={
          products.data && categories.data
            ? t('lede', {
                products: all.length,
                categories: categories.data.length,
                subcategories: totalSubs,
              })
            : t('ledeLoading')
        }
      />
      {error ? (
        <ErrorState
          error={error}
          title={t('loadFailed')}
          onRetry={() => {
            categories.reload();
            products.reload();
            subcategories.reload();
          }}
        />
      ) : (
        <div className="overflow-hidden rounded-panel border border-line bg-surface md:grid md:min-h-[470px] md:grid-cols-[250px_270px_1fr]">
          <Column
            title={t('categories')}
            count={categories.data?.length}
            className={level === 1 ? 'block' : 'hidden md:block'}
          >
            {categories.data && products.data ? (
              categories.data.map((c) => (
                <LevelRow
                  key={c.code}
                  href={appPath.catalog(c.code)}
                  code={c.code}
                  color={aisleColor(c.code)}
                  count={inCategory(c.code)}
                  selected={c.code === category}
                />
              ))
            ) : (
              <RowsSkeleton rows={5} />
            )}
          </Column>

          <Column
            title={category ? t('subcategoriesOf', { category }) : t('subcategories')}
            count={category ? subcategories.data?.length : undefined}
            back={level === 2 ? { href: AppRoute.Catalog, label: t('categories') } : undefined}
            className={cx(level === 2 ? 'block' : 'hidden md:block', 'md:border-l md:border-line')}
          >
            {!category ? (
              <ColumnHint>{t('pickCategory')}</ColumnHint>
            ) : subcategories.data && products.data ? (
              subcategories.data.map((s) => (
                <LevelRow
                  key={s.code}
                  href={appPath.catalog(category, s.code)}
                  code={s.code}
                  color={aisleColor(category)}
                  count={inSub(s.code)}
                  selected={s.code === subcategory}
                />
              ))
            ) : (
              <RowsSkeleton rows={4} />
            )}
          </Column>

          <Column
            title={subcategory ? t('productsIn', { subcategory }) : t('products')}
            count={subcategory ? shown.length : undefined}
            back={
              level === 3 && category
                ? { href: appPath.catalog(category), label: category }
                : undefined
            }
            className={cx(level === 3 ? 'block' : 'hidden md:block', 'md:border-l md:border-line')}
          >
            {!subcategory ? (
              <ColumnHint>{t('pickSubcategory')}</ColumnHint>
            ) : !products.data ? (
              <RowsSkeleton rows={6} />
            ) : shown.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <p className="font-bold">{t('emptyTitle', { subcategory })}</p>
                <p className="mt-1 text-sm text-muted">{t('emptyBody')}</p>
                {can(Permission.ProductsCreate) && (
                  <ButtonLink href={AppRoute.NewProduct} size="sm" className="mt-3.5">
                    <Icon name="plus" />
                    {t('newProduct')}
                  </ButtonLink>
                )}
              </div>
            ) : (
              <ul>
                {shown.map((p) => (
                  <li key={p.id} className="border-b border-line last:border-b-0">
                    <Link
                      href={appPath.product(p.id)}
                      className="focus-ring grid gap-x-5 gap-y-0.5 px-5 py-2.5 text-sm hover:bg-surface-2 sm:grid-cols-[1fr_auto_auto] sm:items-center"
                    >
                      <span className="font-semibold">
                        <ProductName description={p.upcDescription} />
                      </span>
                      <UpcCode value={p.upcCode} />
                      <span className="text-[13px] text-muted tabular-nums">
                        {t('addedOn', { date: formatUtcDate(p.dateAdded) })}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Column>
        </div>
      )}
    </>
  );
}

function Column({
  title,
  count,
  back,
  className,
  children,
}: {
  title: string;
  count?: number;
  back?: { href: string; label: string };
  className?: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className={cx('pb-2', className)}>
      {back && (
        <Link
          href={back.href}
          className="focus-ring mx-2 mt-1 inline-flex h-11 items-center gap-1 rounded-control px-2 text-[15px] font-semibold text-muted md:hidden"
        >
          <Icon name="chevronLeft" />
          {back.label}
        </Link>
      )}
      <h2 className="mb-1.5 flex items-baseline justify-between border-b border-line px-4 pt-3.5 pb-2.5 text-[13px] font-[650] text-muted">
        <span>{title}</span>
        {count !== undefined && <span className="tabular-nums">{count}</span>}
      </h2>
      {children}
    </section>
  );
}

function LevelRow({
  href,
  code,
  color,
  count,
  selected,
}: {
  href: string;
  code: string;
  color: string;
  count: number;
  selected: boolean;
}) {
  const t = useTranslations('catalog');
  return (
    <Link
      href={href}
      aria-current={selected ? 'true' : undefined}
      className={cx(
        'focus-ring mx-2 grid min-h-11 grid-cols-[4px_1fr_auto_16px] items-center gap-3 rounded-control pr-3 transition-colors duration-150 md:min-h-11',
        selected ? 'bg-signal-soft' : 'hover:bg-surface-2',
      )}
    >
      <span aria-hidden="true" className={cx('my-2.5 self-stretch rounded-[2px]', color)} />
      <span className="text-[15px] font-[650] tracking-[0.02em]">{code}</span>
      <span className="text-[13px] text-muted tabular-nums">
        <span aria-hidden="true">{count}</span>
        <span className="sr-only">{t('productCount', { count })}</span>
      </span>
      <Icon name="chevron" className={cx('size-4', selected ? 'text-ink' : 'text-muted')} />
    </Link>
  );
}

function ColumnHint({ children }: { children: ReactNode }) {
  return <p className="px-4 py-6 text-sm text-muted">{children}</p>;
}

function RowsSkeleton({ rows }: { rows: number }) {
  return (
    <div aria-hidden="true" className="grid gap-4 px-4 py-3">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={i % 2 ? 'w-2/3' : 'w-4/5'} />
      ))}
    </div>
  );
}
