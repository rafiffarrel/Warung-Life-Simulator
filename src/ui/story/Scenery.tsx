import type { JSX } from 'react';
import type { PostcardId, SceneId } from '../../content/story';

export type SceneryId = PostcardId | SceneId;

const INK = '#2b2420';
const CREAM = '#f4e9d4';
const SKY = '#bfe3e0';

/** Rows of little windows across a building front. */
function Windows({
  x,
  y,
  cols,
  rows,
  fill = '#f6d98a',
}: {
  readonly x: number;
  readonly y: number;
  readonly cols: number;
  readonly rows: number;
  readonly fill?: string;
}): JSX.Element {
  const cells = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      cells.push(
        <rect
          key={`${r}-${c}`}
          x={x + c * 22}
          y={y + r * 20}
          width="12"
          height="11"
          rx="1.5"
          fill={fill}
          stroke={INK}
          strokeWidth="1.2"
        />,
      );
    }
  }
  return <g>{cells}</g>;
}

/** A simple standing figure; the cap marks Raka. */
function Person({
  x,
  shirt,
  cap = false,
  gown = false,
}: {
  readonly x: number;
  readonly shirt: string;
  readonly cap?: boolean;
  readonly gown?: boolean;
}): JSX.Element {
  return (
    <g stroke={INK} strokeWidth="1.5">
      <path d={`M${x - 9} 150 q0-30 9-30 q9 0 9 30z`} fill={gown ? '#2b2420' : shirt} />
      <circle cx={x} cy="110" r="9" fill="#d9a074" />
      {cap && <path d={`M${x - 13} 102 l13-6 13 6-13 6z`} fill={INK} />}
    </g>
  );
}

const SCENES: Readonly<Record<SceneryId, () => JSX.Element>> = {
  stasiun: () => (
    <g>
      <rect x="0" y="0" width="320" height="180" fill={SKY} />
      <rect x="20" y="60" width="280" height="70" fill="#e8d2a6" stroke={INK} strokeWidth="2" />
      <path d="M10 60h300l-20-25H30z" fill="#c4643f" stroke={INK} strokeWidth="2" />
      <Windows x={40} y={78} cols={11} rows={1} />
      <rect x="0" y="130" width="320" height="50" fill="#8a8a8a" />
      <path d="M0 150h320M0 165h320" stroke={INK} strokeWidth="2" />
      <rect
        x="40"
        y="105"
        width="150"
        height="40"
        rx="8"
        fill="#2f8f8a"
        stroke={INK}
        strokeWidth="2"
      />
      <Windows x={52} y={113} cols={6} rows={1} fill={CREAM} />
    </g>
  ),
  kampus: () => (
    <g>
      <rect x="0" y="0" width="320" height="180" fill={SKY} />
      <rect x="60" y="45" width="200" height="105" fill="#f4e9d4" stroke={INK} strokeWidth="2" />
      <path d="M50 45h220l-110-30z" fill="#9c4a2c" stroke={INK} strokeWidth="2" />
      <Windows x={78} y={62} cols={8} rows={3} />
      <rect x="145" y="118" width="30" height="32" fill="#7a5236" stroke={INK} strokeWidth="2" />
      <rect x="0" y="150" width="320" height="30" fill="#6fa84a" />
      <circle cx="30" cy="125" r="22" fill="#4f7f33" stroke={INK} strokeWidth="2" />
      <circle cx="292" cy="122" r="25" fill="#4f7f33" stroke={INK} strokeWidth="2" />
    </g>
  ),
  kost: () => (
    <g>
      <rect x="0" y="0" width="320" height="180" fill="#f6e6c8" />
      <rect x="0" y="130" width="320" height="50" fill="#c79a5b" />
      <rect x="30" y="30" width="80" height="60" fill={SKY} stroke={INK} strokeWidth="2" />
      <path d="M70 30v60M30 60h80" stroke={INK} strokeWidth="2" />
      <rect
        x="160"
        y="95"
        width="130"
        height="40"
        rx="4"
        fill="#5fb8b2"
        stroke={INK}
        strokeWidth="2"
      />
      <rect
        x="165"
        y="85"
        width="40"
        height="16"
        rx="5"
        fill={CREAM}
        stroke={INK}
        strokeWidth="1.5"
      />
      <rect x="40" y="100" width="70" height="8" fill="#7a5236" stroke={INK} strokeWidth="1.5" />
      <path d="M48 108v24M102 108v24" stroke={INK} strokeWidth="2" />
      <rect x="55" y="88" width="20" height="12" fill="#e08a63" stroke={INK} strokeWidth="1.2" />
    </g>
  ),
  kafe: () => (
    <g>
      <rect x="0" y="0" width="320" height="180" fill="#3c2e28" />
      <path d="M40 20v20M120 20v20M200 20v20M280 20v20" stroke="#f6d98a" strokeWidth="2" />
      <circle cx="40" cy="44" r="6" fill="#f6d98a" />
      <circle cx="120" cy="44" r="6" fill="#f6d98a" />
      <circle cx="200" cy="44" r="6" fill="#f6d98a" />
      <circle cx="280" cy="44" r="6" fill="#f6d98a" />
      <rect x="0" y="110" width="320" height="70" fill="#7a5236" stroke={INK} strokeWidth="2" />
      <rect
        x="90"
        y="85"
        width="24"
        height="25"
        rx="3"
        fill={CREAM}
        stroke={INK}
        strokeWidth="1.5"
      />
      <path d="M114 92h6v10h-6" fill="none" stroke={INK} strokeWidth="1.5" />
      <path d="M96 78q4-6 0-12M106 78q4-6 0-12" stroke={CREAM} strokeWidth="1.5" fill="none" />
      <rect
        x="180"
        y="70"
        width="90"
        height="40"
        rx="4"
        fill="#5a4d44"
        stroke={INK}
        strokeWidth="2"
      />
    </g>
  ),
  kantor: () => (
    <g>
      <rect x="0" y="0" width="320" height="180" fill="#dfe8ec" />
      <rect x="20" y="20" width="120" height="70" fill={SKY} stroke={INK} strokeWidth="2" />
      <Windows x={30} y={30} cols={5} rows={3} fill="#9fb7c4" />
      <rect x="0" y="120" width="320" height="60" fill="#b9c6cc" />
      <rect x="150" y="95" width="150" height="12" fill="#7a5236" stroke={INK} strokeWidth="2" />
      <rect
        x="190"
        y="60"
        width="60"
        height="38"
        rx="3"
        fill="#2b2420"
        stroke={INK}
        strokeWidth="2"
      />
      <rect x="195" y="65" width="50" height="28" fill="#5fb8b2" />
      <path d="M160 107v30M290 107v30" stroke={INK} strokeWidth="3" />
    </g>
  ),
  piala: () => (
    <g>
      <rect x="0" y="0" width="320" height="180" fill="#2f8f8a" />
      <path d="M0 0l60 180M320 0l-60 180" stroke="#5fb8b2" strokeWidth="18" opacity="0.5" />
      <path d="M130 40h60v30a30 30 0 0 1-60 0z" fill="#f2b632" stroke={INK} strokeWidth="2.5" />
      <path
        d="M130 48h-14a14 14 0 0 0 14 22M190 48h14a14 14 0 0 1-14 22"
        fill="none"
        stroke={INK}
        strokeWidth="2.5"
      />
      <rect x="152" y="100" width="16" height="20" fill="#f2b632" stroke={INK} strokeWidth="2" />
      <rect
        x="132"
        y="120"
        width="56"
        height="16"
        rx="2"
        fill="#7a5236"
        stroke={INK}
        strokeWidth="2"
      />
      <path d="M160 52l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill={CREAM} />
    </g>
  ),
  aula: () => (
    <g>
      <rect x="0" y="0" width="320" height="180" fill="#6b3a52" />
      <rect x="40" y="20" width="240" height="70" fill="#c4643f" stroke={INK} strokeWidth="2" />
      <path d="M40 20q30 40 0 70M280 20q-30 40 0 70" fill="#9c4a2c" stroke={INK} strokeWidth="2" />
      <rect x="0" y="90" width="320" height="90" fill="#7a5236" />
      <rect
        x="130"
        y="55"
        width="60"
        height="35"
        rx="3"
        fill="#f6d98a"
        stroke={INK}
        strokeWidth="2"
      />
      <path d="M0 140h320" stroke={INK} strokeWidth="2" />
    </g>
  ),
  perpustakaan: () => (
    <g>
      <rect x="0" y="0" width="320" height="180" fill="#e8d2a6" />
      {[20, 120, 220].map((x) => (
        <g key={x}>
          <rect x={x} y="15" width="80" height="120" fill="#7a5236" stroke={INK} strokeWidth="2" />
          {[25, 55, 85].map((y) => (
            <g key={y}>
              <rect
                x={x + 6}
                y={y}
                width="10"
                height="26"
                fill="#c4643f"
                stroke={INK}
                strokeWidth="1"
              />
              <rect
                x={x + 18}
                y={y + 4}
                width="9"
                height="22"
                fill="#2f8f8a"
                stroke={INK}
                strokeWidth="1"
              />
              <rect
                x={x + 30}
                y={y}
                width="12"
                height="26"
                fill="#f2b632"
                stroke={INK}
                strokeWidth="1"
              />
              <rect
                x={x + 45}
                y={y + 3}
                width="10"
                height="23"
                fill="#6fa84a"
                stroke={INK}
                strokeWidth="1"
              />
              <rect
                x={x + 58}
                y={y}
                width="14"
                height="26"
                fill={CREAM}
                stroke={INK}
                strokeWidth="1"
              />
            </g>
          ))}
        </g>
      ))}
      <rect x="0" y="135" width="320" height="45" fill="#c79a5b" />
    </g>
  ),
  ruangSidang: () => (
    <g>
      <rect x="0" y="0" width="320" height="180" fill="#d8dcc8" />
      <rect x="60" y="20" width="200" height="60" fill="#2f4f3f" stroke={INK} strokeWidth="3" />
      <path d="M80 40h80M80 55h120" stroke={CREAM} strokeWidth="2" />
      <rect x="30" y="100" width="260" height="20" fill="#7a5236" stroke={INK} strokeWidth="2" />
      <rect x="0" y="140" width="320" height="40" fill="#b8a582" />
      <circle cx="90" cy="92" r="8" fill="#d9a074" stroke={INK} strokeWidth="1.5" />
      <circle cx="160" cy="92" r="8" fill="#d9a074" stroke={INK} strokeWidth="1.5" />
      <circle cx="230" cy="92" r="8" fill="#d9a074" stroke={INK} strokeWidth="1.5" />
    </g>
  ),
  wisuda: () => (
    <g>
      <rect x="0" y="0" width="320" height="180" fill={SKY} />
      <rect x="0" y="150" width="320" height="30" fill="#6fa84a" />
      <rect x="20" y="30" width="280" height="40" fill="#f4e9d4" stroke={INK} strokeWidth="2" />
      <path d="M40 30v40M80 30v40M240 30v40M280 30v40" stroke={INK} strokeWidth="2" />
      <Person x={130} shirt="#2b2420" cap gown />
      <Person x={185} shirt="#2f8f8a" />
      <path
        d="M60 20l4 8M250 18l-3 9M30 50l6 4"
        stroke="#c4643f"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M100 15l3 7M220 40l5 5M290 60l-5 5"
        stroke="#f2b632"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </g>
  ),
  toga: () => (
    <g>
      <rect x="0" y="0" width="320" height="180" fill="#f6e6c8" />
      <path d="M160 40l90 35-90 35-90-35z" fill={INK} stroke={INK} strokeWidth="2" />
      <path d="M110 92v28q50 25 100 0V92" fill="#3c2e28" stroke={INK} strokeWidth="2" />
      <path d="M250 75v45" stroke="#f2b632" strokeWidth="3" />
      <circle cx="250" cy="124" r="6" fill="#f2b632" stroke={INK} strokeWidth="1.5" />
    </g>
  ),
};

/** A small flat illustration used for postcards and story backdrops. */
export function Scenery({
  id,
  className,
}: {
  readonly id: SceneryId;
  readonly className?: string;
}): JSX.Element {
  const Scene = SCENES[id];
  return (
    <svg
      viewBox="0 0 320 180"
      className={className}
      aria-hidden
      preserveAspectRatio="xMidYMid slice"
    >
      <Scene />
    </svg>
  );
}
