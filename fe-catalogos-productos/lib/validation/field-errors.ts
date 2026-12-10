import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { isApiError } from '@/core/shared/domain/api-error';

/**
 * Ubica bajo su campo los `details` de un 400 o 409 de la API. Devuelve `true` si ubicó alguno;
 * si no, quien llama muestra el error arriba con su código de seguimiento.
 */
export function placeFieldErrors<T extends FieldValues>(
  error: unknown,
  fields: readonly Path<T>[],
  setError: UseFormSetError<T>,
): boolean {
  if (!isApiError(error)) return false;
  let placed = false;
  for (const field of fields) {
    const message = error.fieldError(field);
    if (!message) continue;
    setError(field, { message }, { shouldFocus: !placed });
    placed = true;
  }
  return placed;
}
