import { TemporaryPasswordFormat as F } from '../../common/constants';
import { meetsPasswordPolicy } from './password-policy';

/** Entero uniforme en `[0, max)`; la aplicación lo provee desde su `RandomSource`. */
export type RandomInt = (maxExclusive: number) => number;

function draw(randomInt: RandomInt): string {
  return Array.from({ length: F.Groups }, () =>
    Array.from({ length: F.GroupSize }, () => F.Alphabet[randomInt(F.Alphabet.length)]).join(''),
  ).join(F.Separator);
}

/**
 * Contraseña temporal `XXXX-XXXX-XXXX-XXXX` sin caracteres ambiguos. Se repite el sorteo hasta que
 * cumpla la política (uno de cada once sorteos sale sin dígitos).
 */
export function generateTemporaryPassword(randomInt: RandomInt): string {
  let candidate = draw(randomInt);
  while (!meetsPasswordPolicy(candidate)) candidate = draw(randomInt);
  return candidate;
}
