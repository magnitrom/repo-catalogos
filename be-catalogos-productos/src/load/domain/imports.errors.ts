import { DomainError } from '../../common/domain/domain-error';
import { DomainErrorCode } from '../../common/enums';
import { IMPORT_ERROR_MESSAGES, IMPORT_FILE_MESSAGES } from '../../common/messages';
import type { MappingProblem } from './column-mapping';

/** El archivo o el mapeo no sirven; cada problema va en `details` con su campo. */
export class InvalidImportFileError extends DomainError {
  readonly code = DomainErrorCode.InvalidImportFile;

  constructor(readonly problems: readonly MappingProblem[]) {
    super(IMPORT_FILE_MESSAGES.invalid, undefined, problems);
  }
}

export class ImportInProgressError extends DomainError {
  readonly code = DomainErrorCode.ImportInProgress;

  constructor() {
    super(IMPORT_ERROR_MESSAGES[DomainErrorCode.ImportInProgress]);
  }
}

export class ImportNotFoundError extends DomainError {
  readonly code = DomainErrorCode.ImportNotFound;

  constructor() {
    super(IMPORT_ERROR_MESSAGES[DomainErrorCode.ImportNotFound]);
  }
}

export class ImportNotFinishedError extends DomainError {
  readonly code = DomainErrorCode.ImportNotFinished;

  constructor() {
    super(IMPORT_ERROR_MESSAGES[DomainErrorCode.ImportNotFinished]);
  }
}
