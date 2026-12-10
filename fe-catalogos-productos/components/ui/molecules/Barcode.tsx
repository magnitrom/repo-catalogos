import { UPC_PATTERN, groupUpc } from '@/lib/format/upc';

// Codificación UPC-A: patrones L a la izquierda y su complemento R a la derecha.
const L = [
  '0001101',
  '0011001',
  '0010011',
  '0111101',
  '0100011',
  '0110001',
  '0101111',
  '0111011',
  '0110111',
  '0001011',
];
const R = L.map((s) => [...s].map((b) => (b === '1' ? '0' : '1')).join(''));
const QUIET = 9;

function bars(upc: string): { x: number; w: number; long: boolean }[] {
  const d = [...upc].map(Number);
  const bits =
    '101' +
    d
      .slice(0, 6)
      .map((x) => L[x])
      .join('') +
    '01010' +
    d
      .slice(6)
      .map((x) => R[x])
      .join('') +
    '101';
  const out: { x: number; w: number; long: boolean }[] = [];
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] !== '1') continue;
    let w = 1;
    while (bits[i + w] === '1') w++;
    // Guardas y dígitos de los extremos llevan barras largas, como en la etiqueta impresa.
    out.push({ x: i, w, long: i < 10 || (i >= 45 && i < 50) || i >= 85 });
    i += w - 1;
  }
  return out;
}

/**
 * Código de barras UPC-A dibujado a partir del código guardado. `module` es el ancho de una barra
 * mínima en píxeles. Con un código incompleto no dibuja nada.
 */
export function Barcode({ upc, module = 3 }: { upc: string; module?: number }) {
  if (!UPC_PATTERN.test(upc)) return null;
  const m = module;
  const hb = 26 * m;
  const width = (95 + 2 * QUIET) * m;
  const height = hb + 8 * m;
  const y = hb + 6.9 * m;
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Código de barras ${groupUpc(upc)}`}
      className="mx-auto block max-w-full"
    >
      <g fill="currentColor">
        {bars(upc).map((b) => (
          <rect
            key={b.x}
            x={(QUIET + b.x) * m}
            y={0}
            width={b.w * m}
            height={b.long ? hb + 4.5 * m : hb}
          />
        ))}
      </g>
      <g
        fill="currentColor"
        fontSize={6.4 * m}
        fontWeight={550}
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        <text x={(QUIET - 1.5) * m} y={y} textAnchor="end">
          {upc[0]}
        </text>
        <text
          x={(QUIET + 27.5) * m}
          y={y}
          textAnchor="middle"
          textLength={27 * m}
          lengthAdjust="spacing"
        >
          {upc.slice(1, 6)}
        </text>
        <text
          x={(QUIET + 67.5) * m}
          y={y}
          textAnchor="middle"
          textLength={27 * m}
          lengthAdjust="spacing"
        >
          {upc.slice(6, 11)}
        </text>
        <text x={(QUIET + 96.5) * m} y={y} textAnchor="start">
          {upc[11]}
        </text>
      </g>
    </svg>
  );
}
