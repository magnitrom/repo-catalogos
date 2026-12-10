import { defineConfig } from 'prisma/config';

// Prisma 7 no lee .env por su cuenta; se carga con la API nativa de Node para no sumar dotenv.
try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: se usan las variables del entorno (CI, contenedor).
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env['DATABASE_URL'] ?? '' },
});
