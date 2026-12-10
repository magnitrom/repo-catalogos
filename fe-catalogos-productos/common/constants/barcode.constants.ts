/**
 * Codificación UPC-A: patrón L de cada dígito (lado izquierdo). El lado derecho usa su complemento
 * (R). Fuente: GS1 General Specifications, tabla de conjuntos A y C.
 */
export const UPC_A_LEFT_PATTERNS = [
  '0001101',
  '0011001',
  '0010011',
  '0111101',
  '0100011',
  '0110001',
  '0101111',
  '0111011',
  '0110111',
  '0001011',
] as const;

export const UPC_A_GUARD = { Side: '101', Middle: '01010' } as const;

/** Geometría del dibujo, en módulos (ancho de la barra mínima). */
export const BarcodeGeometry = {
  QuietZone: 9,
  TotalModules: 95,
  BarHeight: 26,
  LongBarExtra: 4.5,
  TotalHeightExtra: 8,
  TextBaseline: 6.9,
  FontSize: 6.4,
  GroupTextLength: 27,
  /** Posición horizontal de cada grupo de cifras, desde el fin de la zona en blanco izquierda. */
  TextX: { First: -1.5, LeftGroup: 27.5, RightGroup: 67.5, Last: 96.5 },
  /** Grosor tipográfico de las cifras bajo las barras. */
  FontWeight: 550,
  /** Bits de las guardas y de los dígitos de los extremos, que llevan barras largas. */
  LongBarRanges: [
    [0, 10],
    [45, 50],
    [85, 95],
  ],
} as const;
