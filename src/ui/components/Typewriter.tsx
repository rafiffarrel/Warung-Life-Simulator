import { useEffect, useState, type JSX } from 'react';
import { TEXT_SPEED } from '../../config/game';
import { prefersReducedMotion, useSettingsStore } from '../../store/settingsStore';

interface Props {
  readonly text: string;
  readonly className?: string;
}

/**
 * Reveals a line letter by letter at the chosen text speed; a tap shows it
 * all. Screen readers get the whole line at once, and the hidden rest of the
 * line already takes its space so nothing jumps while it types.
 */
function Reveal({ text, className }: Props): JSX.Element {
  const speed = useSettingsStore((s) => s.settings.textSpeed);
  const [instant] = useState(prefersReducedMotion);
  const perSecond = instant ? Number.POSITIVE_INFINITY : TEXT_SPEED[speed];
  const [shown, setShown] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const animate = Number.isFinite(perSecond) && !skipped;

  useEffect(() => {
    if (!animate) return;
    let frame = 0;
    let start: number | null = null;
    const step = (now: number): void => {
      start ??= now;
      const count = Math.min(text.length, Math.floor(((now - start) / 1000) * perSecond));
      setShown(count);
      if (count < text.length) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [animate, perSecond, text]);

  const visible = animate ? shown : text.length;
  return (
    <span className={className} onClick={() => setSkipped(true)}>
      <span className="sr-only">{text}</span>
      <span
        aria-hidden
        data-shown={text.slice(0, visible)}
        data-rest={text.slice(visible)}
        className="before:content-[attr(data-shown)] after:invisible after:content-[attr(data-rest)]"
      />
    </span>
  );
}

/** Typed-out text; a new line starts typing from the beginning. */
export function Typewriter(props: Props): JSX.Element {
  return <Reveal key={props.text} {...props} />;
}
