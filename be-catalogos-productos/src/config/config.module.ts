import { ConfigModule } from '@nestjs/config';
import { validate } from './env.validation';

/** Configuración global validada al arrancar (gobernanza 4.6). */
export const AppConfigModule = ConfigModule.forRoot({ isGlobal: true, validate, cache: true });
