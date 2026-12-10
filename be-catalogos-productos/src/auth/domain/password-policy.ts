import { PasswordPolicy, Patterns } from '../../common/constants';
import { WeakPasswordError } from './auth.errors';

const utf8 = new TextEncoder();

/** Política de contraseñas nuevas (diseño HU-03, 5.6). @throws WeakPasswordError */
export function assertPasswordPolicy(candidate: string): void {
  const ok =
    candidate.length >= PasswordPolicy.MinLength &&
    utf8.encode(candidate).length <= PasswordPolicy.MaxBytes &&
    Patterns.PasswordLetter.test(candidate) &&
    Patterns.PasswordDigit.test(candidate);
  if (!ok) throw new WeakPasswordError();
}

export function meetsPasswordPolicy(candidate: string): boolean {
  try {
    assertPasswordPolicy(candidate);
    return true;
  } catch {
    return false;
  }
}
