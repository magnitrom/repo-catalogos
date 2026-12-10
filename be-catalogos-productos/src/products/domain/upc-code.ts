import { Patterns, UPC_CODE_LENGTH } from '../../common/constants';
import { DomainError } from '../../common/domain/domain-error';
import { DomainErrorCode, ProductField } from '../../common/enums';
import { ERROR_MESSAGES } from '../../common/messages';

export class InvalidUpcCodeError extends DomainError {
  readonly code = DomainErrorCode.InvalidUpcCode;

  constructor(raw: string) {
    super(ERROR_MESSAGES.invalidUpcCode(raw, UPC_CODE_LENGTH), ProductField.UpcCode);
  }
}

/**
 * Código UPC: texto de exactamente 12 dígitos. Es un identificador, no un número: se conservan los
 * ceros iniciales (ADR-013).
 */
export class UpcCode {
  private constructor(readonly value: string) {}

  static isValid(raw: string): boolean {
    return Patterns.UpcCode.test(raw);
  }

  /** @throws InvalidUpcCodeError si `raw` no tiene exactamente 12 dígitos. */
  static parse(raw: string): UpcCode {
    if (!UpcCode.isValid(raw)) throw new InvalidUpcCodeError(raw);
    return new UpcCode(raw);
  }
}
