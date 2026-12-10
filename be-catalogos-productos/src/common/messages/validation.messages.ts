import { UPC_CODE_LENGTH } from '../constants/catalog.constants';

/** Lo que class-validator entrega a un mensaje; tipado aquí para no depender de la librería. */
interface ValidationContext {
  property: string;
  constraints: unknown[];
}

/** Mensajes de validación de DTO en español; el campo va en `details[].field`. */
export const VALIDATION_MESSAGES = {
  required: () => 'es obligatorio',
  text: () => 'debe ser texto',
  email: () => 'debe ser un correo válido',
  roleCode: () =>
    'debe empezar con una minúscula y usar solo minúsculas, dígitos y guiones (de 2 a 30 caracteres)',
  list: () => 'debe ser una lista',
  listNotEmpty: () => 'debe tener al menos un elemento',
  boolean: () => 'debe ser verdadero o falso',
  upcCode: () =>
    `debe ser texto de exactamente ${UPC_CODE_LENGTH} dígitos; se conservan los ceros a la izquierda`,
  positiveInteger: () => 'debe ser un entero positivo',
  integerRange: (min: number, max: number) => () =>
    `debe ser un número entero entre ${min} y ${max}`,
  oneOf: (values: readonly string[]) => () => `debe ser uno de: ${values.join(', ')}`,
  nullChar: () => 'contiene un carácter no permitido',
  tooDeep: () => 'tiene demasiados niveles anidados',
  maxLength: ({ constraints }: ValidationContext) =>
    `no puede superar ${String(constraints[0])} caracteres`,
} as const;
