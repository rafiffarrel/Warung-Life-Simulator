import { InstancedMesh, Mesh, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import {
  BAMBOO_CLUMPS,
  BUILDINGS,
  DOCK,
  HOME_SPAWN,
  SAWAH,
  TREES,
  rectContains,
} from '../../content/village';
import { portraitBoost } from '../CameraRig';
import { Parts } from '../geo';
import { FLOOR_TOP, OUTDOOR_TOP, groundHeight } from '../ground';
import { worldMaterials } from '../materials';
import { addBuilding } from '../props/buildings';
import { buildPakDarmo } from '../props/character';
import { buildGround } from '../props/environment';
import { buildInterior } from '../props/interiors';
import {
  buildBambooClump,
  buildPalm,
  buildRiceTuft,
  buildRoundTree,
  ricePlacements,
} from '../props/vegetation';
import { applyCutaway, buildVillageMeshes } from '../villageMeshes';

function expectColoured(geometry: BufferGeometry): void {
  const position = geometry.getAttribute('position');
  const color = geometry.getAttribute('color');
  expect(position.count).toBeGreaterThan(0);
  expect(position.count % 3).toBe(0);
  expect(color.count).toBe(position.count);
  expect(geometry.index).toBeNull();
  expect(Number.isFinite(geometry.boundingSphere?.radius)).toBe(true);
}

describe('Parts', () => {
  it('merges coloured primitives into one geometry', () => {
    const geometry = new Parts()
      .box([1, 1, 1], 0xff0000, [0, 0.5, 0])
      .cylinder(0.5, 0.5, 1, 6, 0x00ff00, [2, 0.5, 0], { rot: [0, 1, 0] })
      .cone(0.5, 1, 4, 0x0000ff, [-2, 0.5, 0])
      .ball(0.5, 0, 0xffffff, [0, 2, 0], { scale: [1, 2, 1] })
      .hipRoof(4, 2, 1, 0xc4643f, [0, 3, 0])
      .build();
    expectColoured(geometry);
    expect(geometry.boundingBox?.max.y).toBeCloseTo(4);
    expect(geometry.boundingBox?.min.x).toBeLessThan(-2);
  });

  it('paints every vertex of a part in its colour', () => {
    const geometry = new Parts().box([1, 1, 1], 0xffffff, [0, 0, 0]).build();
    const colors = geometry.getAttribute('color');
    for (let i = 0; i < colors.count; i += 1) expect(colors.getX(i)).toBeCloseTo(1);
  });

  it('refuses to build nothing', () => {
    const parts = new Parts();
    expect(parts.size).toBe(0);
    expect(() => parts.build()).toThrow();
  });
});

describe('props', () => {
  it('build every solid building', () => {
    for (const def of BUILDINGS.filter((b) => !b.interior)) {
      const parts = new Parts();
      addBuilding(parts, def);
      const geometry = parts.build();
      expectColoured(geometry);
      const box = geometry.boundingBox;
      expect(
        box && box.min.x >= def.rect.minX - 1.5 && box.max.x <= def.rect.maxX + 1.5,
        def.id,
      ).toBe(true);
    }
  });

  it('refuse to build the walk-in warung as a solid block', () => {
    const warung = BUILDINGS.find((b) => b.kind === 'warung');
    expect(() => warung && addBuilding(new Parts(), warung)).toThrow();
  });

  it('split walk-in buildings into base, front wall (full and low) and roof', () => {
    for (const def of BUILDINGS.filter((b) => b.interior)) {
      const geo = buildInterior(def);
      expect(geo.id).toBe(def.id);
      for (const part of [geo.base, geo.roof]) expectColoured(part);
      expect(geo.south && geo.southLow).toBeTruthy();
      if (geo.south && geo.southLow) {
        expect(geo.southLow.boundingBox?.max.y).toBeLessThan(geo.south.boundingBox?.max.y ?? 0);
      }
    }
  });

  it('build trees, bamboo, rice and Pak Darmo', () => {
    for (const geometry of [buildRoundTree(), buildPalm(), buildBambooClump(), buildRiceTuft()]) {
      expectColoured(geometry);
    }
    const darmo = buildPakDarmo();
    expectColoured(darmo);
    expect(darmo.boundingBox?.max.y).toBeGreaterThan(1.6);
    expect(darmo.boundingBox?.max.y).toBeLessThan(2);
    expect(darmo.boundingBox?.min.y).toBeCloseTo(0);
  });

  it('colour the ground in a seeded patchwork', () => {
    const a = buildGround();
    const b = buildGround();
    expect(a.getAttribute('color').array).toEqual(b.getAttribute('color').array);
  });

  it('plant rice only inside the paddies', () => {
    const rice = ricePlacements();
    expect(rice.length).toBeGreaterThan(1000);
    for (const p of rice) expect(SAWAH.some((f) => rectContains(f, p.pos))).toBe(true);
  });
});

describe('buildVillageMeshes', () => {
  const village = buildVillageMeshes(worldMaterials());

  it('keeps the whole village to a handful of meshes', () => {
    const meshes = village.root.children.filter((c) => c instanceof Mesh);
    expect(meshes.length).toBeLessThanOrEqual(20);
    const instanced = village.root.children.filter(
      (c): c is InstancedMesh => c instanceof InstancedMesh,
    );
    const counts = instanced.map((m) => m.count);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(
      TREES.length + BAMBOO_CLUMPS.length + ricePlacements().length,
    );
  });

  it('starts with every walk-in building closed and cuts the one Pak Darmo is in', () => {
    const darmo = village.interiors.find((i) => i.id === 'rumahDarmo');
    const warung = village.interiors.find((i) => i.id === 'warung');
    expect(darmo?.roof.visible).toBe(true);
    applyCutaway(village.interiors, 'rumahDarmo');
    expect(darmo?.roof.visible).toBe(false);
    expect(darmo?.south?.visible).toBe(false);
    expect(darmo?.southLow?.visible).toBe(true);
    expect(warung?.roof.visible).toBe(true);
    applyCutaway(village.interiors, null);
    expect(darmo?.roof.visible).toBe(true);
    expect(darmo?.southLow?.visible).toBe(false);
  });

  it('frees its geometry on dispose', () => {
    let disposed = 0;
    const first = village.root.children[0];
    expect(first).toBeInstanceOf(Mesh);
    const ground = first as Mesh;
    ground.geometry.addEventListener('dispose', () => (disposed += 1));
    village.dispose();
    expect(disposed).toBe(1);
  });
});

describe('ground height', () => {
  it('steps up onto floors and the dock', () => {
    expect(groundHeight(HOME_SPAWN)).toBe(FLOOR_TOP);
    expect(groundHeight({ x: (DOCK.minX + DOCK.maxX) / 2, z: DOCK.maxZ - 0.5 })).toBe(FLOOR_TOP);
    expect(groundHeight({ x: 0, z: 0 })).toBe(OUTDOOR_TOP);
  });
});

describe('portraitBoost', () => {
  it('backs the camera off on tall screens, within a limit', () => {
    expect(portraitBoost(16 / 9)).toBe(1);
    expect(portraitBoost(0.6)).toBeGreaterThan(1);
    expect(portraitBoost(0.2)).toBeLessThanOrEqual(1.7);
  });
});
