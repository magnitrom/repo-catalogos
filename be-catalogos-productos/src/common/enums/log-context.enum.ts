/** Contexto que acompaña cada línea de log. */
export enum LogContext {
  Load = 'db:load',
  ResetPassword = 'user:reset-password',
  Imports = 'imports',
}
