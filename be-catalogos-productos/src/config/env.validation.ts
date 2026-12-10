import { plainToInstance, Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  Matches,
  Max,
  Min,
  validateSync,
} from 'class-validator';
import { DETAIL_SEPARATOR, LIST_SEPARATOR, Patterns } from '../common/constants';
import { LogLevel } from '../common/enums';
import { ERROR_MESSAGES } from '../common/messages';

/** Las variables de entorno llegan como texto; `true`/`false` se convierten a booleano. */
const BOOLEAN_TEXT: Readonly<Record<string, boolean>> = { true: true, false: false };

const toBoolean = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' && value in BOOLEAN_TEXT ? BOOLEAN_TEXT[value] : value;

/** Variables de entorno de la API. Ver `.env.example` y la sección 4.6 de la gobernanza. */
export class EnvironmentVariables {
  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT!: number;

  @IsString()
  @IsNotEmpty()
  JWT_SECRET!: string;

  @Matches(Patterns.Duration)
  JWT_EXPIRES_IN!: string;

  @Matches(Patterns.Duration)
  REFRESH_EXPIRES_IN!: string;

  @Transform(toBoolean)
  @IsBoolean()
  COOKIE_SECURE!: boolean;

  @IsString()
  @IsNotEmpty()
  CORS_ORIGIN!: string;

  @Transform(toBoolean)
  @IsBoolean()
  EXPOSE_ERROR_DETAILS!: boolean;

  @IsString()
  @IsNotEmpty()
  CSV_PATH!: string;

  @IsEnum(LogLevel)
  LOG_LEVEL!: LogLevel;
}

/**
 * Valida la configuración al arrancar. Si falta o es inválida alguna variable, la API no arranca y
 * el mensaje nombra cada variable con su problema.
 */
export function validate(config: Record<string, unknown>): EnvironmentVariables {
  const env = plainToInstance(EnvironmentVariables, config);
  const errors = validateSync(env);
  if (errors.length > 0) {
    const detail = errors
      .map((e) => `${e.property}: ${Object.values(e.constraints ?? {}).join(LIST_SEPARATOR)}`)
      .join(DETAIL_SEPARATOR);
    throw new Error(ERROR_MESSAGES.invalidConfiguration(detail));
  }
  return env;
}
