'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState } from 'react';
import { ButtonLink } from '@/components/ui/atoms/Button';
import { ProductName, UpcCode, aisleColor } from '@/components/ui/atoms/Chips';
import { Skeleton } from '@/components/ui/atoms/Brand';
import { Icon } from '@/components/ui/atoms/Icon';
import { PageHeader } from '@/components/ui/molecules/PageHeader';
import { SearchField } from '@/components/ui/molecules/SearchField';
import { ErrorState } from '@/components/ui/molecules/States';
import type { Category, SubCategory } from '@/core/catalog/domain/catalog';
import { productMatches } from '@/core/products/domain/product';
import type { Product } from '@/core/products/domain/product';
import { useCategories, useSubcategories } from '@/hooks/useCatalog';
import { useScopedProducts } from '@/hooks/useProducts';
import { AppRoute, appPath } from '@/common/constants';
import { Permission, QueryParam } from '@/common/enums';
import { cx, formatUtcDate } from '@/common/utils';
import { useSession } from '@/lib/session/SessionProvider';
import { DataOrigin } from './DataOrigin';

/**
 * Catálogo (HU-01): categorías a la izquierda y, a la derecha, la categoría elegida con sus
 * subcategorías como pestañas y sus productos. Sin categoría en la URL se abre la primera, así la
 * pantalla nunca está vacía. La selección vive en la URL (`?category=&subcategory=`) para poder
 * compartirla y volver atrás. Los conteos son los `productCount` de la API, no se calculan aquí.
 */
export function CatalogScreen() {
  const t = useTranslations('catalog');
  const params = useSearchParams();
  const { can } = useSession();
  const categories = useCategories();

  const requested = params.get(QueryParam.Category) ?? undefined;
  const list = categories.data;
  const active = list?.find((c) => c.code === requested) ?? list?.[0];
  // La subcategoría de la URL solo vale con su categoría: sin ella se abriría la primera.
  const subcategory =
    active && active.code === requested
      ? (params.get(QueryParam.Subcategory) ?? undefined)
      : undefined;

  const total = list?.reduce((sum, c) => sum + c.productCount, 0) ?? 0;

  return (
    <>
      <PageHeader
        title={t('title')}
        lede={list ? t('lede', { products: total, categories: list.length }) : t('ledeLoading')}
        actions={
          can(Permission.ProductsCreate) && (
            <ButtonLink href={AppRoute.NewProduct}>
              <Icon name="plus" />
              {t('newProduct')}
            </ButtonLink>
          )
        }
      />

      <DataOrigin />

      {categories.error ? (
        <ErrorState error={categories.error} title={t('loadFailed')} onRetry={categories.reload} />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[232px_minmax(0,1fr)] md:items-start md:gap-5">
          <CategoryRail categories={list} active={active?.code} total={total} />
          {active ? (
            // Por categoría: cambiar de pestaña conserva el filtro y la lista anterior mientras llega.
            <CategoryPanel key={active.code} category={active} subcategory={subcategory} />
          ) : (
            <PanelSkeleton />
          )}
        </div>
      )}
    </>
  );
}

/** Categorías: lista con la parte del catálogo que ocupa cada una; en móvil, fila desplazable. */
function CategoryRail({
  categories,
  active,
  total,
}: {
  categories: Category[] | undefined;
  active: string | undefined;
  total: number;
}) {
  const t = useTranslations('catalog');
  const headingId = useId();
  const activeRef = useRef<HTMLAnchorElement>(null);
  // En móvil la fila se desplaza: la categoría abierta tiene que verse aunque sea la última.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }, [active, categories]);
  return (
    <nav
      aria-labelledby={headingId}
      className="min-w-0 md:sticky md:top-4 md:rounded-panel md:border md:border-line md:bg-surface md:p-2"
    >
      <h2
        id={headingId}
        className="mb-2 flex items-baseline justify-between px-1 text-[13px] font-[650] text-muted md:mb-1 md:px-2 md:pt-1.5"
      >
        <span>{t('categories')}</span>
        {categories && <span className="tabular-nums">{categories.length}</span>}
      </h2>
      {categories ? (
        <ul className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 md:mx-0 md:grid md:gap-0.5 md:overflow-visible md:px-0 md:pb-0">
          {categories.map((c) => {
            const selected = c.code === active;
            const share = total > 0 ? Math.round((c.productCount / total) * 100) : 0;
            return (
              <li key={c.code} className="shrink-0">
                <Link
                  ref={selected ? activeRef : undefined}
                  href={appPath.catalog(c.code)}
                  scroll={false}
                  aria-current={selected ? 'true' : undefined}
                  className={cx(
                    'focus-ring relative flex min-h-11 items-center gap-2.5 rounded-control border px-3 transition-colors duration-150',
                    'md:grid md:grid-cols-[1fr_auto] md:gap-x-3 md:gap-y-2 md:border-transparent md:py-2.5 md:pl-4',
                    selected
                      ? 'border-ink bg-signal-soft'
                      : 'border-line bg-surface hover:bg-surface-2 md:bg-transparent',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cx(
                      'h-5 w-1 rounded-[2px] md:absolute md:inset-y-2.5 md:left-1.5 md:h-auto',
                      aisleColor(c.code),
                    )}
                  />
                  <span className="text-[15px] font-[650] tracking-[0.02em]">{c.code}</span>
                  <span className="text-[13px] text-muted tabular-nums">
                    <span aria-hidden="true">{c.productCount}</span>
                    <span className="sr-only">
                      {t('productCount', { count: c.productCount })}, {t('share', { share })}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="col-span-2 hidden h-1 overflow-hidden rounded-full bg-line md:block"
                  >
                    <span
                      className={cx('block h-full rounded-full', aisleColor(c.code))}
                      style={{ width: `${share}%` }}
                    />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div aria-hidden="true" className="flex gap-2 md:grid md:gap-4 md:px-2 md:py-3">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-11 w-20 md:h-4 md:w-4/5" />
          ))}
        </div>
      )}
    </nav>
  );
}

/** La categoría elegida: subcategorías como pestañas y la lista de productos con su filtro. */
function CategoryPanel({ category, subcategory }: { category: Category; subcategory?: string }) {
  const t = useTranslations('catalog');
  const { can } = useSession();
  const headingId = useId();
  const [filter, setFilter] = useState('');
  const subcategories = useSubcategories(category.code);
  const products = useScopedProducts({
    categoryCode: category.code,
    subCategoryCode: subcategory,
  });

  const scope = subcategory ?? category.code;
  const items = products.data?.filter((p) => productMatches(p, filter)) ?? [];
  const error = subcategories.error ?? products.error;

  return (
    <section
      aria-labelledby={headingId}
      className="min-w-0 overflow-hidden rounded-panel border border-line bg-surface"
    >
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-5 pt-5 pb-4">
        <div className="min-w-0">
          <h2 id={headingId} className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className={cx('size-3 rounded-[3px]', aisleColor(category.code))}
            />
            <span className="text-[26px] leading-none font-[750] tracking-[0.03em]">
              {category.code}
            </span>
          </h2>
          <p className="mt-2 text-sm text-muted">
            {subcategories.data
              ? t('categorySummary', {
                  products: category.productCount,
                  subcategories: subcategories.data.length,
                })
              : t('productCount', { count: category.productCount })}
          </p>
        </div>
        <SearchField
          value={filter}
          onChange={setFilter}
          label={t('filterLabel', { scope })}
          placeholder={t('filterPlaceholder')}
          className="w-full sm:w-72"
        />
      </header>

      <SubcategoryTabs
        category={category}
        subcategories={subcategories.data}
        selected={subcategory}
      />

      {error ? (
        <div className="p-5">
          <ErrorState
            error={error}
            title={t('loadFailed')}
            onRetry={() => {
              subcategories.reload();
              products.reload();
            }}
          />
        </div>
      ) : !products.data ? (
        <RowsSkeleton rows={8} />
      ) : products.data.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <p className="font-bold">{t('emptyTitle', { subcategory: scope })}</p>
          <p className="mt-1 text-sm text-muted">{t('emptyBody')}</p>
          {can(Permission.ProductsCreate) && (
            <ButtonLink href={AppRoute.NewProduct} size="sm" className="mt-3.5">
              <Icon name="plus" />
              {t('newProduct')}
            </ButtonLink>
          )}
        </div>
      ) : items.length === 0 ? (
        <p className="px-5 py-12 text-center text-sm text-muted">
          {t('noMatches', { scope, query: filter.trim() })}
        </p>
      ) : (
        <ProductRows
          products={items}
          showSubcategory={!subcategory}
          stale={products.stale}
          caption={t('productsIn', { subcategory: scope })}
        />
      )}
    </section>
  );
}

function SubcategoryTabs({
  category,
  subcategories,
  selected,
}: {
  category: Category;
  subcategories: SubCategory[] | undefined;
  selected: string | undefined;
}) {
  const t = useTranslations('catalog');
  const tab = (key: string, href: string, label: string, count: number, current: boolean) => (
    <li key={key} className="shrink-0">
      <Link
        href={href}
        scroll={false}
        aria-current={current ? 'true' : undefined}
        className={cx(
          'focus-ring inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold whitespace-nowrap transition-colors duration-150',
          current
            ? 'border-ink bg-ink text-white'
            : 'border-line bg-surface text-ink hover:border-ink-2',
        )}
      >
        {label}
        <span className={cx('text-[13px] tabular-nums', current ? 'text-white/75' : 'text-muted')}>
          <span aria-hidden="true">{count}</span>
          <span className="sr-only">{t('productCount', { count })}</span>
        </span>
      </Link>
    </li>
  );
  return (
    <nav
      aria-label={t('subcategoriesOf', { category: category.code })}
      className="border-y border-line bg-surface-2 px-5 py-3"
    >
      {subcategories ? (
        <ul className="relative -mx-1 flex gap-2 overflow-x-auto px-1 sm:flex-wrap">
          {tab(
            'all',
            appPath.catalog(category.code),
            t('allSubcategories'),
            category.productCount,
            !selected,
          )}
          {subcategories.map((s) =>
            tab(
              s.code,
              appPath.catalog(category.code, s.code),
              s.code,
              s.productCount,
              s.code === selected,
            ),
          )}
        </ul>
      ) : (
        <div aria-hidden="true" className="flex gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-9 w-24 rounded-full" />
          ))}
        </div>
      )}
    </nav>
  );
}

function ProductRows({
  products,
  showSubcategory,
  stale,
  caption,
}: {
  products: Product[];
  showSubcategory: boolean;
  stale: boolean;
  caption: string;
}) {
  const t = useTranslations('catalog');
  const columns = showSubcategory
    ? 'sm:grid-cols-[minmax(0,1fr)_150px_96px_96px]'
    : 'sm:grid-cols-[minmax(0,1fr)_150px_96px]';
  return (
    <div
      aria-busy={stale || undefined}
      className={cx('transition-opacity duration-150', stale && 'opacity-60')}
    >
      <div
        aria-hidden="true"
        className={cx(
          'hidden gap-x-5 border-b border-line px-5 py-2.5 text-[13px] font-[650] text-muted sm:grid',
          columns,
        )}
      >
        <span>{t('columns.product')}</span>
        <span>{t('columns.upc')}</span>
        {showSubcategory && <span>{t('columns.subcategory')}</span>}
        <span className="text-right">{t('columns.added')}</span>
      </div>
      <ul aria-label={caption}>
        {products.map((p) => (
          <li key={p.id} className="border-b border-line last:border-b-0">
            <Link
              href={appPath.product(p.id)}
              className={cx(
                'focus-ring grid gap-x-5 gap-y-1 px-5 py-3 text-sm hover:bg-surface-2 sm:items-center sm:py-2.5',
                columns,
              )}
            >
              <span className="min-w-0 font-semibold">
                <ProductName description={p.upcDescription} />
              </span>
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:contents">
                <UpcCode value={p.upcCode} />
                {showSubcategory && (
                  <span className="text-[13px] font-[650] tracking-[0.02em] text-ink-2">
                    {p.subCategoryCode}
                  </span>
                )}
                <span className="text-[13px] text-muted tabular-nums sm:text-right">
                  <span className="sm:hidden">
                    {t('addedOn', { date: formatUtcDate(p.dateAdded) })}
                  </span>
                  <span className="hidden sm:inline">{formatUtcDate(p.dateAdded)}</span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PanelSkeleton() {
  return (
    <div aria-hidden="true" className="rounded-panel border border-line bg-surface">
      <div className="grid gap-3 px-5 pt-5 pb-4">
        <Skeleton className="h-7 w-24" />
        <Skeleton className="w-48" />
      </div>
      <div className="flex gap-2 border-y border-line bg-surface-2 px-5 py-3">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-9 w-24 rounded-full" />
        ))}
      </div>
      <RowsSkeleton rows={8} />
    </div>
  );
}

function RowsSkeleton({ rows }: { rows: number }) {
  return (
    <div aria-hidden="true" className="grid gap-5 px-5 py-4">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={i % 2 ? 'w-2/3' : 'w-4/5'} />
      ))}
    </div>
  );
}
