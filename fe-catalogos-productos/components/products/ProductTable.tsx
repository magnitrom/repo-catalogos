'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { appPath } from '@/common/constants';
import { formatUtc } from '@/common/utils';
import { Button, ButtonLink } from '@/components/ui/atoms/Button';
import { AisleChip, ProductName, UpcCode } from '@/components/ui/atoms/Chips';
import { Skeleton } from '@/components/ui/atoms/Brand';
import { Icon } from '@/components/ui/atoms/Icon';
import { Tooltip } from '@/components/ui/atoms/Tooltip';
import { SortableTh, Th } from '@/components/ui/molecules/DataTable';
import { PRODUCT_SORT_KEYS } from '@/core/products/domain/product';
import type { Product, ProductSortKey } from '@/core/products/domain/product';
import type { SortState } from '@/core/shared/domain/table-query';

interface Props {
  products: Product[];
  canUpdate: boolean;
  canDelete: boolean;
  onDelete: (product: Product) => void;
  sort: SortState<ProductSortKey> | null;
  onSort: (key: ProductSortKey) => void;
}

/**
 * Columnas del PDF (HU-02, HU-04): tabla en escritorio, con cada columna ordenable, y lista de
 * tarjetas en móvil. Las acciones de escritura solo aparecen con su permiso; la API decide igual.
 */
export function ProductTable({ products, canUpdate, canDelete, onDelete, sort, onSort }: Props) {
  const t = useTranslations();
  const nameOf = (p: Product) => p.upcDescription ?? t('products.fallbackName', { id: p.id });
  return (
    <>
      <div className="relative hidden overflow-x-auto rounded-panel border border-line bg-surface lg:block">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-surface-2 text-left text-[13px] text-muted">
              {PRODUCT_SORT_KEYS.map((key) => (
                <SortableTh
                  key={key}
                  label={t(`products.columns.${key}`)}
                  sortKey={key}
                  sort={sort}
                  onSort={onSort}
                />
              ))}
              <Th className="text-right">
                <span className="sr-only">{t('common.actions')}</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr
                key={p.id}
                className="border-t border-line transition-colors duration-150 hover:bg-surface-2"
              >
                <td className="px-3.5 py-2 font-semibold">
                  <ProductName description={p.upcDescription} />
                </td>
                <td className="px-3.5 py-2">
                  <UpcCode value={p.upcCode} />
                </td>
                <td className="px-3.5 py-2">
                  <AisleChip code={p.categoryCode} />
                </td>
                <td className="px-3.5 py-2">{p.subCategoryCode}</td>
                <td className="px-3.5 py-2 whitespace-nowrap text-ink-2 tabular-nums">
                  {formatUtc(p.dateAdded)}
                </td>
                <td className="px-3.5 py-2 whitespace-nowrap text-ink-2 tabular-nums">
                  {formatUtc(p.updatedDate)}
                </td>
                <td className="px-3.5 py-2 text-right whitespace-nowrap">
                  <span className="inline-flex gap-1">
                    <Tooltip label={t('common.view')}>
                      <ButtonLink
                        href={appPath.product(p.id)}
                        variant="row"
                        iconOnly
                        aria-label={t('products.viewItem', { name: nameOf(p) })}
                      >
                        <Icon name="eye" />
                      </ButtonLink>
                    </Tooltip>
                    {canUpdate && (
                      <Tooltip label={t('common.edit')}>
                        <ButtonLink
                          href={appPath.editProduct(p.id)}
                          variant="row"
                          iconOnly
                          aria-label={t('products.editItem', { name: nameOf(p) })}
                        >
                          <Icon name="pencil" />
                        </ButtonLink>
                      </Tooltip>
                    )}
                    {canDelete && (
                      <Tooltip label={t('common.delete')} align="end">
                        <Button
                          variant="rowDanger"
                          iconOnly
                          aria-label={t('products.deleteItem', { name: nameOf(p) })}
                          onClick={() => onDelete(p)}
                        >
                          <Icon name="trash" />
                        </Button>
                      </Tooltip>
                    )}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="grid gap-2 lg:hidden">
        {products.map((p) => (
          <li key={p.id}>
            <Link
              href={appPath.product(p.id)}
              className="focus-ring block rounded-control border border-line bg-surface px-3.5 py-3 transition-colors duration-150 hover:border-line-strong"
            >
              <span className="block text-[15px] leading-5 font-[650]">
                <ProductName description={p.upcDescription} />
              </span>
              <span className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13.5px]">
                <AisleChip code={p.categoryCode} />
                <span className="text-muted">{p.subCategoryCode}</span>
                <UpcCode value={p.upcCode} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Filas de carga con el mismo alto que las reales para que nada salte al llegar los datos. */
export function ProductTableSkeleton() {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-panel border border-line bg-surface">
      {[62, 48, 70, 54, 66, 58].map((w) => (
        <div
          key={w}
          className="flex items-center gap-6 border-b border-line px-3.5 py-4 last:border-b-0"
        >
          <Skeleton className="w-[30%]" />
          <Skeleton className="w-28" />
          <Skeleton className="hidden w-12 sm:block" />
          <Skeleton className="hidden w-24 md:block" />
          <Skeleton className="hidden md:block" />
          <span style={{ width: `${w - 40}%` }} />
        </div>
      ))}
    </div>
  );
}
