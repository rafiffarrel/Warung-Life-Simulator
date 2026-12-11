import type { JSX } from 'react';
import type { Weather } from '../../sim/state';

const SUN = '#f2b33d';
const CLOUD = '#f4f1ea';
const CLOUD_DARK = '#8b96a3';
const DROP = '#2f8f8a';

function Cloud({ fill }: { fill: string }): JSX.Element {
  return (
    <path
      d="M7 18h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.1 9.6 4.2 4.2 0 0 0 7 18z"
      fill={fill}
      stroke="#5a4d44"
      strokeWidth="1"
    />
  );
}

function Drops({ count }: { count: number }): JSX.Element {
  return (
    <g stroke={DROP} strokeWidth="1.6" strokeLinecap="round">
      {Array.from({ length: count }, (_, i) => {
        const x = 8 + i * (9 / Math.max(1, count - 1));
        return <line key={i} x1={x} y1={19.5} x2={x - 1.2} y2={22.5} />;
      })}
    </g>
  );
}

/** Small inline weather glyph; the label is provided by the caller. */
export function WeatherIcon({ weather }: { weather: Weather }): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      {weather === 'cerah' && (
        <g>
          <circle cx="12" cy="12" r="4.5" fill={SUN} />
          <g stroke={SUN} strokeWidth="1.8" strokeLinecap="round">
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i * Math.PI) / 4;
              return (
                <line
                  key={i}
                  x1={12 + Math.cos(a) * 7}
                  y1={12 + Math.sin(a) * 7}
                  x2={12 + Math.cos(a) * 9.5}
                  y2={12 + Math.sin(a) * 9.5}
                />
              );
            })}
          </g>
        </g>
      )}
      {weather === 'berawan' && (
        <g>
          <circle cx="15.5" cy="8" r="3.6" fill={SUN} />
          <Cloud fill={CLOUD} />
        </g>
      )}
      {weather === 'hujan' && (
        <g transform="translate(0 -2)">
          <Cloud fill={CLOUD} />
          <Drops count={3} />
        </g>
      )}
      {weather === 'hujanDeras' && (
        <g transform="translate(0 -2)">
          <Cloud fill={CLOUD_DARK} />
          <Drops count={5} />
        </g>
      )}
    </svg>
  );
}
