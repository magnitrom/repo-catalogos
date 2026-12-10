import { CSV_HEADER } from '../../common/constants';
import { ImportField, ImportPart } from '../../common/enums';
import { REFERENCE_LAYOUT, resolveMapping, type MappingResult } from './column-mapping';

const FILE_HEADERS = ['Código', 'Nombre', 'Sub', 'Alta', 'Cambio', 'Creó', 'Editó', 'Cat'];
const FULL = {
  upcCode: 0,
  upcDescription: 1,
  subCategoryCode: 2,
  dateAdded: 3,
  updatedDate: 4,
  addedBy: 5,
  modifiedBy: 6,
  categoryCode: 7,
};
const problemsOf = (r: MappingResult) => ('problems' in r ? r.problems : []);

describe('resolveMapping', () => {
  it('sin mapeo acepta el encabezado de referencia con el orden de la consola', () => {
    const result = resolveMapping([...CSV_HEADER], undefined);
    expect(result).toEqual({
      layout: REFERENCE_LAYOUT,
      names: Object.fromEntries(Object.values(ImportField).map((f, i) => [f, CSV_HEADER[i]])),
    });
  });

  it('un mapeo en blanco cuenta como ausente', () => {
    expect('layout' in resolveMapping([...CSV_HEADER], '  ')).toBe(true);
  });

  it('sin mapeo rechaza otro encabezado y nombra el archivo', () => {
    const problems = problemsOf(resolveMapping(FILE_HEADERS, undefined));
    expect(problems).toEqual([{ field: ImportPart.File, message: expect.any(String) as unknown }]);
  });

  it('reordena según el mapeo y deja vacío un opcional sin columna', () => {
    const result = resolveMapping(FILE_HEADERS, JSON.stringify(FULL));
    if (!('layout' in result)) throw new Error('debía resolver');
    expect(result.layout).toEqual({ columnCount: 8, indexes: [null, 1, 0, 7, 2, 3, 4, 5, 6] });
    expect(result.names[ImportField.SourceId]).toBeNull();
    expect(result.names[ImportField.CategoryCode]).toBe('Cat');
  });

  it('acepta null explícito en un opcional', () => {
    const result = resolveMapping(FILE_HEADERS, JSON.stringify({ ...FULL, categoryCode: null }));
    expect(problemsOf(result)).toEqual([]);
  });

  it('pide cada obligatorio que falta, por campo', () => {
    const rest: Partial<typeof FULL> = { ...FULL };
    delete rest.upcCode;
    delete rest.addedBy;
    const problems = problemsOf(resolveMapping(FILE_HEADERS, JSON.stringify(rest)));
    expect(problems.map((p) => p.field)).toEqual(['mapping.upcCode', 'mapping.addedBy']);
  });

  it('rechaza un índice fuera del encabezado, no entero o de otro tipo', () => {
    for (const bad of [8, -1, 1.5, '1']) {
      const problems = problemsOf(
        resolveMapping(FILE_HEADERS, JSON.stringify({ ...FULL, upcCode: bad })),
      );
      expect(problems.map((p) => p.field)).toEqual(['mapping.upcCode']);
    }
  });

  it('rechaza una columna repetida citando el campo que ya la usa', () => {
    const problems = problemsOf(
      resolveMapping(FILE_HEADERS, JSON.stringify({ ...FULL, modifiedBy: 5 })),
    );
    expect(problems).toEqual([
      { field: 'mapping.modifiedBy', message: expect.stringContaining('addedBy') as unknown },
    ]);
  });

  it('rechaza un campo desconocido', () => {
    const problems = problemsOf(
      resolveMapping(FILE_HEADERS, JSON.stringify({ ...FULL, precio: 1 })),
    );
    expect(problems.map((p) => p.field)).toEqual(['mapping.precio']);
  });

  it('rechaza un mapeo que no es un objeto JSON', () => {
    for (const bad of ['{', '[]', 'null', '3']) {
      expect(problemsOf(resolveMapping(FILE_HEADERS, bad)).map((p) => p.field)).toEqual([
        ImportPart.Mapping,
      ]);
    }
  });
});
