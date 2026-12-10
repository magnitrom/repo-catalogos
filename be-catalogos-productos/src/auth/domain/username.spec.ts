import { normalizeUsername } from './username';

it('normaliza el usuario a minúsculas y sin espacios al borde', () => {
  expect(normalizeUsername('  Admin@Prueba.local ')).toBe('admin@prueba.local');
});
