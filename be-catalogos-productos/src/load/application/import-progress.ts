/** Avance de una carga en proceso. */
export interface LiveProgress {
  processedRows: number;
  totalRows: number;
}

/**
 * Avance en memoria de las cargas en proceso (diseño 015, 4.5). Lo escribe el motor por bloque y lo
 * lee `GET /imports/:id/progress` sin tocar la base. Vive en un solo proceso: con varias instancias
 * habría que moverlo a la base.
 */
export class ImportProgressTracker {
  private readonly live = new Map<number, LiveProgress>();

  update(id: number, processedRows: number, totalRows: number): void {
    this.live.set(id, { processedRows, totalRows });
  }

  get(id: number): LiveProgress | undefined {
    return this.live.get(id);
  }

  clear(id: number): void {
    this.live.delete(id);
  }
}
