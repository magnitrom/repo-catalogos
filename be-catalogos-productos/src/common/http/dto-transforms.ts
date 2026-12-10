import { Transform } from 'class-transformer';
import { Patterns } from '../constants';

/** Opción de los filtros de listado: vacío o solo espacios cuenta como parámetro ausente. */
interface BlankOption {
  blankAsAbsent?: boolean;
}

const isBlank = (value: unknown): boolean => typeof value === 'string' && value.trim() === '';

/**
 * Parámetro de listado vacío o de solo espacios → ausente (diseño 012): se aplica el valor por
 * defecto o no se filtra. Solo para query strings; en los cuerpos un texto vacío tiene significado.
 */
export const BlankAsAbsent = () =>
  Transform(({ value }: { value: unknown }) => (isBlank(value) ? undefined : value));

/** Quita los espacios alrededor; un valor que no es texto pasa intacto para que lo rechace `IsString`. */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));

/** Como `Trim`, y además a mayúsculas: los códigos del catálogo son `BEB`, `BEB-AGU`. */
export const TrimUpper = ({ blankAsAbsent }: BlankOption = {}) =>
  Transform(({ value }: { value: unknown }) =>
    blankAsAbsent && isBlank(value)
      ? undefined
      : typeof value === 'string'
        ? value.trim().toUpperCase()
        : value,
  );

/** Como `Trim`, y además a minúsculas: usuarios y códigos de rol se guardan así. */
export const TrimLower = ({ blankAsAbsent }: BlankOption = {}) =>
  Transform(({ value }: { value: unknown }) =>
    blankAsAbsent && isBlank(value)
      ? undefined
      : typeof value === 'string'
        ? value.trim().toLowerCase()
        : value,
  );

/**
 * Entero de la query string: solo dígitos decimales pasan a número y vacío es ausente. `1e3`, `1.5`
 * o un arreglo (parámetro repetido) quedan intactos para que los rechace `IsInt`.
 */
export const ToInt = () =>
  Transform(({ value }: { value: unknown }) =>
    isBlank(value)
      ? undefined
      : typeof value === 'string' && Patterns.NumericId.test(value)
        ? Number(value)
        : value,
  );

/**
 * `'true'` y `'false'` de la query string a booleano y vacío a ausente; otro valor queda para que lo
 * rechace `IsBoolean`.
 */
export const ToBoolean = () =>
  Transform(({ value }: { value: unknown }) =>
    isBlank(value) ? undefined : value === 'true' ? true : value === 'false' ? false : value,
  );
