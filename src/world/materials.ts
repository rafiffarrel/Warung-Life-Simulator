import { AdditiveBlending, GreaterDepth, MeshBasicMaterial, MeshLambertMaterial } from 'three';

/** Every material the world uses; shared so the whole village compiles only a handful of shaders. */
export interface WorldMaterials {
  /** Vertex-coloured, flat-shaded: buildings, props, trees, the player. */
  readonly flat: MeshLambertMaterial;
  /** Lamp heads: flat colour plus an emissive glow driven by the time of day. */
  readonly lamp: MeshLambertMaterial;
  /** Warm light pools under street lamps, added on top of the ground. */
  readonly glow: MeshBasicMaterial;
  /** Drawn only where something hides the player, so Pak Darmo stays visible behind walls. */
  readonly silhouette: MeshBasicMaterial;
}

let shared: WorldMaterials | null = null;

/** The shared materials, created on first use and kept for the app's lifetime. */
export function worldMaterials(): WorldMaterials {
  shared ??= {
    flat: new MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    lamp: new MeshLambertMaterial({
      vertexColors: true,
      flatShading: true,
      emissive: 0xffd98a,
      emissiveIntensity: 0,
    }),
    glow: new MeshBasicMaterial({
      color: 0xffc46b,
      transparent: true,
      opacity: 0,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
    silhouette: new MeshBasicMaterial({
      color: 0x3a2f5c,
      depthFunc: GreaterDepth,
      depthWrite: false,
    }),
  };
  return shared;
}
