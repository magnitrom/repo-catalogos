import { useTranslations } from 'next-intl';
import { isUpc } from '@/common/utils';
import { AisleChip, ProductName } from '@/components/ui/atoms/Chips';
import { Barcode } from '@/components/ui/molecules/Barcode';

interface Props {
  upcCode: string;
  description: string | null;
  categoryCode: string;
  subCategoryCode: string;
  /** Ancho de la barra mínima del código de barras, en píxeles. */
  module?: number;
}

/** Etiqueta de góndola: código de barras real, descripción y pasillo. Riel amarillo arriba. */
export function ShelfLabel({
  upcCode,
  description,
  categoryCode,
  subCategoryCode,
  module = 3,
}: Props) {
  const t = useTranslations('shelfLabel');
  return (
    <div className="rounded-control border border-line border-t-[6px] border-t-signal bg-surface px-6 pt-[22px] pb-5 text-ink">
      {isUpc(upcCode) ? (
        <Barcode upc={upcCode} module={module} />
      ) : (
        <p className="grid h-28 place-items-center rounded-control border border-dashed border-line-strong text-center text-sm text-muted">
          {t('barcodePending')}
        </p>
      )}
      <p className="mt-3.5 text-[19px] leading-6 font-[750] [font-stretch:108%]">
        <ProductName description={description} />
      </p>
      {categoryCode && (
        <p className="mt-2 flex items-center gap-2.5 text-sm text-muted">
          <AisleChip code={categoryCode} />
          <span>{subCategoryCode}</span>
        </p>
      )}
    </div>
  );
}
