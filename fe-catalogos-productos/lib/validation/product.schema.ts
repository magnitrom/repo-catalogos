import { z } from 'zod';

/** Límite de la descripción en la base. */
export const DESCRIPTION_MAX = 200;

/**
 * Formulario de producto. Valida para la experiencia; la API decide (un 400 o 409 se muestra
 * aunque este esquema lo haya dejado pasar). La auditoría no forma parte del formulario (ADR-014).
 */
export const productFormSchema = z.object({
  upcDescription: z.string().trim().max(DESCRIPTION_MAX, `Máximo ${DESCRIPTION_MAX} caracteres.`),
  upcCode: z
    .string()
    .trim()
    .min(1, 'El código UPC es obligatorio.')
    .regex(/^\d{12}$/, 'El código UPC debe tener exactamente 12 dígitos.'),
  categoryCode: z.string().min(1, 'Elige una categoría.'),
  subCategoryCode: z.string().min(1, 'Elige una subcategoría.'),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

/** Campos del formulario que la API puede señalar en `details`. */
export const PRODUCT_FIELDS = [
  'upcDescription',
  'upcCode',
  'categoryCode',
  'subCategoryCode',
] as const;
