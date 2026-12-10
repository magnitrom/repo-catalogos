import { DomainErrorCode } from '../../common/enums';
import { assertPasswordPolicy } from './password-policy';

describe('assertPasswordPolicy', () => {
  it.each(['Segura123', 'contraseña9', 'ÁrbolVerde1', 'a1b2c3d4'])('acepta "%s"', (p) => {
    expect(() => assertPasswordPolicy(p)).not.toThrow();
  });

  it.each(['corta1', 'sinnumeros', '12345678', `a1${'x'.repeat(71)}`])(
    'rechaza "%s" con WEAK_PASSWORD',
    (p) => {
      expect(() => assertPasswordPolicy(p)).toThrow(
        expect.objectContaining({ code: DomainErrorCode.WeakPassword }) as Error,
      );
    },
  );

  it('acepta exactamente 72 bytes', () => {
    expect(() => assertPasswordPolicy(`a1${'x'.repeat(70)}`)).not.toThrow();
  });
});
