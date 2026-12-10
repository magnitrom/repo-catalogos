import { DURATION_UNIT_MS } from '../constants/date.constants';
import { Patterns } from '../constants/patterns.constants';
import { ERROR_MESSAGES } from '../messages/error.messages';

/** Convierte `30s`, `15m`, `8h` o `7d` a milisegundos. */
export function parseDuration(value: string): number {
  const match = Patterns.Duration.exec(value);
  const unitMs = match ? DURATION_UNIT_MS[match[2] ?? ''] : undefined;
  if (!match || unitMs === undefined) throw new Error(ERROR_MESSAGES.invalidDuration(value));
  return Number(match[1]) * unitMs;
}
