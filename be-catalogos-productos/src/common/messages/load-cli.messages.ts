/** Textos del comando `npm run db:load`. */
export const LOAD_CLI_MESSAGES = {
  title: 'Carga inicial del catálogo',
  totalRows: 'Filas leídas',
  accepted: 'Aceptadas',
  normalized: 'Normalizadas',
  acceptedWithObservations: 'Aceptadas con observaciones',
  rejected: 'Rechazadas',
  catalogs: (categories: number, subCategories: number) =>
    `Categorías: ${categories} · Subcategorías: ${subCategories}`,
  products: (valid: number, inserted: number, existing: number) =>
    `Productos válidos: ${valid} · insertados: ${inserted} · ya existentes, sin cambios: ${existing}`,
  usersInserted: (users: string[]) =>
    `Usuarios creados: ${users.length ? users.join(', ') : 'ninguno (ya existían)'}`,
  reportPath: (path: string) => `Reporte por fila: ${path}`,
  rowToReview: (line: number, sourceId: string, outcome: string, reasons: string) =>
    `Línea ${line} (Id ${sourceId}) ${outcome}: ${reasons}`,
  failed: 'La carga falló y no se aplicó ningún cambio.',
} as const;
