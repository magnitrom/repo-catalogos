import { z } from 'zod';
import { Limits, Patterns } from '@/common/constants';
import { translate } from '@/common/i18n/translator';

/**
 * Formulario de producto. Valida para la experiencia; la API decide (un 400 o 409 se muestra
 * aunque este esquema lo haya dejado pasar). La auditoría no forma parte del formulario (ADR-014).
 */
export const productFormSchema = z.object({
  upcDescription: z
    .string()
    .trim()
    .max(
      Limits.DescriptionMax,
      translate('validation.descriptionMax', { max: Limits.DescriptionMax }),
    ),
  upcCode: z
    .string()
    .trim()
    .min(1, translate('validation.upcRequired'))
    .regex(Patterns.UpcCode, translate('validation.upcFormat', { length: Limits.UpcLength })),
  categoryCode: z.string().min(1, translate('validation.categoryRequired')),
  subCategoryCode: z.string().min(1, translate('validation.subcategoryRequired')),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

/** Campos del formulario que la API puede señalar en `details`. */
export const PRODUCT_FIELDS = [
  'upcDescription',
  'upcCode',
  'categoryCode',
  'subCategoryCode',
] as const;
