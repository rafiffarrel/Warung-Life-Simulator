import type { BufferGeometry } from 'three';
import {
  FURNITURE,
  WARUNG_AWNING_POSTS,
  rectsOverlap,
  type BuildingDef,
  type FurnitureDef,
  type Rect,
  type Side,
} from '../../content/village';
import { wallRects } from '../../sim/spatial/colliders';
import { Parts, type V3 } from '../geo';
import { FLOOR_TOP } from '../ground';
import { boxOf, windowOn } from './buildings';

const WOOD = 0x8a5a36;
const WOOD_LIGHT = 0xb98a58;
const FLOOR_PLANKS = 0xc9a36b;
const FLOOR_TILES = 0xe6d9bf;
/** Height the cut-away front wall drops to while the player is inside. */
export const LOW_WALL_HEIGHT = 0.5;

/** Geometry for one enterable building, split so the front wall and roof can be hidden. */
export interface InteriorGeometry {
  readonly id: BuildingDef['id'];
  /** Floor, back and side walls, furniture: always visible. */
  readonly base: BufferGeometry;
  /** Full-height south wall, shown while the player is outside. */
  readonly south: BufferGeometry | null;
  /** Low south wall, shown while the player is inside. */
  readonly southLow: BufferGeometry | null;
  /** Roof, hidden while the player is inside. */
  readonly roof: BufferGeometry;
}

function wallBoxes(parts: Parts, rects: readonly Rect[], height: number, color: number): void {
  for (const r of rects) {
    const { cx, cz, w, d } = boxOf(r);
    parts.box([w, height, d], color, [cx, height / 2, cz]);
  }
}

function addFurniture(parts: Parts, f: FurnitureDef): void {
  const { cx, cz, w, d } = boxOf(f.rect);
  switch (f.kind) {
    case 'counter':
      parts.box([w, f.height - 0.08, d], 0x2f8f8a, [cx, (f.height - 0.08) / 2, cz]);
      parts.box([w + 0.1, 0.08, d + 0.16], WOOD_LIGHT, [cx, f.height - 0.04, cz]);
      parts.box([w * 0.98, 0.12, 0.04], 0xf4e9d4, [cx, f.height * 0.55, f.rect.minZ - 0.01]);
      return;
    case 'shelfRack':
      for (const x of [f.rect.minX + 0.05, cx, f.rect.maxX - 0.05]) {
        parts.box([0.08, f.height, d], WOOD, [x, f.height / 2, cz]);
      }
      for (const y of [0.15, 0.7, 1.25, 1.8]) parts.box([w, 0.05, d], WOOD_LIGHT, [cx, y, cz]);
      return;
    case 'bed':
      parts.box([w, 0.3, d], WOOD, [cx, 0.15, cz]);
      parts.box([w - 0.12, 0.18, d - 0.12], 0xf6f1e6, [cx, 0.39, cz]);
      parts.box([w - 0.1, 0.2, d * 0.55], 0x3c7f9a, [cx, 0.42, cz + d * 0.2]);
      parts.box([w * 0.6, 0.14, 0.4], 0xfaf6ee, [cx, 0.53, f.rect.minZ + 0.35]);
      parts.box([w, 0.7, 0.08], WOOD, [cx, 0.55, f.rect.minZ + 0.04]);
      return;
    case 'table':
      parts.box([w, 0.06, d], WOOD_LIGHT, [cx, f.height, cz]);
      for (const [x, z] of [
        [f.rect.minX + 0.08, f.rect.minZ + 0.08],
        [f.rect.maxX - 0.08, f.rect.minZ + 0.08],
        [f.rect.minX + 0.08, f.rect.maxZ - 0.08],
        [f.rect.maxX - 0.08, f.rect.maxZ - 0.08],
      ] as const) {
        parts.box([0.07, f.height, 0.07], WOOD, [x, f.height / 2, z]);
      }
      return;
    case 'broom':
      parts
        .cylinder(0.02, 0.025, f.height, 5, WOOD_LIGHT, [cx, f.height / 2, cz], {
          rot: [0.12, 0, 0],
        })
        .cone(w * 0.6, 0.45, 8, 0xc9a35a, [cx, 0.22, cz + 0.03], { rot: [Math.PI, 0, 0] });
      return;
  }
}

const SIDES: readonly Side[] = ['n', 'e', 'w'];

/** The warung's single sloped roof: low over the awning at the front, high at the back wall. */
export interface RoofFrame {
  readonly cx: number;
  readonly width: number;
  /** z of the low front edge and the high back edge. */
  readonly front: number;
  readonly back: number;
  /** Height of the front edge; the back edge is `drop` higher. */
  readonly frontY: number;
  readonly drop: number;
  /** Rotation about x that tilts a flat box onto the slope. */
  readonly tilt: number;
  /** Length along the slope. */
  readonly span: number;
}

export function warungRoofFrame(def: BuildingDef): RoofFrame {
  const { rect: r, wallHeight } = def;
  const front = (WARUNG_AWNING_POSTS[0]?.z ?? r.minZ) - 0.3;
  const back = r.maxZ + 0.4;
  const drop = 0.5;
  return {
    cx: (r.minX + r.maxX) / 2,
    width: r.maxX - r.minX + 0.8,
    front,
    back,
    frontY: wallHeight + 0.05,
    drop,
    tilt: -Math.atan2(drop, back - front),
    span: Math.hypot(back - front, drop),
  };
}

/** A point on the roof slope, `s` from the front edge (0) to the back edge (1), `lift` above it. */
export function onRoof(frame: RoofFrame, x: number, s: number, lift = 0): V3 {
  return [x, frame.frontY + s * frame.drop + lift, frame.front + s * (frame.back - frame.front)];
}

/** Builds the four cut-away parts of an enterable building and its furniture. */
export function buildInterior(def: BuildingDef): InteriorGeometry {
  const { rect: r, palette, wallHeight } = def;
  const { cx, cz, w, d } = boxOf(r);
  const isWarung = def.kind === 'warung';

  const base = new Parts();
  base.box([w, FLOOR_TOP, d], isWarung ? FLOOR_PLANKS : FLOOR_TILES, [cx, FLOOR_TOP / 2, cz]);
  for (const side of SIDES) wallBoxes(base, wallRects(def, side), wallHeight, palette.wall);
  for (const side of ['e', 'w'] as const) {
    if (wallRects(def, side).length > 0)
      windowOn(base, r, side, isWarung ? -1 : 1, 1.5, palette.trim);
  }
  for (const f of FURNITURE.filter((item) => rectsOverlap(item.rect, r))) addFurniture(base, f);

  const southRects = wallRects(def, 's');
  const south = southRects.length > 0 ? new Parts() : null;
  const southLow = southRects.length > 0 ? new Parts() : null;
  if (south && southLow) {
    wallBoxes(south, southRects, wallHeight, palette.wall);
    windowOn(south, r, 's', 0, 1.5, palette.trim);
    wallBoxes(southLow, southRects, LOW_WALL_HEIGHT, palette.wall);
  }

  const roof = new Parts();
  if (isWarung) {
    // Sloped tarp roof running from the back wall over an awning above the customers.
    const frame = warungRoofFrame(def);
    roof.box([frame.width, 0.1, frame.span], palette.roof, onRoof(frame, frame.cx, 0.5), {
      rot: [frame.tilt, 0, 0],
    });
    const front = frame.front;
    for (const post of WARUNG_AWNING_POSTS) {
      base.cylinder(0.08, 0.08, wallHeight, 6, WOOD, [post.x, wallHeight / 2, post.z]);
    }
    base.box([w * 0.7, 0.55, 0.08], 0xf4e9d4, [cx, wallHeight - 0.1, front + 0.15]);
    base.box([w * 0.7 + 0.12, 0.08, 0.1], palette.trim, [cx, wallHeight + 0.2, front + 0.15]);
  } else {
    roof.box([w + 0.1, 0.2, d + 0.1], palette.trim, [cx, wallHeight - 0.1, cz]);
    roof.hipRoof(w + 1.2, d + 1.2, Math.min(w, d) * 0.32 + 0.6, palette.roof, [cx, wallHeight, cz]);
  }

  return {
    id: def.id,
    base: base.build(),
    south: south?.build() ?? null,
    southLow: southLow?.build() ?? null,
    roof: roof.build(),
  };
}
