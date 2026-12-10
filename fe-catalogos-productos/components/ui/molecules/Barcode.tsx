import { useTranslations } from 'next-intl';
import { BarcodeGeometry as G, UPC_A_GUARD, UPC_A_LEFT_PATTERNS } from '@/common/constants';
import { groupUpc, isUpc } from '@/common/utils';

const ON = '1';
const OFF = '0';
const L = UPC_A_LEFT_PATTERNS;
const R = L.map((s) => [...s].map((b) => (b === ON ? OFF : ON)).join(''));
/** Dígitos de cada mitad del UPC-A. */
const HALF = 6;

const isLong = (bit: number) => G.LongBarRanges.some(([from, to]) => bit >= from && bit < to);

function bars(upc: string): { x: number; w: number; long: boolean }[] {
  const d = [...upc].map(Number);
  const bits =
    UPC_A_GUARD.Side +
    d
      .slice(0, HALF)
      .map((x) => L[x])
      .join('') +
    UPC_A_GUARD.Middle +
    d
      .slice(HALF)
      .map((x) => R[x])
      .join('') +
    UPC_A_GUARD.Side;
  const out: { x: number; w: number; long: boolean }[] = [];
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] !== ON) continue;
    let w = 1;
    while (bits[i + w] === ON) w++;
    // Guardas y dígitos de los extremos llevan barras largas, como en la etiqueta impresa.
    out.push({ x: i, w, long: isLong(i) });
    i += w - 1;
  }
  return out;
}

/**
 * Código de barras UPC-A dibujado a partir del código guardado. `module` es el ancho de una barra
 * mínima en píxeles. Con un código incompleto no dibuja nada.
 */
export function Barcode({ upc, module = 3 }: { upc: string; module?: number }) {
  const t = useTranslations('shelfLabel');
  if (!isUpc(upc)) return null;
  const m = module;
  const hb = G.BarHeight * m;
  const width = (G.TotalModules + 2 * G.QuietZone) * m;
  const height = hb + G.TotalHeightExtra * m;
  const y = hb + G.TextBaseline * m;
  const x = (offset: number) => (G.QuietZone + offset) * m;
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t('barcodeLabel', { upc: groupUpc(upc) })}
      className="mx-auto block max-w-full"
    >
      <g fill="currentColor">
        {bars(upc).map((b) => (
          <rect
            key={b.x}
            x={x(b.x)}
            y={0}
            width={b.w * m}
            height={b.long ? hb + G.LongBarExtra * m : hb}
          />
        ))}
      </g>
      <g
        fill="currentColor"
        fontSize={G.FontSize * m}
        fontWeight={G.FontWeight}
        className="tabular-nums"
      >
        <text x={x(G.TextX.First)} y={y} textAnchor="end">
          {upc[0]}
        </text>
        <text
          x={x(G.TextX.LeftGroup)}
          y={y}
          textAnchor="middle"
          textLength={G.GroupTextLength * m}
          lengthAdjust="spacing"
        >
          {upc.slice(1, HALF)}
        </text>
        <text
          x={x(G.TextX.RightGroup)}
          y={y}
          textAnchor="middle"
          textLength={G.GroupTextLength * m}
          lengthAdjust="spacing"
        >
          {upc.slice(HALF, -1)}
        </text>
        <text x={x(G.TextX.Last)} y={y} textAnchor="start">
          {upc.at(-1)}
        </text>
      </g>
    </svg>
  );
}
