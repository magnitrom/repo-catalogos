import type { ValidationError } from '@nestjs/common';
import { PayloadLimits } from '../constants';
import { VALIDATION_MESSAGES as V } from '../messages';
import { findInputProblem, toFieldErrors } from './create-validation-pipe';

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

describe('findInputProblem', () => {
  const nul = V.nullChar();

  it('encuentra el carácter nulo en un texto, un objeto anidado o una lista', () => {
    expect(findInputProblem('a\u0000b', 'id')).toEqual({ field: 'id', message: nul });
    expect(findInputProblem({ a: { b: 'x\u0000' } })).toEqual({ field: 'a.b', message: nul });
    expect(findInputProblem({ permissions: ['ok', 'x\u0000'] })).toEqual({
      field: 'permissions.1',
      message: nul,
    });
  });

  it('no encuentra nada en textos limpios ni en valores que no son texto', () => {
    expect(findInputProblem({ q: 'azúcar', page: 2, active: true, none: null })).toBeUndefined();
    expect(findInputProblem(undefined, 'q')).toBeUndefined();
  });

  it('rechaza un anidamiento más profundo que el límite sin desbordar la pila', () => {
    const nest = (levels: number): unknown => {
      let value: unknown = 'x';
      for (let i = 0; i < levels; i++) value = [value];
      return value;
    };
    expect(findInputProblem({ a: nest(PayloadLimits.MaxDepth - 1) })).toBeUndefined();
    const deep = findInputProblem({ a: nest(100_000) });
    expect(deep?.message).toBe(V.tooDeep());
    expect(deep?.field.startsWith('a.0')).toBe(true);
  });
});
