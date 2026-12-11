import type { JSX } from 'react';
import { ITEMS, type IconShape, type ItemId } from '../../content/items';

const INK = '#2b2420';
const LINE = { stroke: INK, strokeWidth: 1.5, strokeLinejoin: 'round' as const };

/** Each product drawn in a 32×32 box: `body` is the packaging, `mark` the label or detail. */
const SHAPES: Readonly<Record<IconShape, (body: string, mark: string) => JSX.Element>> = {
  pillow: (b, m) => (
    <>
      <path
        d="M4 10 L7 8 L10 10 L13 8 L16 10 L19 8 L22 10 L25 8 L28 10 V22 L25 24 L22 22 L19 24 L16 22 L13 24 L10 22 L7 24 L4 22 Z"
        fill={b}
        {...LINE}
      />
      <ellipse cx="16" cy="16" rx="7" ry="4" fill={m} />
    </>
  ),
  bag: (b, m) => (
    <>
      <path d="M9 7 H23 L22 10 Q27 15 26 27 H6 Q5 15 10 10 Z" fill={b} {...LINE} />
      <rect x="7" y="16" width="18" height="5" fill={m} />
    </>
  ),
  bottle: (b, m) => (
    <>
      <rect x="13" y="3" width="6" height="4" rx="1" fill={m} {...LINE} />
      <path
        d="M13 7 H19 V11 Q23 12 23 16 V27 Q23 29 21 29 H11 Q9 29 9 27 V16 Q9 12 13 11 Z"
        fill={b}
        {...LINE}
      />
      <rect x="9" y="17" width="14" height="6" fill={m} />
    </>
  ),
  sachet: (b, m) => (
    <>
      <path d="M8 6 L10 4 L12 6 L14 4 L16 6 L18 4 L20 6 L22 4 L24 6 V28 H8 Z" fill={b} {...LINE} />
      <circle cx="16" cy="17" r="5" fill={m} />
    </>
  ),
  box: (b, m) => (
    <>
      <rect x="5" y="9" width="22" height="18" rx="2" fill={b} {...LINE} />
      <rect x="5" y="15" width="22" height="5" fill={m} />
    </>
  ),
  carton: (b, m) => (
    <>
      <path d="M9 11 L12 6 H20 L23 11 V28 H9 Z" fill={b} {...LINE} />
      <path d="M20 6 L22 2" stroke={m} strokeWidth="2" strokeLinecap="round" />
      <rect x="11" y="16" width="10" height="7" rx="1" fill={m} />
    </>
  ),
  cup: (b, m) => (
    <>
      <path d="M8 9 H24 L22 28 H10 Z" fill={b} {...LINE} />
      <path d="M17 9 L21 2" stroke={m} strokeWidth="2.5" strokeLinecap="round" />
      <rect x="7" y="7" width="18" height="3" rx="1.5" fill={m} {...LINE} />
    </>
  ),
  egg: (b, m) => (
    <>
      <ellipse cx="16" cy="18" rx="9" ry="11" fill={b} {...LINE} />
      <ellipse cx="13" cy="13" rx="2.5" ry="3.5" fill={m} opacity="0.7" />
    </>
  ),
  bar: (b, m) => (
    <>
      <rect
        x="4"
        y="11"
        width="24"
        height="10"
        rx="2"
        fill={b}
        {...LINE}
        transform="rotate(-15 16 16)"
      />
      <path
        d="M9 13 V21 M14 12 V20 M19 11 V19"
        stroke={m}
        strokeWidth="2"
        transform="rotate(-15 16 16)"
      />
    </>
  ),
  candle: (b, m) => (
    <>
      <path d="M16 3 Q20 8 16 11 Q12 8 16 3 Z" fill={m} {...LINE} />
      <rect x="12" y="12" width="8" height="17" rx="1" fill={b} {...LINE} />
    </>
  ),
  can: (b, m) => (
    <>
      <path d="M6 10 V24 Q16 30 26 24 V10" fill={b} {...LINE} />
      <ellipse cx="16" cy="10" rx="10" ry="4" fill={m} {...LINE} />
      <path d="M6 17 Q16 22 26 17" stroke={m} strokeWidth="2" fill="none" />
    </>
  ),
  tube: (b, m) => (
    <>
      <path d="M6 12 H22 L27 14 V18 L22 20 H6 Z" fill={b} {...LINE} transform="rotate(-20 16 16)" />
      <rect x="3" y="13" width="4" height="6" fill={m} {...LINE} transform="rotate(-20 16 16)" />
    </>
  ),
  battery: (b, m) => (
    <>
      <rect x="9" y="6" width="14" height="23" rx="2" fill={b} {...LINE} />
      <rect x="13" y="3" width="6" height="3" fill={m} {...LINE} />
      <rect x="9" y="11" width="14" height="5" fill={m} />
    </>
  ),
  coil: (b, m) => (
    <>
      <circle cx="16" cy="16" r="12" fill={b} {...LINE} />
      <path
        d="M16 16 m0 -2 a2 2 0 1 1 -2 2 a4 4 0 1 1 4 4 a6 6 0 1 1 -6 -6 a8 8 0 1 1 8 8"
        fill="none"
        stroke={m}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  ),
  gas: (b, m) => (
    <>
      <rect x="13" y="2" width="6" height="5" fill={m} {...LINE} />
      <path d="M8 12 Q8 7 16 7 Q24 7 24 12 V27 Q24 29 22 29 H10 Q8 29 8 27 Z" fill={b} {...LINE} />
      <rect x="8" y="17" width="16" height="3" fill={m} />
    </>
  ),
  card: (b, m) => (
    <>
      <rect x="4" y="8" width="24" height="16" rx="3" fill={b} {...LINE} />
      <rect x="8" y="12" width="7" height="5" rx="1" fill={m} />
      <path d="M8 20 H24" stroke={m} strokeWidth="1.5" />
    </>
  ),
  flag: (b, m) => (
    <>
      <path d="M8 3 V29" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <rect x="9" y="5" width="18" height="6" fill={m} {...LINE} />
      <rect x="9" y="11" width="18" height="6" fill={b} {...LINE} />
    </>
  ),
  cube: (b, m) => (
    <>
      <path d="M16 4 L27 9 V22 L16 28 L5 22 V9 Z" fill={b} {...LINE} />
      <path d="M5 9 L16 14 L27 9 M16 14 V28" stroke={m} strokeWidth="1.5" fill="none" />
    </>
  ),
  bread: (b, m) => (
    <>
      <path d="M5 26 V15 Q5 7 16 7 Q27 7 27 15 V26 Z" fill={b} {...LINE} />
      <path
        d="M11 12 L13 16 M16 11 L18 15 M21 12 L23 16"
        stroke={m}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  ),
  candy: (b, m) => (
    <>
      <path d="M3 11 L9 14 V18 L3 21 Z M29 11 L23 14 V18 L29 21 Z" fill={m} {...LINE} />
      <ellipse cx="16" cy="16" rx="8" ry="6" fill={b} {...LINE} />
    </>
  ),
  matches: (b, m) => (
    <>
      <rect x="5" y="12" width="22" height="14" rx="2" fill={b} {...LINE} />
      <path d="M10 12 L20 4" stroke="#e8c48a" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="20.5" cy="3.8" r="2.4" fill={m} {...LINE} />
      <rect x="5" y="17" width="22" height="3" fill={m} />
    </>
  ),
};

/** Inline SVG picture of a product; decorative unless `label` is given. */
export function ItemIcon({
  itemId,
  size = 32,
  label,
}: {
  readonly itemId: ItemId;
  readonly size?: number;
  readonly label?: string;
}): JSX.Element {
  const { icon } = ITEMS[itemId];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className="shrink-0"
    >
      {SHAPES[icon.shape](icon.bg, icon.fg)}
    </svg>
  );
}
