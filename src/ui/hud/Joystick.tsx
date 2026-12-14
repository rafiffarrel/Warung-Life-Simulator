import { useEffect, useRef, useState, type JSX, type PointerEvent } from 'react';
import { INPUT } from '../../config/game';
import { t } from '../../i18n';
import { clampLength, inputState, joystickVector } from '../../world/input';

const KNOB_SIZE = 56;
/** Where the stick rests, and where it is drawn while nobody touches it. */
const REST = 'bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-6';

const hasCoarsePointer = (): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;

/**
 * Floating thumbstick for touch screens. A press anywhere in the lower-left
 * area puts the stick under the thumb; on release it goes back to its rest spot.
 * It sits below the HUD, so the HUD's own buttons still get their taps.
 */
export function Joystick(): JSX.Element | null {
  const [visible] = useState(hasCoarsePointer);
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const pointer = useRef<number | null>(null);
  const origin = useRef({ x: 0, y: 0 });

  useEffect(
    () => () => {
      inputState.joystick = { x: 0, z: 0 };
    },
    [],
  );

  if (!visible) return null;
  const radius = INPUT.joystickRadius;

  const track = (event: PointerEvent<HTMLDivElement>): void => {
    const dx = event.clientX - origin.current.x;
    const dy = event.clientY - origin.current.y;
    inputState.joystick = joystickVector(dx, dy, radius, INPUT.joystickDeadzone);
    const shown = clampLength({ x: dx / radius, z: dy / radius });
    if (knob.current) {
      knob.current.style.transform = `translate(${shown.x * radius}px, ${shown.z * radius}px)`;
    }
  };
  const press = (event: PointerEvent<HTMLDivElement>): void => {
    pointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    origin.current = { x: event.clientX, y: event.clientY };
    const zone = event.currentTarget.getBoundingClientRect();
    const stick = base.current;
    if (stick) {
      stick.style.left = `${event.clientX - zone.left - radius}px`;
      stick.style.top = `${event.clientY - zone.top - radius}px`;
      stick.style.bottom = 'auto';
      stick.dataset.active = '';
    }
    track(event);
  };
  const release = (): void => {
    pointer.current = null;
    inputState.joystick = { x: 0, z: 0 };
    if (knob.current) knob.current.style.transform = '';
    const stick = base.current;
    if (stick) {
      stick.style.left = '';
      stick.style.top = '';
      stick.style.bottom = '';
      delete stick.dataset.active;
    }
  };

  return (
    <div
      role="group"
      aria-label={t('controls.joystick')}
      className="pointer-events-auto absolute bottom-0 left-0 h-[45%] min-h-48 w-1/2 touch-none select-none"
      onPointerDown={(event) => {
        if (pointer.current === null) press(event);
      }}
      onPointerMove={(event) => {
        if (pointer.current === event.pointerId) track(event);
      }}
      onPointerUp={(event) => {
        if (pointer.current === event.pointerId) release();
      }}
      onPointerCancel={(event) => {
        if (pointer.current === event.pointerId) release();
      }}
    >
      <div
        ref={base}
        className={`pointer-events-none absolute ${REST} rounded-full border-2 border-cream/70 bg-cream/30 opacity-70 shadow-lg data-[active]:opacity-100`}
        style={{ width: radius * 2, height: radius * 2 }}
      >
        <div
          ref={knob}
          className="absolute rounded-full bg-cream/90 shadow-md"
          style={{
            width: KNOB_SIZE,
            height: KNOB_SIZE,
            left: radius - KNOB_SIZE / 2,
            top: radius - KNOB_SIZE / 2,
          }}
        />
      </div>
    </div>
  );
}
