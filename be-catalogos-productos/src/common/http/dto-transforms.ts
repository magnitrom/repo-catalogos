import { Transform } from 'class-transformer';
import { Patterns } from '../constants';

/** Quita los espacios alrededor; un valor que no es texto pasa intacto para que lo rechace `IsString`. */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));

/** Como `Trim`, y además a mayúsculas: los códigos del catálogo son `BEB`, `BEB-AGU`. */
export const TrimUpper = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  );

/** Como `Trim`, y además a minúsculas: usuarios y códigos de rol se guardan así. */
export const TrimLower = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );

/**
 * Entero de la query string: solo dígitos decimales pasan a número. `1e3`, `1.5` o un arreglo
 * (parámetro repetido) quedan intactos para que los rechace `IsInt`.
 */
export const ToInt = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && Patterns.NumericId.test(value) ? Number(value) : value,
  );

/** `'true'` y `'false'` de la query string a booleano; otro valor queda para que lo rechace `IsBoolean`. */
export const ToBoolean = () =>
  Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  );
