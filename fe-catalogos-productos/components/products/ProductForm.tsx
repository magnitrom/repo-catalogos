'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Button, ButtonLink } from '@/components/ui/atoms/Button';
import { Input, Select } from '@/components/ui/atoms/Input';
import { Alert } from '@/components/ui/molecules/Alert';
import { Field, describedBy } from '@/components/ui/molecules/Field';
import { useCategories, useSubcategories } from '@/hooks/useCatalog';
import { ApiRequestError, describeError } from '@/lib/api/errors';
import type { Product, ProductInput } from '@/lib/contracts/types';
import {
  DESCRIPTION_MAX,
  PRODUCT_FIELDS,
  productFormSchema,
} from '@/lib/validation/product.schema';
import type { ProductFormValues } from '@/lib/validation/product.schema';
import { AuditRecord } from './AuditRecord';
import { ShelfLabel } from './ShelfLabel';

interface Props {
  /** Sin producto: alta. Con producto: edición con su registro de solo lectura. */
  product?: Product;
  cancelHref: string;
  onSubmit: (input: ProductInput) => Promise<void>;
}

/**
 * Formulario de crear y editar (HU-02). Valida para la experiencia y siempre muestra lo que diga
 * la API: un 409 de UPC repetido aparece bajo su campo (ADR-015). Al cambiar la categoría se
 * vacía la subcategoría y se cargan solo las suyas (HU-E3).
 */
export function ProductForm({ product, cancelHref, onSubmit }: Props) {
  const editing = product !== undefined;
  const [apiError, setApiError] = useState<{ message: string; requestId?: string } | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      upcDescription: product?.upcDescription ?? '',
      upcCode: product?.upcCode ?? '',
      categoryCode: product?.categoryCode ?? '',
      subCategoryCode: product?.subCategoryCode ?? '',
    },
  });

  const [description, upcCode, categoryCode, subCategoryCode] = useWatch({
    control,
    name: ['upcDescription', 'upcCode', 'categoryCode', 'subCategoryCode'],
  });
  const categories = useCategories();
  const subcategories = useSubcategories(categoryCode || undefined);

  const submit = handleSubmit(async (values) => {
    setApiError(null);
    try {
      await onSubmit({
        upcDescription: values.upcDescription || null,
        upcCode: values.upcCode,
        categoryCode: values.categoryCode,
        subCategoryCode: values.subCategoryCode,
      });
    } catch (error) {
      if (error instanceof ApiRequestError) {
        const placed = PRODUCT_FIELDS.filter((field) => {
          const message = error.fieldError(field);
          if (message) setError(field, { message }, { shouldFocus: true });
          return Boolean(message);
        });
        if (placed.length > 0) return;
      }
      setApiError(describeError(error));
    }
  });

  const categoryField = register('categoryCode');

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_400px]">
      <form noValidate onSubmit={submit} className="rounded-panel border border-line bg-surface">
        <div className="grid gap-[22px] p-5 sm:p-6">
          {apiError && (
            <Alert
              tone="danger"
              title="No se pudo guardar el producto."
              requestId={apiError.requestId}
            >
              {apiError.message}
            </Alert>
          )}
          <Field
            id="upcDescription"
            label="Descripción"
            optional
            aside={`${description.length} / ${DESCRIPTION_MAX}`}
            error={errors.upcDescription?.message}
          >
            <Input
              id="upcDescription"
              maxLength={DESCRIPTION_MAX}
              placeholder="Ej.: Jugo de Naranja 1L"
              aria-invalid={errors.upcDescription ? true : undefined}
              aria-describedby={describedBy('upcDescription', errors.upcDescription?.message)}
              {...register('upcDescription')}
            />
          </Field>
          <Field
            id="upcCode"
            label="Código UPC"
            help="12 dígitos, con los ceros iniciales."
            error={errors.upcCode?.message}
          >
            <Input
              id="upcCode"
              inputMode="numeric"
              autoComplete="off"
              maxLength={12}
              placeholder="Ej.: 012345678905"
              className="upc tracking-[0.06em]"
              aria-invalid={errors.upcCode ? true : undefined}
              aria-describedby={describedBy('upcCode', errors.upcCode?.message, 'help')}
              {...register('upcCode')}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="categoryCode" label="Categoría" error={errors.categoryCode?.message}>
              <Select
                key={categories.status}
                id="categoryCode"
                disabled={!categories.data}
                aria-invalid={errors.categoryCode ? true : undefined}
                aria-describedby={describedBy('categoryCode', errors.categoryCode?.message)}
                {...categoryField}
                onChange={(e) => {
                  void categoryField.onChange(e);
                  setValue('subCategoryCode', '');
                }}
              >
                <option value="">{categories.data ? 'Elige una categoría' : 'Cargando…'}</option>
                {categories.data?.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              id="subCategoryCode"
              label="Subcategoría"
              help={
                categoryCode ? 'Solo las de la categoría elegida.' : 'Elige antes una categoría.'
              }
              error={errors.subCategoryCode?.message}
            >
              <Select
                key={`${categoryCode}-${subcategories.status}`}
                id="subCategoryCode"
                disabled={!categoryCode || subcategories.status !== 'success'}
                aria-invalid={errors.subCategoryCode ? true : undefined}
                aria-describedby={describedBy(
                  'subCategoryCode',
                  errors.subCategoryCode?.message,
                  'help',
                )}
                {...register('subCategoryCode')}
              >
                <option value="">
                  {categoryCode && subcategories.status === 'loading'
                    ? 'Cargando…'
                    : 'Elige una subcategoría'}
                </option>
                {subcategories.data?.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          {editing && (
            <div>
              <p className="mb-2 text-sm font-[650]">
                Registro <span className="font-normal text-muted">(solo lectura)</span>
              </p>
              <AuditRecord product={product} compact />
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2.5 rounded-b-panel border-t border-line bg-surface-2 px-5 py-4 sm:px-6">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Guardando…' : editing ? 'Guardar cambios' : 'Crear producto'}
          </Button>
          <ButtonLink href={cancelHref} variant="secondary">
            Cancelar
          </ButtonLink>
        </div>
      </form>
      <div>
        <p className="mb-2 text-sm font-[650]">Vista previa de la etiqueta</p>
        <ShelfLabel
          upcCode={upcCode}
          description={description || null}
          categoryCode={categoryCode}
          subCategoryCode={subCategoryCode}
          module={2.9}
        />
        <p className="mt-2.5 text-[13px] leading-[18px] text-muted">
          El código de barras se dibuja en cuanto el código tiene 12 dígitos, para revisar que esté
          bien escrito antes de guardar.
        </p>
      </div>
    </div>
  );
}
