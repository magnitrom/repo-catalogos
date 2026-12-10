import { assertSubCategoryBelongs, normalizeDescription } from './product';
import { SubCategoryMismatchError } from './products.errors';

describe('normalizeDescription', () => {
  it('quita los espacios alrededor', () => {
    expect(normalizeDescription('  Agua mineral  ')).toBe('Agua mineral');
  });

  it.each([undefined, null, '', '   '])('convierte %p en null', (value) => {
    expect(normalizeDescription(value)).toBeNull();
  });
});

describe('assertSubCategoryBelongs', () => {
  it('acepta una subcategoría de la misma categoría', () => {
    expect(() =>
      assertSubCategoryBelongs({ code: 'BEB-AGU', categoryCode: 'BEB' }, 'BEB'),
    ).not.toThrow();
  });

  it('rechaza una subcategoría de otra categoría', () => {
    expect(() => assertSubCategoryBelongs({ code: 'LAC-LEC', categoryCode: 'LAC' }, 'BEB')).toThrow(
      SubCategoryMismatchError,
    );
  });
});
