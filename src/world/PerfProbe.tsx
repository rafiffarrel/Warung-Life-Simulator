import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import { perfStats } from './perfStats';

const SAMPLE_SECONDS = 0.5;

/** Samples fps and the previous frame's renderer counters for the developer overlay. */
export function PerfProbe(): null {
  const gl = useThree((s) => s.gl);
  const sample = useRef({ frames: 0, seconds: 0 });
  useFrame((_, delta) => {
    const w = sample.current;
    w.frames += 1;
    w.seconds += delta;
    perfStats.calls = gl.info.render.calls;
    perfStats.triangles = gl.info.render.triangles;
    perfStats.geometries = gl.info.memory.geometries;
    if (w.seconds >= SAMPLE_SECONDS) {
      perfStats.fps = w.frames / w.seconds;
      perfStats.frameMs = (w.seconds / w.frames) * 1000;
      w.frames = 0;
      w.seconds = 0;
    }
  });
  return null;
}
