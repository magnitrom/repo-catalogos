import { validate } from './env.validation';

const valid = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  PORT: '3000',
  JWT_SECRET: 's',
  JWT_EXPIRES_IN: '15m',
  REFRESH_EXPIRES_IN: '7d',
  COOKIE_SECURE: 'false',
  CORS_ORIGIN: 'http://localhost:3001',
  EXPOSE_ERROR_DETAILS: 'false',
  CSV_PATH: '../data/productos.csv',
  LOG_LEVEL: 'log',
};

describe('validate (configuración)', () => {
  it('acepta una configuración completa y convierte tipos', () => {
    const env = validate(valid);
    expect(env.PORT).toBe(3000);
    expect(env.COOKIE_SECURE).toBe(false);
  });

  it('rechaza una configuración sin DATABASE_URL nombrando la variable', () => {
    const rest: Record<string, unknown> = { ...valid };
    delete rest.DATABASE_URL;
    expect(() => validate(rest)).toThrow(/DATABASE_URL/);
  });

  it('rechaza un booleano mal escrito', () => {
    expect(() => validate({ ...valid, COOKIE_SECURE: 'si' })).toThrow(/COOKIE_SECURE/);
  });
});
