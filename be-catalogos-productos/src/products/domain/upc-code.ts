import { DomainError } from '../../common/domain/domain-error';

const UPC_PATTERN = /^\d{12}$/;

export class InvalidUpcCodeError extends DomainError {
  readonly code = 'INVALID_UPC_CODE';

  constructor(raw: string) {
    super(`El código UPC "${raw}" no es válido: debe tener exactamente 12 dígitos`);
  }
}

/**
 * Código UPC: texto de exactamente 12 dígitos. Es un identificador, no un número: se conservan los
 * ceros iniciales (ADR-013).
 */
export class UpcCode {
  private constructor(readonly value: string) {}

  static isValid(raw: string): boolean {
    return UPC_PATTERN.test(raw);
  }

  /** @throws InvalidUpcCodeError si `raw` no tiene exactamente 12 dígitos. */
  static parse(raw: string): UpcCode {
    if (!UpcCode.isValid(raw)) throw new InvalidUpcCodeError(raw);
    return new UpcCode(raw);
  }
}
