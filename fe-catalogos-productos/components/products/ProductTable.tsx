'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { appPath } from '@/common/constants';
import { cx, formatUtc } from '@/common/utils';
import { Button, ButtonLink } from '@/components/ui/atoms/Button';
import { AisleChip, ProductName, UpcCode } from '@/components/ui/atoms/Chips';
import { Skeleton } from '@/components/ui/atoms/Brand';
import { Icon } from '@/components/ui/atoms/Icon';
import type { Product } from '@/core/products/domain/product';

interface Props {
  products: Product[];
  canUpdate: boolean;
  canDelete: boolean;
  onDelete: (product: Product) => void;
}

/**
 * Columnas del PDF (HU-02, HU-04): tabla en escritorio y lista de tarjetas en móvil. Las acciones
 * de escritura solo aparecen con su permiso; la API decide igual.
 */
export function ProductTable({ products, canUpdate, canDelete, onDelete }: Props) {
  const t = useTranslations();
  const nameOf = (p: Product) => p.upcDescription ?? t('products.fallbackName', { id: p.id });
  return (
    <>
      <div className="hidden overflow-hidden rounded-panel border border-line bg-surface lg:block">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-surface-2 text-left text-[13px] text-muted">
              <Th>{t('products.columns.description')}</Th>
              <Th>{t('products.columns.upc')}</Th>
              <Th>{t('products.columns.category')}</Th>
              <Th>{t('products.columns.subcategory')}</Th>
              <Th>{t('products.columns.added')}</Th>
              <Th>{t('products.columns.updated')}</Th>
              <Th className="text-right">
                <span className="sr-only">{t('common.actions')}</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-t border-line hover:bg-surface-2">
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
                  {canUpdate || canDelete ? (
                    <span className="inline-flex gap-1">
                      <ButtonLink
                        href={appPath.product(p.id)}
                        variant="ghost"
                        iconOnly
                        aria-label={t('products.viewItem', { name: nameOf(p) })}
                        title={t('common.view')}
                      >
                        <Icon name="eye" />
                      </ButtonLink>
                      {canUpdate && (
                        <ButtonLink
                          href={appPath.editProduct(p.id)}
                          variant="ghost"
                          iconOnly
                          aria-label={t('products.editItem', { name: nameOf(p) })}
                          title={t('common.edit')}
                        >
                          <Icon name="pencil" />
                        </ButtonLink>
                      )}
                      {canDelete && (
                        <Button
                          variant="ghost"
                          iconOnly
                          aria-label={t('products.deleteItem', { name: nameOf(p) })}
                          title={t('common.delete')}
                          className="hover:bg-danger-soft hover:text-danger"
                          onClick={() => onDelete(p)}
                        >
                          <Icon name="trash" />
                        </Button>
                      )}
                    </span>
                  ) : (
                    <ButtonLink
                      href={appPath.product(p.id)}
                      variant="ghost"
                      size="sm"
                      aria-label={t('products.viewItem', { name: nameOf(p) })}
                    >
                      <Icon name="eye" />
                      {t('common.view')}
                    </ButtonLink>
                  )}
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
              className="focus-ring block rounded-control border border-line bg-surface px-3.5 py-3"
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

function Th({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <th scope="col" className={cx('px-3.5 py-2.5 font-[650] whitespace-nowrap', className)}>
      {children}
    </th>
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
