import { parseDuration } from './duration';

describe('parseDuration', () => {
  it.each([
    ['30s', 30_000],
    ['15m', 900_000],
    ['8h', 28_800_000],
    ['7d', 604_800_000],
  ])('convierte %s a %i ms', (value, ms) => {
    expect(parseDuration(value)).toBe(ms);
  });

  it.each(['15', '1w', '', 'm15', '1.5h'])('rechaza el formato inválido "%s"', (value) => {
    expect(() => parseDuration(value)).toThrow(value === '' ? /""/ : new RegExp(value));
  });
});
