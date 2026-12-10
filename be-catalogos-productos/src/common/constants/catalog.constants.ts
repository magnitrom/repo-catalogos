import { CsvColumn } from '../enums/csv-column.enum';

export const UPC_CODE_LENGTH = 12;

/** Límites de un producto: descripción (diseño HU-02, 5.2) e `:id` dentro de `int4`. */
export const ProductLimits = {
  DescriptionMax: 200,
  IdMax: 2_147_483_647,
} as const;

/** Separa el código de la categoría del resto en el código de subcategoría (`BEB-AGU`). */
export const SUB_CATEGORY_SEPARATOR = '-';

/** Cabecera exacta que se espera en el CSV, en orden. */
export const CSV_HEADER: readonly CsvColumn[] = Object.values(CsvColumn);

/** Separador de columnas para mostrar la cabecera en mensajes. */
export const CSV_DELIMITER = ',';
