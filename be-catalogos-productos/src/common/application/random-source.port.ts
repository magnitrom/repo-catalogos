/** Fuente de aleatoriedad criptográfica. Inyectable para probar con secuencias fijas. */
export interface RandomSource {
  /** Entero uniforme en `[0, maxExclusive)`. */
  int(maxExclusive: number): number;
}
