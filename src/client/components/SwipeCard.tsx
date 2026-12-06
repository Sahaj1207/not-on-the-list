import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Guest } from '../../shared/game/guest';
import { GuestArt, type Expression } from './GuestArt';

const THRESHOLD = 80;
/** Matches .guest-enter in index.css. */
const ENTER_MS = 460;

export type Leaving = 'in' | 'out' | null;

/**
 * The guest at the door. They walk up from the queue, breathe and look
 * around while you decide, and react on the way out: a hop through the club
 * door when let in, a slump and a long walk home when turned away.
 * Drag right to let them in, left to turn them away.
 */
export const SwipeCard = ({
  guest,
  leaving,
  disabled,
  onCommit,
}: {
  guest: Guest;
  leaving: Leaving;
  disabled: boolean;
  onCommit: (said: boolean) => void;
}) => {
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<number | null>(null);
  const el = useRef<HTMLDivElement>(null);
  const [entering, setEntering] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setEntering(false), ENTER_MS);
    return () => window.clearTimeout(t);
  }, []);

  // The exit starts from wherever the drag left the guest.
  useEffect(() => {
    if (leaving) el.current?.style.setProperty('--from', `${dx}px`);
  }, [leaving, dx]);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || leaving) return;
    start.current = e.clientX;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (start.current === null) return;
    setDx(e.clientX - start.current);
  };
  const up = () => {
    if (start.current === null) return;
    start.current = null;
    setDragging(false);
    if (Math.abs(dx) > THRESHOLD) onCommit(dx > 0);
    else setDx(0);
  };

  const lean = Math.max(-1, Math.min(1, dx / THRESHOLD));
  const expression: Expression =
    leaving === 'in'
      ? 'happy'
      : leaving === 'out'
        ? 'sad'
        : lean > 0.3
          ? 'happy'
          : lean < -0.3
            ? 'worried'
            : 'neutral';
  const motion = leaving
    ? `guest-${leaving} walking`
    : entering
      ? 'guest-enter walking'
      : '';

  return (
    <div
      ref={el}
      className={`relative touch-none select-none cursor-grab active:cursor-grabbing ${motion}`}
      style={{
        transform: `translateX(${dx}px) rotate(${dx / 40}deg)`,
        transition: dragging
          ? 'none'
          : 'transform 260ms cubic-bezier(0.2, 0.8, 0.3, 1)',
      }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <GuestArt
        guest={guest}
        alive
        expression={expression}
        className="w-[min(58vw,210px,66cqh)] h-auto drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)]"
      />
      <Stamp
        text="LET IN"
        color="var(--color-in)"
        side="left"
        show={!leaving && lean > 0.25}
        strength={lean}
      />
      <Stamp
        text="NOPE"
        color="var(--color-out)"
        side="right"
        show={!leaving && lean < -0.25}
        strength={-lean}
      />
    </div>
  );
};

const Stamp = ({
  text,
  color,
  side,
  show,
  strength,
}: {
  text: string;
  color: string;
  side: 'left' | 'right';
  show: boolean;
  strength: number;
}) => (
  <div
    className={`absolute top-4 ${side === 'left' ? 'left-0 -rotate-12' : 'right-0 rotate-12'} font-display text-2xl px-2 py-0.5 rounded-lg border-4 pointer-events-none`}
    style={{
      color,
      borderColor: color,
      opacity: show ? Math.min(1, strength) : 0,
      background: 'rgba(20,11,38,0.75)',
    }}
    aria-hidden="true"
  >
    {text}
  </div>
);
