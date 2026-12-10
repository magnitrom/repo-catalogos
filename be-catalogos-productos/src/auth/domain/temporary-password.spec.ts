import { SequenceRandom } from '../application/auth.test-doubles';
import { assertPasswordPolicy } from './password-policy';
import { generateTemporaryPassword } from './temporary-password';

const FORMAT = /^[A-HJ-NP-Za-km-z2-9]{4}(-[A-HJ-NP-Za-km-z2-9]{4}){3}$/;

describe('generateTemporaryPassword', () => {
  it('genera cuatro grupos de cuatro caracteres sin ambiguos', () => {
    const random = new SequenceRandom([3, 50, 17, 56, 9]);
    const p = generateTemporaryPassword((max) => random.int(max));
    expect(p).toMatch(FORMAT);
    expect(() => assertPasswordPolicy(p)).not.toThrow();
  });

  it('vuelve a generar si la primera no trae dígitos', () => {
    // 16 letras (índice 0 = "A") y luego una secuencia con dígitos (índice 56 = "9").
    const random = new SequenceRandom([...Array<number>(16).fill(0), 56, 1]);
    const p = generateTemporaryPassword((max) => random.int(max));
    expect(p).toMatch(FORMAT);
    expect(p).toMatch(/\d/);
  });
});
