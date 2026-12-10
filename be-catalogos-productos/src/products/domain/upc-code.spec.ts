import { InvalidUpcCodeError, UpcCode } from './upc-code';

describe('UpcCode', () => {
  it('acepta 12 dígitos y conserva los ceros iniciales', () => {
    expect(UpcCode.parse('010433218194').value).toBe('010433218194');
  });

  it.each(['10433218194', '4.24E+11', '32871O122691', '', ' 863794026546 '])(
    'rechaza %p',
    (raw) => {
      expect(() => UpcCode.parse(raw)).toThrow(InvalidUpcCodeError);
    },
  );
});
