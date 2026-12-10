import { compare, hash } from 'bcrypt';
import { BCRYPT_COST } from '../../common/constants';
import type { PasswordHasher } from '../application/password-hasher.port';

export class BcryptPasswordHasher implements PasswordHasher {
  hash(plain: string): Promise<string> {
    return hash(plain, BCRYPT_COST);
  }

  verify(plain: string, passwordHash: string): Promise<boolean> {
    return compare(plain, passwordHash);
  }
}
