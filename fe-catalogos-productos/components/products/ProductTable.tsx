'use client';

import Link from 'next/link';
import { Button, ButtonLink } from '@/components/ui/atoms/Button';
import { AisleChip, ProductName, UpcCode } from '@/components/ui/atoms/Chips';
import { Skeleton } from '@/components/ui/atoms/Brand';
import { Icon } from '@/components/ui/atoms/Icon';
import type { Product } from '@/lib/contracts/types';
import { formatUtc } from '@/lib/format/date';

interface Props {
  products: Product[];
  canUpdate: boolean;
  canDelete: boolean;
  onDelete: (product: Product) => void;
}

const nameOf = (p: Product) => p.upcDescription ?? `producto ${p.id}`;

/**
 * Columnas del PDF (HU-02, HU-04): tabla en escritorio y lista de tarjetas en móvil. Las acciones
 * de escritura solo aparecen con su permiso; la API decide igual.
 */
export function ProductTable({ products, canUpdate, canDelete, onDelete }: Props) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-panel border border-line bg-surface lg:block">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-surface-2 text-left text-[13px] text-muted">
              <Th>Descripción</Th>
              <Th>UPC</Th>
              <Th>Categoría</Th>
              <Th>Subcategoría</Th>
              <Th>Alta (UTC)</Th>
              <Th>Modificación (UTC)</Th>
              <Th className="text-right">
                <span className="sr-only">Acciones</span>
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
                        href={`/products/${p.id}`}
                        variant="ghost"
                        iconOnly
                        aria-label={`Ver ${nameOf(p)}`}
                        title="Ver"
                      >
                        <Icon name="eye" />
                      </ButtonLink>
                      {canUpdate && (
                        <ButtonLink
                          href={`/products/${p.id}/edit`}
                          variant="ghost"
                          iconOnly
                          aria-label={`Editar ${nameOf(p)}`}
                          title="Editar"
                        >
                          <Icon name="pencil" />
                        </ButtonLink>
                      )}
                      {canDelete && (
                        <Button
                          variant="ghost"
                          iconOnly
                          aria-label={`Eliminar ${nameOf(p)}`}
                          title="Eliminar"
                          className="hover:bg-danger-soft hover:text-danger"
                          onClick={() => onDelete(p)}
                        >
                          <Icon name="trash" />
                        </Button>
                      )}
                    </span>
                  ) : (
                    <ButtonLink
                      href={`/products/${p.id}`}
                      variant="ghost"
                      size="sm"
                      aria-label={`Ver ${nameOf(p)}`}
                    >
                      <Icon name="eye" />
                      Ver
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
              href={`/products/${p.id}`}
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

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th scope="col" className={`px-3.5 py-2.5 font-[650] whitespace-nowrap ${className ?? ''}`}>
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
