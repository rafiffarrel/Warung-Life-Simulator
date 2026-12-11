import { useMemo, type JSX } from 'react';
import { WORLD } from '../../config/game';
import {
  BUILDINGS,
  LAPANGAN,
  LOCATIONS,
  MAIN_ROAD,
  PATHS,
  POND,
  SAWAH,
  type LocationId,
  type Rect,
} from '../../content/village';
import { t } from '../../i18n';
import { NAV_GRID, cellAt, cellCenter } from '../../sim/spatial/navGrid';
import { findPath } from '../../sim/spatial/pathfinding';
import type { Vec2 } from '../../sim/state';
import { useGameStore } from '../../store/gameStore';
import { useUiStore, type MapTarget } from '../../store/uiStore';
import { npcName } from '../format';

const HALF = WORLD.size / 2;

function Box({
  r,
  fill,
  stroke,
}: {
  readonly r: Rect;
  readonly fill: string;
  readonly stroke?: string;
}): JSX.Element {
  return (
    <rect
      x={r.minX}
      y={r.minZ}
      width={r.maxX - r.minX}
      height={r.maxZ - r.minZ}
      fill={fill}
      stroke={stroke}
      strokeWidth={stroke ? 0.4 : 0}
    />
  );
}

const BUILDING_FILL: Readonly<Record<string, string>> = {
  warung: '#c4643f',
  warungNasi: '#e08a63',
  masjid: '#f4e9d4',
  school: '#5fb8b2',
  pesantren: '#a3cf72',
  house: '#e3d3b3',
};

/** Where the tracked target stands now (residents move). */
function targetPos(
  target: MapTarget,
  npcs: Readonly<Record<string, { readonly pos: Vec2 }>>,
): Vec2 {
  return target.kind === 'npc' ? (npcs[target.npcId]?.pos ?? { x: 0, z: 0 }) : target.pos;
}

/** A dirt-path route from Pak Darmo to the target, recomputed when either end changes grid cell. */
function useRoute(from: Vec2, to: Vec2 | null): readonly Vec2[] | null {
  const a = cellAt(NAV_GRID, from);
  const b = to ? cellAt(NAV_GRID, to) : null;
  const ac = a.col;
  const ar = a.row;
  const bc = b?.col ?? -1;
  const br = b?.row ?? -1;
  return useMemo(() => {
    if (bc < 0) return null;
    const start = cellCenter(NAV_GRID, { col: ac, row: ar });
    const goal = cellCenter(NAV_GRID, { col: bc, row: br });
    return findPath(NAV_GRID, start, goal);
  }, [ac, ar, bc, br]);
}

/** The kampus map: buildings, roads and fields, Pak Darmo, and a path to the tracked target. */
export function Peta(): JSX.Element {
  const player = useGameStore((s) => s.sim.player.pos);
  const npcs = useGameStore((s) => s.sim.npcs);
  const tracking = useUiStore((s) => s.tracking);
  const track = useUiStore((s) => s.track);
  const goal = tracking ? targetPos(tracking, npcs) : null;
  const route = useRoute(player, goal);
  const label = tracking
    ? tracking.kind === 'npc'
      ? npcName(tracking.npcId)
      : t(tracking.label)
    : null;
  const distance = goal ? Math.round(Math.hypot(goal.x - player.x, goal.z - player.z)) : 0;
  return (
    <div className="flex h-full flex-col gap-2 px-3 pb-4">
      <div className="min-h-0 flex-1 overflow-hidden rounded-2xl border-4 border-ink bg-paddy-light">
        <svg
          viewBox={`${-HALF} ${-HALF} ${WORLD.size} ${WORLD.size}`}
          className="h-full w-full"
          role="img"
          aria-label={t('peta.title')}
        >
          <rect x={-HALF} y={-HALF} width={WORLD.size} height={WORLD.size} fill="#a3cf72" />
          {SAWAH.map((r, i) => (
            <Box key={`s${i}`} r={r} fill="#7fb13a" />
          ))}
          <ellipse
            cx={POND.center.x}
            cy={POND.center.z}
            rx={POND.radiusX}
            ry={POND.radiusZ}
            fill="#5fb8b2"
          />
          <Box r={LAPANGAN} fill="#8cc45a" stroke="#f4e9d4" />
          <Box r={MAIN_ROAD} fill="#8a8a8a" />
          {PATHS.map((r, i) => (
            <Box key={`p${i}`} r={r} fill="#d9c08f" />
          ))}
          {BUILDINGS.map((b) => (
            <Box key={b.id} r={b.rect} fill={BUILDING_FILL[b.kind] ?? '#e3d3b3'} stroke="#2b2420" />
          ))}
          {(Object.keys(LOCATIONS) as LocationId[]).map((id) => (
            <text
              key={id}
              x={LOCATIONS[id].x}
              y={LOCATIONS[id].z}
              fontSize="2.6"
              fontWeight="800"
              textAnchor="middle"
              fill="#2b2420"
              stroke="#f4e9d4"
              strokeWidth="0.6"
              paintOrder="stroke"
            >
              {t(`peta.places.${id}`)}
            </text>
          ))}
          {route && (
            <polyline
              points={[player, ...route].map((p) => `${p.x},${p.z}`).join(' ')}
              fill="none"
              stroke="#c4643f"
              strokeWidth="1.1"
              strokeDasharray="2 1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {goal && (
            <g>
              <circle
                cx={goal.x}
                cy={goal.z}
                r="2.6"
                fill="#f2b632"
                stroke="#2b2420"
                strokeWidth="0.6"
              />
              <circle
                cx={goal.x}
                cy={goal.z}
                r="4.2"
                fill="none"
                stroke="#f2b632"
                strokeWidth="0.6"
              />
            </g>
          )}
          <circle
            cx={player.x}
            cy={player.z}
            r="2.2"
            fill="#2f8f8a"
            stroke="#f4e9d4"
            strokeWidth="0.8"
          />
        </svg>
      </div>
      <div className="flex items-center gap-2 rounded-2xl bg-white p-2 text-sm shadow-sm">
        <span aria-hidden className="h-3 w-3 rounded-full bg-teal" />
        <span className="font-bold">{t('peta.you')}</span>
        {label ? (
          <>
            <span aria-hidden className="ml-2 h-3 w-3 rounded-full bg-sun" />
            <span className="flex-1 font-bold">
              {label} · {t('peta.distance', { m: distance })}
            </span>
            <button
              type="button"
              onClick={() => track(null)}
              className="min-h-11 rounded-xl bg-cream-dark px-3 text-xs font-bold"
            >
              {t('peta.clear')}
            </button>
          </>
        ) : (
          <span className="flex-1 text-ink-soft">{t('peta.noTarget')}</span>
        )}
      </div>
    </div>
  );
}
