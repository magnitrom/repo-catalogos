import { offsetOf } from './page';

describe('offsetOf', () => {
  it('salta las filas de las páginas anteriores', () => {
    expect(offsetOf({ page: 3, pageSize: 20 })).toBe(40);
    expect(offsetOf({ page: 1, pageSize: 20 })).toBe(0);
  });
});
