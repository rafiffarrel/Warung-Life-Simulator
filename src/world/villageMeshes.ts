import { Group, Mesh, type BufferGeometry, type InstancedMesh, type Material } from 'three';
import { BAMBOO_CLUMPS, BUILDINGS, TREES, type BuildingId } from '../content/village';
import { Parts } from './geo';
import type { WorldMaterials } from './materials';
import { addBuilding } from './props/buildings';
import {
  addFlagpole,
  addLampGlows,
  addLampHeads,
  addLampPoles,
  addLapangan,
  addPond,
  addBaleBale,
  addPosRonda,
  addRoads,
  addSawah,
  buildGround,
} from './props/environment';
import { buildInterior } from './props/interiors';
import {
  buildBambooClump,
  buildPalm,
  buildRiceTuft,
  buildRoundTree,
  instanced,
  ricePlacements,
  type Placement,
} from './props/vegetation';

/** Meshes of one walk-in building, split for the cut-away view. */
export interface InteriorMeshes {
  readonly id: BuildingId;
  readonly base: Mesh;
  readonly south: Mesh | null;
  readonly southLow: Mesh | null;
  readonly roof: Mesh;
}

export interface VillageMeshes {
  /** Everything static, ready to add to the scene. */
  readonly root: Group;
  readonly interiors: readonly InteriorMeshes[];
  /** Frees every geometry and instance buffer (materials are shared and stay). */
  readonly dispose: () => void;
}

function mesh(
  geometry: BufferGeometry,
  material: Material,
  shadows: 'both' | 'receive' | 'none',
): Mesh {
  const m = new Mesh(geometry, material);
  m.castShadow = shadows === 'both';
  m.receiveShadow = shadows !== 'none';
  m.matrixAutoUpdate = false;
  m.updateMatrix();
  return m;
}

function treePlacements(kind: 'round' | 'palm'): Placement[] {
  return TREES.filter((t) => t.kind === kind).map((t) => ({
    pos: t.pos,
    scale: t.scale,
    rotation: t.rotation,
    tint: 0.9 + ((t.rotation * 7) % 1) * 0.2,
  }));
}

/**
 * Builds the whole static village: the ground, one merged mesh for every
 * solid building and outdoor prop, instanced vegetation, and the split
 * meshes of the two walk-in buildings.
 */
export function buildVillageMeshes(materials: WorldMaterials): VillageMeshes {
  const root = new Group();
  root.name = 'village';
  const geometries: BufferGeometry[] = [];
  const instances: InstancedMesh[] = [];
  const keep = <T extends BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  root.add(mesh(keep(buildGround()), materials.flat, 'receive'));

  const statics = new Parts();
  addRoads(statics);
  addSawah(statics);
  addPond(statics);
  addLapangan(statics);
  addPosRonda(statics);
  addBaleBale(statics);
  addLampPoles(statics);
  addFlagpole(statics);
  for (const building of BUILDINGS) {
    if (!building.interior) addBuilding(statics, building);
  }
  root.add(mesh(keep(statics.build()), materials.flat, 'both'));

  const heads = new Parts();
  addLampHeads(heads);
  const lampHeads = mesh(keep(heads.build()), materials.lamp, 'none');
  lampHeads.name = 'lampHeads';
  root.add(lampHeads);

  const glowParts = new Parts();
  addLampGlows(glowParts);
  const glows = mesh(keep(glowParts.build()), materials.glow, 'none');
  glows.name = 'lampGlows';
  glows.renderOrder = 1;
  root.add(glows);

  const vegetation: readonly [BufferGeometry, readonly Placement[], boolean][] = [
    [buildRoundTree(), treePlacements('round'), true],
    [buildPalm(), treePlacements('palm'), true],
    [
      buildBambooClump(),
      BAMBOO_CLUMPS.map((pos, i) => ({ pos, scale: 1, rotation: i * 1.7 })),
      true,
    ],
    [buildRiceTuft(), ricePlacements(), false],
  ];
  for (const [geometry, placements, shadows] of vegetation) {
    keep(geometry);
    if (placements.length === 0) continue;
    const inst = instanced(geometry, materials.flat, placements);
    inst.castShadow = shadows;
    inst.receiveShadow = shadows;
    inst.matrixAutoUpdate = false;
    instances.push(inst);
    root.add(inst);
  }

  const interiors = BUILDINGS.filter((b) => b.interior).map((def): InteriorMeshes => {
    const geo = buildInterior(def);
    const part = (g: BufferGeometry | null): Mesh | null =>
      g ? mesh(keep(g), materials.flat, 'both') : null;
    const meshes: InteriorMeshes = {
      id: def.id,
      base: mesh(keep(geo.base), materials.flat, 'both'),
      south: part(geo.south),
      southLow: part(geo.southLow),
      roof: mesh(keep(geo.roof), materials.flat, 'both'),
    };
    if (meshes.southLow) meshes.southLow.visible = false;
    for (const m of [meshes.base, meshes.south, meshes.southLow, meshes.roof]) {
      if (m) root.add(m);
    }
    return meshes;
  });

  return {
    root,
    interiors,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const inst of instances) inst.dispose();
    },
  };
}

/** Shows the cut-away version of the building the player is in and the full version of the rest. */
export function applyCutaway(
  interiors: readonly InteriorMeshes[],
  inside: BuildingId | null,
): void {
  for (const building of interiors) {
    const cut = building.id === inside;
    building.roof.visible = !cut;
    if (building.south) building.south.visible = !cut;
    if (building.southLow) building.southLow.visible = cut;
  }
}
