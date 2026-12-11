/** Renderer numbers sampled by `PerfProbe` and shown by the developer overlay. */
export const perfStats: {
  fps: number;
  frameMs: number;
  calls: number;
  triangles: number;
  geometries: number;
} = { fps: 0, frameMs: 0, calls: 0, triangles: 0, geometries: 0 };
