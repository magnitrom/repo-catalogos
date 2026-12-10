import { escapeLike } from './sql-like';

describe('escapeLike', () => {
  it('vuelve literales los comodines de LIKE y la barra de escape', () => {
    expect(escapeLike('50%_a\\b')).toBe('50\\%\\_a\\\\b');
  });

  it('deja intacto el texto sin comodines', () => {
    expect(escapeLike('Azúcar')).toBe('Azúcar');
  });
});
