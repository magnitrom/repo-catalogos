import { parseProductSearch } from './product-search';

describe('parseProductSearch', () => {
  it.each([undefined, '', '   '])('sin texto (%p) no busca', (q) => {
    expect(parseProductSearch(q)).toBeNull();
  });

  it('quita los espacios alrededor y no busca por UPC si hay letras', () => {
    expect(parseProductSearch(' Azúcar ')).toEqual({ text: 'Azúcar', upcDigits: null });
  });

  it('busca por UPC con los dígitos sin espacios', () => {
    expect(parseProductSearch(' 0104 3321 ')).toEqual({
      text: '0104 3321',
      upcDigits: '01043321',
    });
  });
});
