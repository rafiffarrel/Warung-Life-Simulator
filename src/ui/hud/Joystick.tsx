import { useEffect, useRef, useState, type JSX, type PointerEvent } from 'react';
import { INPUT } from '../../config/game';
import { t } from '../../i18n';
import { clampLength, inputState, joystickVector } from '../../world/input';

const KNOB_SIZE = 56;

const hasCoarsePointer = (): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;

/** On-screen thumbstick for touch screens, bottom-left. */
export function Joystick(): JSX.Element | null {
  const [visible] = useState(hasCoarsePointer);
  const knob = useRef<HTMLDivElement>(null);
  const pointer = useRef<number | null>(null);

  useEffect(
    () => () => {
      inputState.joystick = { x: 0, z: 0 };
    },
    [],
  );

  if (!visible) return null;
  const radius = INPUT.joystickRadius;

  const track = (event: PointerEvent<HTMLDivElement>): void => {
    const box = event.currentTarget.getBoundingClientRect();
    const dx = event.clientX - (box.left + box.width / 2);
    const dy = event.clientY - (box.top + box.height / 2);
    inputState.joystick = joystickVector(dx, dy, radius, INPUT.joystickDeadzone);
    const shown = clampLength({ x: dx / radius, z: dy / radius });
    if (knob.current) {
      knob.current.style.transform = `translate(${shown.x * radius}px, ${shown.z * radius}px)`;
    }
  };
  const release = (): void => {
    pointer.current = null;
    inputState.joystick = { x: 0, z: 0 };
    if (knob.current) knob.current.style.transform = '';
  };

  return (
    <div
      role="group"
      aria-label={t('controls.joystick')}
      className="pointer-events-auto absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-6 touch-none select-none rounded-full border-2 border-cream/70 bg-cream/30 shadow-lg"
      style={{ width: radius * 2, height: radius * 2 }}
      onPointerDown={(event) => {
        pointer.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        track(event);
      }}
      onPointerMove={(event) => {
        if (pointer.current === event.pointerId) track(event);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div
        ref={knob}
        className="pointer-events-none absolute rounded-full bg-cream/90 shadow-md"
        style={{
          width: KNOB_SIZE,
          height: KNOB_SIZE,
          left: radius - KNOB_SIZE / 2,
          top: radius - KNOB_SIZE / 2,
        }}
      />
    </div>
  );
}
