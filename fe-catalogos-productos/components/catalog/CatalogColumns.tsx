'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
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
import { cx } from '@/lib/format/class-names';
import { formatUtcDate } from '@/lib/format/date';
import { useSession } from '@/lib/session/SessionProvider';

const CATALOG = '/catalog';

/**
 * Catálogo en tres columnas: categoría → subcategoría → productos (HU-01). La selección vive en la
 * URL (`?category=&subcategory=`) para poder compartirla y volver atrás. En móvil se ve un nivel por
 * pantalla.
 */
export function CatalogColumns() {
  const params = useSearchParams();
  const category = params.get('category') ?? undefined;
  const subcategory = params.get('subcategory') ?? undefined;
  const { can } = useSession();

  const categories = useCategories();
  const subcategories = useSubcategories(category);
  const products = useProducts();

  const all = products.data ?? [];
  const inCategory = (code: string) => all.filter((p) => p.categoryCode === code).length;
  const inSub = (code: string) => all.filter((p) => p.subCategoryCode === code).length;
  const shown = subcategory ? all.filter((p) => p.subCategoryCode === subcategory) : [];
  shown.sort((a, b) => (a.upcDescription ?? '').localeCompare(b.upcDescription ?? '', 'es'));

  const level = subcategory ? 3 : category ? 2 : 1;
  const crumbs: Crumb[] = [{ label: 'Catálogo', href: CATALOG }];
  if (category) crumbs.push({ label: category, href: `${CATALOG}?category=${category}` });
  if (subcategory) crumbs.push({ label: subcategory });

  const error = categories.error ?? products.error ?? subcategories.error;
  const totalSubs = new Set(all.map((p) => p.subCategoryCode)).size;

  return (
    <>
      <PageHeader
        crumbs={level > 1 ? crumbs : undefined}
        title="Catálogo"
        lede={
          products.data && categories.data
            ? `${all.length} productos organizados en ${categories.data.length} categorías y ${totalSubs} subcategorías. Elige una categoría y luego una subcategoría para ver sus productos.`
            : 'Elige una categoría y luego una subcategoría para ver sus productos.'
        }
      />
      {error ? (
        <ErrorState
          error={error}
          title="No se pudo cargar el catálogo."
          onRetry={() => {
            categories.reload();
            products.reload();
            subcategories.reload();
          }}
        />
      ) : (
        <div className="overflow-hidden rounded-panel border border-line bg-surface md:grid md:min-h-[470px] md:grid-cols-[250px_270px_1fr]">
          <Column
            title="Categorías"
            count={categories.data?.length}
            className={level === 1 ? 'block' : 'hidden md:block'}
          >
            {categories.data && products.data ? (
              categories.data.map((c) => (
                <LevelRow
                  key={c.code}
                  href={`${CATALOG}?category=${c.code}`}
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
            title={category ? `Subcategorías de ${category}` : 'Subcategorías'}
            count={category ? subcategories.data?.length : undefined}
            back={level === 2 ? { href: CATALOG, label: 'Categorías' } : undefined}
            className={cx(level === 2 ? 'block' : 'hidden md:block', 'md:border-l md:border-line')}
          >
            {!category ? (
              <ColumnHint>Elige una categoría.</ColumnHint>
            ) : subcategories.data && products.data ? (
              subcategories.data.map((s) => (
                <LevelRow
                  key={s.code}
                  href={`${CATALOG}?category=${category}&subcategory=${s.code}`}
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
            title={subcategory ? `Productos en ${subcategory}` : 'Productos'}
            count={subcategory ? shown.length : undefined}
            back={
              level === 3 && category
                ? { href: `${CATALOG}?category=${category}`, label: category }
                : undefined
            }
            className={cx(level === 3 ? 'block' : 'hidden md:block', 'md:border-l md:border-line')}
          >
            {!subcategory ? (
              <ColumnHint>Elige una subcategoría para ver sus productos.</ColumnHint>
            ) : !products.data ? (
              <RowsSkeleton rows={6} />
            ) : shown.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <p className="font-bold">{subcategory} no tiene productos</p>
                <p className="mt-1 text-sm text-muted">
                  Crea el primero o elige otra subcategoría.
                </p>
                {can('products:create') && (
                  <ButtonLink href="/products/new" size="sm" className="mt-3.5">
                    <Icon name="plus" />
                    Nuevo producto
                  </ButtonLink>
                )}
              </div>
            ) : (
              <ul>
                {shown.map((p) => (
                  <li key={p.id} className="border-b border-line last:border-b-0">
                    <Link
                      href={`/products/${p.id}`}
                      className="focus-ring grid gap-x-5 gap-y-0.5 px-5 py-2.5 text-sm hover:bg-surface-2 sm:grid-cols-[1fr_auto_auto] sm:items-center"
                    >
                      <span className="font-semibold">
                        <ProductName description={p.upcDescription} />
                      </span>
                      <UpcCode value={p.upcCode} />
                      <span className="text-[13px] text-muted tabular-nums">
                        Alta {formatUtcDate(p.dateAdded)}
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
        {count}
        <span className="sr-only"> productos</span>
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
