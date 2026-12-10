import type { ImportReason } from '../../common/enums';
import { IMPORT_MESSAGES, type ImportMessageArgs } from '../../common/messages';

/** Hallazgo sobre una fila: un motivo estable para agrupar y un texto para el reporte. */
export interface ImportFinding {
  code: ImportReason;
  message: string;
}

/** Arma el hallazgo con el texto centralizado de su motivo. */
export function finding<R extends ImportReason>(
  code: R,
  ...args: ImportMessageArgs<R>
): ImportFinding {
  const format = IMPORT_MESSAGES[code] as (...a: ImportMessageArgs<R>) => string;
  return { code, message: format(...args) };
}
