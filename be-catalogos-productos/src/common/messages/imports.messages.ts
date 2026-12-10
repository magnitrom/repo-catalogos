import { DomainErrorCode } from '../enums/domain-error-code.enum';

/** Mensajes de la carga por la web (diseño 015). */
export const IMPORT_ERROR_MESSAGES = {
  [DomainErrorCode.ImportInProgress]: 'Ya hay una carga en proceso; espera a que termine',
  [DomainErrorCode.ImportNotFound]: 'La carga no existe',
  [DomainErrorCode.ImportNotFinished]: 'La carga sigue en proceso; el reporte estará al terminar',
} as const;

/** Problemas del archivo o del mapeo de `POST /imports`; van en `details`. */
export const IMPORT_FILE_MESSAGES = {
  invalid: 'El archivo o el mapeo no se pueden cargar',
  missingFile: 'falta el archivo',
  notCsv: (extension: string) => `debe ser un archivo ${extension}`,
  empty: 'el archivo está vacío',
  notUtf8: 'el archivo no está en UTF-8',
  unreadable: (line: number) =>
    `el archivo no se pudo leer como CSV (revisa las comillas cerca de la línea ${line})`,
  headerOnly: 'el archivo solo tiene el encabezado',
  tooManyRows: (max: number) => `el archivo supera las ${max} filas`,
  referenceHeader: (expected: string) =>
    `sin mapeo, el encabezado debe ser el de referencia: ${expected}`,
  mappingNotJson: 'debe ser un objeto JSON de campo → índice de columna',
  unknownField: 'no es un campo del producto',
  requiredField: 'es obligatorio: elige la columna que lo llena',
  columnOutOfRange: (count: number) => `debe ser un índice de columna entre 0 y ${count - 1}`,
  columnRepeated: (field: string) => `usa la misma columna que ${field}`,
  /** `failure` de una carga que quedó en proceso cuando la API se detuvo. */
  interrupted: 'La API se reinició durante la carga; no se guardó ninguna fila',
  /** Error interno: la carga se cerró por otro lado (un reinicio) antes de confirmar. */
  notOpen: (id: number) => `La carga ${id} ya no está en proceso`,
  /** Log: al arrancar no se pudieron cerrar las cargas interrumpidas. */
  recoveryFailed: 'No se pudieron marcar como fallidas las cargas interrumpidas',
  /** Log de una carga que falló en segundo plano. */
  backgroundFailure: (id: number) => `La carga ${id} falló y quedó como fallida`,
  /** `failure` de una carga que no se pudo guardar. */
  failed: 'No se pudo guardar la carga; no se guardó ninguna fila. Inténtalo de nuevo.',
} as const;
