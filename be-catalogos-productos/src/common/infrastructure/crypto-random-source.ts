import { randomInt } from 'node:crypto';
import type { RandomSource } from '../application/random-source.port';

export class CryptoRandomSource implements RandomSource {
  int(maxExclusive: number): number {
    return randomInt(maxExclusive);
  }
}
