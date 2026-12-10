/** Lo que class-validator entrega a un mensaje; tipado aquí para no depender de la librería. */
interface ValidationContext {
  property: string;
  constraints: unknown[];
}

/** Mensajes de validación de DTO en español; el campo va en `details[].field`. */
export const VALIDATION_MESSAGES = {
  required: () => 'es obligatorio',
  text: () => 'debe ser texto',
  maxLength: ({ constraints }: ValidationContext) =>
    `no puede superar ${String(constraints[0])} caracteres`,
} as const;
