'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Button, ButtonLink } from '@/components/ui/atoms/Button';
import { Input, Select } from '@/components/ui/atoms/Input';
import { Alert } from '@/components/ui/molecules/Alert';
import { Field, describedBy } from '@/components/ui/molecules/Field';
import { Limits } from '@/common/constants';
import type { Product, ProductInput } from '@/core/products/domain/product';
import { isApiError } from '@/core/shared/domain/api-error';
import { useCategories, useSubcategories } from '@/hooks/useCatalog';
import { useDescribeError } from '@/hooks/useDescribeError';
import type { ErrorDescription } from '@/hooks/useDescribeError';
import { PRODUCT_FIELDS, productFormSchema } from '@/lib/validation/product.schema';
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
  const t = useTranslations();
  const describeError = useDescribeError();
  const editing = product !== undefined;
  const [apiError, setApiError] = useState<ErrorDescription | null>(null);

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
      if (isApiError(error)) {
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
            <Alert tone="danger" title={t('productForm.saveFailed')} requestId={apiError.requestId}>
              {apiError.message}
            </Alert>
          )}
          <Field
            id="upcDescription"
            label={t('productForm.description')}
            optional
            aside={t('productForm.counter', {
              count: description.length,
              max: Limits.DescriptionMax,
            })}
            error={errors.upcDescription?.message}
          >
            <Input
              id="upcDescription"
              maxLength={Limits.DescriptionMax}
              placeholder={t('productForm.descriptionPlaceholder')}
              aria-invalid={errors.upcDescription ? true : undefined}
              aria-describedby={describedBy('upcDescription', errors.upcDescription?.message)}
              {...register('upcDescription')}
            />
          </Field>
          <Field
            id="upcCode"
            label={t('productForm.upcCode')}
            help={editing ? t('productForm.upcLocked') : t('productForm.upcHelp')}
            error={errors.upcCode?.message}
          >
            <Input
              id="upcCode"
              // El UPC identifica el producto: se fija en el alta y la API rechaza cambiarlo (ADR-021).
              readOnly={editing}
              inputMode="numeric"
              autoComplete="off"
              maxLength={Limits.UpcLength}
              placeholder={t('productForm.upcPlaceholder')}
              className="upc tracking-[0.06em]"
              aria-invalid={errors.upcCode ? true : undefined}
              aria-describedby={describedBy('upcCode', errors.upcCode?.message, 'help')}
              {...register('upcCode')}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="categoryCode"
              label={t('productForm.category')}
              error={errors.categoryCode?.message}
            >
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
                <option value="">
                  {categories.data ? t('productForm.categoryPlaceholder') : t('common.loading')}
                </option>
                {categories.data?.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              id="subCategoryCode"
              label={t('productForm.subcategory')}
              help={
                categoryCode
                  ? t('productForm.subcategoryHelp')
                  : t('productForm.subcategoryHelpEmpty')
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
                    ? t('common.loading')
                    : t('productForm.subcategoryPlaceholder')}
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
                {t('productForm.record')}{' '}
                <span className="font-normal text-muted">{t('common.readOnly')}</span>
              </p>
              <AuditRecord product={product} compact />
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2.5 rounded-b-panel border-t border-line bg-surface-2 px-5 py-4 sm:px-6">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? t('common.saving')
              : editing
                ? t('common.save')
                : t('productForm.create')}
          </Button>
          <ButtonLink href={cancelHref} variant="secondary">
            {t('common.cancel')}
          </ButtonLink>
        </div>
      </form>
      <div>
        <p className="mb-2 text-sm font-[650]">{t('productForm.preview')}</p>
        <ShelfLabel
          upcCode={upcCode}
          description={description || null}
          categoryCode={categoryCode}
          subCategoryCode={subCategoryCode}
          module={2.9}
        />
        <p className="mt-2.5 text-[13px] leading-[18px] text-muted">
          {t('productForm.previewHelp')}
        </p>
      </div>
    </div>
  );
}
