import type { BufferGeometry } from 'three';
import {
  BoxGeometry,
  BufferAttribute,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  Vector3,
  type ColorRepresentation,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type V3 = readonly [number, number, number];

export interface PartOptions {
  /** Euler rotation in radians (XYZ), applied after scaling. */
  readonly rot?: V3;
  readonly scale?: V3;
}

const ZERO: V3 = [0, 0, 0];
const ONE: V3 = [1, 1, 1];

/**
 * Collects coloured primitives and merges them into one non-indexed,
 * vertex-coloured geometry, so a whole building (or village) is one draw call.
 */
export class Parts {
  private readonly geometries: BufferGeometry[] = [];

  /** Adds a geometry, painting every vertex `color` and placing it at `at`. */
  add(
    geometry: BufferGeometry,
    color: ColorRepresentation,
    at: V3,
    options: PartOptions = {},
  ): this {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    if (flat !== geometry) geometry.dispose();
    if (flat.getAttribute('uv')) flat.deleteAttribute('uv');
    const rot = options.rot ?? ZERO;
    const scale = options.scale ?? ONE;
    flat.applyMatrix4(
      new Matrix4().compose(
        new Vector3(at[0], at[1], at[2]),
        new Quaternion().setFromEuler(new Euler(rot[0], rot[1], rot[2])),
        new Vector3(scale[0], scale[1], scale[2]),
      ),
    );
    const c = new Color(color);
    const count = flat.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    flat.setAttribute('color', new BufferAttribute(colors, 3));
    this.geometries.push(flat);
    return this;
  }

  box(size: V3, color: ColorRepresentation, at: V3, options?: PartOptions): this {
    return this.add(new BoxGeometry(size[0], size[1], size[2]), color, at, options);
  }

  cylinder(
    radiusTop: number,
    radiusBottom: number,
    height: number,
    segments: number,
    color: ColorRepresentation,
    at: V3,
    options?: PartOptions,
  ): this {
    return this.add(
      new CylinderGeometry(radiusTop, radiusBottom, height, segments),
      color,
      at,
      options,
    );
  }

  cone(
    radius: number,
    height: number,
    segments: number,
    color: ColorRepresentation,
    at: V3,
    options?: PartOptions,
  ): this {
    return this.add(new ConeGeometry(radius, height, segments), color, at, options);
  }

  /** Low-poly ball (icosahedron); detail 0 is chunky, 1 is rounder. */
  ball(
    radius: number,
    detail: number,
    color: ColorRepresentation,
    at: V3,
    options?: PartOptions,
  ): this {
    return this.add(new IcosahedronGeometry(radius, detail), color, at, options);
  }

  /** Four-sided pyramid roof over a `width` × `depth` rectangle whose base sits at `base`. */
  hipRoof(
    width: number,
    depth: number,
    height: number,
    color: ColorRepresentation,
    base: V3,
  ): this {
    const pyramid = new ConeGeometry(1, height, 4).rotateY(Math.PI / 4);
    return this.add(pyramid, color, [base[0], base[1] + height / 2, base[2]], {
      scale: [width / Math.SQRT2, 1, depth / Math.SQRT2],
    });
  }

  get size(): number {
    return this.geometries.length;
  }

  /** Merges everything added so far into one geometry and frees the pieces. */
  build(): BufferGeometry {
    if (this.geometries.length === 0) throw new Error('Parts.build() needs at least one part');
    const merged = mergeGeometries(this.geometries, false);
    for (const g of this.geometries) g.dispose();
    this.geometries.length = 0;
    if (!merged) throw new Error('Parts.build(): geometries could not be merged');
    merged.computeBoundingSphere();
    merged.computeBoundingBox();
    return merged;
  }
}
