import { ImportOutcome, ImportReason } from '../../common/enums';
import { evaluateRow, type RawRow, type RowEvaluation } from './import-policy';

/** Construye una fila cruda a partir de una línea simple del CSV (sin comillas). */
const row = (line: number, csv: string): RawRow => ({ line, fields: csv.split(',') });

const codes = (r: RowEvaluation): ImportReason[] => r.reasons.map((x) => x.code);

describe('evaluateRow (política de importación)', () => {
  it('acepta una fila limpia (Id 1)', () => {
    const r = evaluateRow(
      row(
        2,
        '1,Bebida Energizante Sin Azúcar 473ml Pack 6,795106933306,BEB,BEB-ENE,2025-11-26T17:03:38Z,2025-11-30T17:03:38Z,dhernandez,kmartinez',
      ),
    );
    expect(r.outcome).toBe(ImportOutcome.Accepted);
    expect(r.reasons).toEqual([]);
    expect(r.row).toEqual({
      sourceId: 1,
      upcDescription: 'Bebida Energizante Sin Azúcar 473ml Pack 6',
      upcCode: '795106933306',
      categoryCode: 'BEB',
      subCategoryCode: 'BEB-ENE',
      dateAdded: new Date('2025-11-26T17:03:38Z'),
      updatedDate: new Date('2025-11-30T17:03:38Z'),
      addedBy: 'dhernandez',
      modifiedBy: 'kmartinez',
    });
  });

  it('acepta un UPC con cero inicial sin alterarlo (Id 102)', () => {
    const r = evaluateRow(
      row(
        24,
        '102,Agua Mineral 1.5L,010433218194,BEB,BEB-AGU,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,mrivera,mrivera',
      ),
    );
    expect(r.outcome).toBe(ImportOutcome.Accepted);
    expect(r.row?.upcCode).toBe('010433218194');
  });

  it('normaliza espacios en el UPC (Id 107)', () => {
    const r = evaluateRow(
      row(
        54,
        '107,Pan Integral 600g, 863794026546 ,PAN,PAN-MOL,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,jlopez,jlopez',
      ),
    );
    expect(r.outcome).toBe(ImportOutcome.Normalized);
    expect(r.row?.upcCode).toBe('863794026546');
    expect(codes(r)).toEqual([ImportReason.TrimmedSpaces]);
    expect(r.reasons[0]?.message).toMatch(/UpcCode/);
  });

  it('normaliza códigos en minúsculas (Id 108)', () => {
    const r = evaluateRow(
      row(
        62,
        '108,Yogur Bebible Fresa 1L,235116155942,lac,lac-yog,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,kmartinez,kmartinez',
      ),
    );
    expect(r.outcome).toBe(ImportOutcome.Normalized);
    expect(r.row?.categoryCode).toBe('LAC');
    expect(r.row?.subCategoryCode).toBe('LAC-YOG');
    expect(codes(r)).toEqual([ImportReason.UppercasedCodes]);
  });

  it('normaliza una fecha dd/mm/yyyy HH:mm asumiendo UTC (Id 116)', () => {
    const r = evaluateRow(
      row(
        106,
        '116,Croissant Mantequilla 2u,489638346573,PAN,PAN-DUL,15/03/2026 10:00,2026-04-02T18:45:00Z,kmartinez,kmartinez',
      ),
    );
    expect(r.outcome).toBe(ImportOutcome.Normalized);
    expect(r.row?.dateAdded).toEqual(new Date('2026-03-15T10:00:00Z'));
    expect(codes(r)).toEqual([ImportReason.DateConverted]);
    expect(r.reasons[0]?.message).toMatch(/UTC/);
  });

  it('acepta con observaciones una descripción vacía y la guarda como null (Id 111)', () => {
    const r = evaluateRow(
      row(
        76,
        '111,,276483503059,SNK,SNK-NUE,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,jlopez,jlopez',
      ),
    );
    expect(r.outcome).toBe(ImportOutcome.AcceptedWithObservations);
    expect(r.row?.upcDescription).toBeNull();
    expect(codes(r)).toEqual([ImportReason.EmptyDescription]);
  });

  it('deduce la categoría vacía del prefijo de la subcategoría, con observación (Id 113)', () => {
    const r = evaluateRow(
      row(
        86,
        '113,Toallas de Cocina 2 Rollos,451462704829,,LIM-PAP,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,acastro,acastro',
      ),
    );
    expect(r.outcome).toBe(ImportOutcome.AcceptedWithObservations);
    expect(r.row?.categoryCode).toBe('LIM');
    expect(codes(r)).toEqual([ImportReason.CategoryDeduced]);
  });

  it('conserva las fechas cuando la modificación es anterior al alta, con observación (Id 117)', () => {
    const r = evaluateRow(
      row(
        111,
        '117,Bebida Energizante Mango 250ml,871331509834,BEB,BEB-ENE,2026-06-20T10:00:00Z,2026-01-05T09:00:00Z,dhernandez,acastro',
      ),
    );
    expect(r.outcome).toBe(ImportOutcome.AcceptedWithObservations);
    expect(r.row?.dateAdded).toEqual(new Date('2026-06-20T10:00:00Z'));
    expect(r.row?.updatedDate).toEqual(new Date('2026-01-05T09:00:00Z'));
    expect(codes(r)).toEqual([ImportReason.UpdatedBeforeAdded]);
  });

  it.each([
    [
      32,
      '103,Agua Mineral 1.5L Pack 6,10433218194,BEB,BEB-AGU,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,mrivera,mrivera',
      ImportReason.InvalidUpcCode,
    ],
    [
      39,
      '104,Queso Crema 200g,4.24E+11,LAC,LAC-QUE,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,kmartinez,kmartinez',
      ImportReason.InvalidUpcCode,
    ],
    [
      45,
      '105,Detergente Líquido 3L,32871O122691,LIM,LIM-DET,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,acastro,acastro',
      ImportReason.InvalidUpcCode,
    ],
    [
      81,
      '112,Leche Deslactosada 1L,166978480180,BEB,LAC-LEC,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,dhernandez,dhernandez',
      ImportReason.CategoryContradiction,
    ],
    [
      91,
      '114,Nachos Queso 200g,814893252886,SNK,,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,mrivera,mrivera',
      ImportReason.MissingSubCategory,
    ],
    [
      101,
      '115,Pan Dulce Concha 4u,911718227828,PAN,PAN-DUL,2026-02-30T10:00:00Z,2026-04-02T18:45:00Z,kmartinez,kmartinez',
      ImportReason.InvalidDate,
    ],
    [
      116,
      '118,Cereal Maíz Azucarado 500g, Pack 2,930103105183,SNK,SNK-GAL,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,jlopez,jlopez',
      ImportReason.ColumnCount,
    ],
    [
      999,
      '900,Prueba,123456789012,BEB,BEB_AGU,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,a,a',
      ImportReason.InvalidSubCategoryFormat,
    ],
  ])('rechaza la fila de la línea %i con su motivo', (line, csv, reason) => {
    const r = evaluateRow(row(line, csv));
    expect(r.outcome).toBe(ImportOutcome.Rejected);
    expect(r.row).toBeNull();
    expect(codes(r)).toEqual([reason]);
    expect(r.original).toEqual(csv.split(','));
  });
});

describe('evaluateRow con un orden de columnas propio', () => {
  const layout = { columnCount: 8, indexes: [null, 1, 0, 7, 2, 3, 4, 5, 6] };
  const cells = [
    '778100434956',
    'Leche',
    'LAC-LEC',
    '2026-01-19T13:52:50Z',
    '2026-01-31T14:36:50Z',
    'a',
    'b',
    'LAC',
  ];

  it('evalúa la fila reordenada y conserva las celdas originales', () => {
    const e = evaluateRow({ line: 2, fields: cells }, layout);
    expect(e.row).toMatchObject({ upcCode: '778100434956', categoryCode: 'LAC', sourceId: null });
    expect(e.original).toEqual(cells);
    expect(e.sourceId).toBe('');
  });

  it('un Id de origen o una descripción sin columna no dejan observación', () => {
    const noDescription = { columnCount: 8, indexes: [null, null, 0, 7, 2, 3, 4, 5, 6] };
    const e = evaluateRow({ line: 2, fields: cells }, noDescription);
    expect(e.outcome).toBe(ImportOutcome.Accepted);
    expect(e.row?.upcDescription).toBeNull();
  });

  it('compara la cantidad de celdas contra el encabezado del archivo', () => {
    const e = evaluateRow({ line: 3, fields: [...cells, 'x'] }, layout);
    expect(e.outcome).toBe(ImportOutcome.Rejected);
    expect(e.reasons[0]?.code).toBe(ImportReason.ColumnCount);
    expect(e.reasons[0]?.message).toContain('8');
  });
});
