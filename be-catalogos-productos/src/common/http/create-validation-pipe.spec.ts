import type { ValidationError } from '@nestjs/common';
import { findNullCharPath, toFieldErrors } from './create-validation-pipe';

const error = (property: string, constraints: Record<string, string>): ValidationError => ({
  property,
  constraints,
  children: [],
});

describe('toFieldErrors', () => {
  it('no repite un mismo par campo y mensaje', () => {
    const repeated = error('page', {
      isInt: 'fuera de rango',
      min: 'fuera de rango',
      max: 'fuera de rango',
    });
    expect(toFieldErrors([repeated])).toEqual([{ field: 'page', message: 'fuera de rango' }]);
  });

  it('conserva mensajes distintos del mismo campo', () => {
    const two = error('upcCode', { isString: 'debe ser texto', matches: 'debe tener 12 dígitos' });
    expect(toFieldErrors([two])).toEqual([
      { field: 'upcCode', message: 'debe ser texto' },
      { field: 'upcCode', message: 'debe tener 12 dígitos' },
    ]);
  });
});

describe('findNullCharPath', () => {
  it('encuentra el carácter nulo en un texto, un objeto anidado o una lista', () => {
    expect(findNullCharPath('a\u0000b', 'id')).toBe('id');
    expect(findNullCharPath({ a: { b: 'x\u0000' } })).toBe('a.b');
    expect(findNullCharPath({ permissions: ['ok', 'x\u0000'] })).toBe('permissions.1');
  });

  it('no encuentra nada en textos limpios ni en valores que no son texto', () => {
    expect(findNullCharPath({ q: 'azúcar', page: 2, active: true, none: null })).toBeUndefined();
    expect(findNullCharPath(undefined, 'q')).toBeUndefined();
  });
});
