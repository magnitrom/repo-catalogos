import { compare, hash } from 'bcrypt';
import type { PasswordHasher } from '../application/password-hasher.port';

/** Costo de bcrypt (ADR-006): ~250 ms por verificación, suficiente contra fuerza bruta. */
export const BCRYPT_COST = 12;

export class BcryptPasswordHasher implements PasswordHasher {
  hash(plain: string): Promise<string> {
    return hash(plain, BCRYPT_COST);
  }

  verify(plain: string, passwordHash: string): Promise<boolean> {
    return compare(plain, passwordHash);
  }
}
