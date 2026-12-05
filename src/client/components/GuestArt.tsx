import { useId } from 'react';
import {
  guestKey,
  type Color,
  type Guest,
  type Shape,
} from '../../shared/game/guest';
import { hashString } from '../../shared/game/random';

/** How the guest feels right now; drives the mouth and brows. */
export type Expression = 'neutral' | 'happy' | 'sad' | 'worried';

// Guests are drawn from parts: body shape, colour, pattern, face, eyewear,
// hat and held item. Bold outlines and flat fills keep them readable at
// thumbnail size, and every feature differs in shape, not only colour.

const INK = '#1b1030';

export const BODY_FILL: Record<Color, string> = {
  yellow: '#ffc93c',
  blue: '#4c7cff',
  pink: '#ff7ab6',
  green: '#2fbf71',
};

type Box = { x: number; y: number; w: number; h: number; rx: number };

const BODY: Record<Shape, Box> = {
  round: { x: 20, y: 48, w: 60, h: 66, rx: 30 },
  tall: { x: 30, y: 26, w: 40, h: 88, rx: 20 },
  square: { x: 22, y: 52, w: 56, h: 62, rx: 9 },
};

const Hat = ({ hat, top }: { hat: Guest['hat']; top: number }) => {
  switch (hat) {
    case 'tophat':
      return (
        <g stroke={INK} strokeWidth={3} strokeLinejoin="round">
          <rect
            x={36}
            y={top - 26}
            width={28}
            height={24}
            rx={2}
            fill="#5a4a8f"
          />
          <rect
            x={40}
            y={top - 23}
            width={5}
            height={13}
            rx={2}
            fill="rgba(255,255,255,0.25)"
            stroke="none"
          />
          <rect x={36} y={top - 9} width={28} height={5} fill="#e0384a" />
          <rect
            x={27}
            y={top - 4}
            width={46}
            height={6}
            rx={3}
            fill="#5a4a8f"
          />
        </g>
      );
    case 'beanie':
      return (
        <g stroke={INK} strokeWidth={3} strokeLinejoin="round">
          <path
            d={`M31 ${top + 6} Q31 ${top - 20} 50 ${top - 20} Q69 ${top - 20} 69 ${top + 6} Z`}
            fill="#ff8a3d"
          />
          <rect x={29} y={top} width={42} height={8} rx={3} fill="#ffd2a8" />
          <circle cx={50} cy={top - 23} r={6} fill="#ffd2a8" />
        </g>
      );
    case 'crown':
      return (
        <path
          d={`M32 ${top + 2} L32 ${top - 16} L41 ${top - 7} L50 ${top - 20} L59 ${top - 7} L68 ${top - 16} L68 ${top + 2} Z`}
          fill="#ffd84a"
          stroke={INK}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      );
    case 'none':
      return null;
  }
};

const Eyes = ({ eyewear, y }: { eyewear: Guest['eyewear']; y: number }) => {
  const pupils = (
    <g>
      <g className="g-blink" fill={INK}>
        <ellipse cx={41} cy={y} rx={3.2} ry={4} />
        <ellipse cx={59} cy={y} rx={3.2} ry={4} />
        <circle cx={42.2} cy={y - 1.4} r={1.1} fill="#fff" />
        <circle cx={60.2} cy={y - 1.4} r={1.1} fill="#fff" />
      </g>
    </g>
  );
  switch (eyewear) {
    case 'none':
      return pupils;
    case 'glasses':
      return (
        <g>
          {pupils}
          <g fill="rgba(255,255,255,0.35)" stroke={INK} strokeWidth={2.6}>
            <circle cx={41} cy={y} r={8} />
            <circle cx={59} cy={y} r={8} />
          </g>
          <path
            d={`M49 ${y - 1} Q50 ${y - 3} 51 ${y - 1}`}
            stroke={INK}
            strokeWidth={2.6}
            fill="none"
          />
        </g>
      );
    case 'shades':
      return (
        <g stroke={INK} strokeWidth={2.6} strokeLinejoin="round">
          <path d={`M30 ${y - 6} H70`} />
          <rect x={31} y={y - 6} width={17} height={11} rx={4} fill={INK} />
          <rect x={52} y={y - 6} width={17} height={11} rx={4} fill={INK} />
          <path
            d={`M35 ${y - 3} L39 ${y - 3}`}
            stroke="#8f86b8"
            strokeWidth={2}
          />
          <path
            d={`M56 ${y - 3} L60 ${y - 3}`}
            stroke="#8f86b8"
            strokeWidth={2}
          />
        </g>
      );
  }
};

const Held = ({
  holding,
  handY,
}: {
  holding: Guest['holding'];
  handY: number;
}) => {
  if (holding === 'none') return null;
  const arm = (
    <path
      d={`M76 ${handY - 8} Q84 ${handY - 4} 85 ${handY}`}
      stroke={INK}
      strokeWidth={3}
      fill="none"
      strokeLinecap="round"
    />
  );
  switch (holding) {
    case 'balloon':
      return (
        <g>
          <path
            d={`M86 ${handY} Q82 ${handY - 22} 88 ${handY - 40}`}
            stroke={INK}
            strokeWidth={1.6}
            fill="none"
          />
          <ellipse
            cx={88}
            cy={handY - 54}
            rx={11}
            ry={14}
            fill="#e0384a"
            stroke={INK}
            strokeWidth={3}
          />
          <path
            d={`M84 ${handY - 60} Q85 ${handY - 64} 88 ${handY - 64}`}
            stroke="#ff9aa5"
            strokeWidth={2.4}
            fill="none"
            strokeLinecap="round"
          />
          {arm}
        </g>
      );
    case 'flowers':
      return (
        <g stroke={INK} strokeWidth={2.4}>
          <path
            d={`M86 ${handY + 4} L83 ${handY - 16} M86 ${handY + 4} L90 ${handY - 15} M86 ${handY + 4} L87 ${handY - 20}`}
            stroke="#1f7a43"
            strokeWidth={2.6}
          />
          <circle cx={82} cy={handY - 18} r={5} fill="#ff5d8f" />
          <circle cx={91} cy={handY - 17} r={5} fill="#b18cff" />
          <circle cx={87} cy={handY - 24} r={5} fill="#ffd84a" />
          {arm}
        </g>
      );
    case 'briefcase':
      return (
        <g stroke={INK} strokeWidth={3} strokeLinejoin="round">
          <path
            d={`M81 ${handY - 1} V${handY - 6} H93 V${handY - 1}`}
            fill="none"
          />
          <rect
            x={74}
            y={handY - 1}
            width={26}
            height={19}
            rx={3}
            fill="#a8703f"
          />
          <path d={`M74 ${handY + 6} H100`} strokeWidth={2} />
          {arm}
        </g>
      );
  }
};

const Mouth = ({ expression, y }: { expression: Expression; y: number }) => {
  const line = {
    stroke: INK,
    strokeWidth: 2.6,
    fill: 'none',
    strokeLinecap: 'round' as const,
  };
  switch (expression) {
    case 'happy':
      return (
        <path
          d={`M43 ${y + 10} Q50 ${y + 21} 57 ${y + 10} Z`}
          fill={INK}
          stroke={INK}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
      );
    case 'sad':
      return <path d={`M44 ${y + 16} Q50 ${y + 10} 56 ${y + 16}`} {...line} />;
    case 'worried':
      return <ellipse cx={50} cy={y + 14} rx={2.6} ry={3.2} fill={INK} />;
    case 'neutral':
      return <path d={`M45 ${y + 12} Q50 ${y + 16} 55 ${y + 12}`} {...line} />;
  }
};

const Brows = ({ expression, y }: { expression: Expression; y: number }) => {
  if (expression !== 'sad' && expression !== 'worried') return null;
  const lift = expression === 'worried' ? 3 : 1.5;
  return (
    <g stroke={INK} strokeWidth={2.6} strokeLinecap="round">
      <path d={`M35 ${y - 9} L45 ${y - 9 - lift}`} />
      <path d={`M55 ${y - 9 - lift} L65 ${y - 9}`} />
    </g>
  );
};

export const GuestArt = ({
  guest,
  className,
  title,
  alive = false,
  expression = 'neutral',
}: {
  guest: Guest;
  className?: string;
  title?: string;
  /** Breathing, blinking and glancing around. For the guest at the door. */
  alive?: boolean;
  expression?: Expression;
}) => {
  // Each guest gets their own rhythm, so a queue never moves in lockstep.
  const seed = hashString(guestKey(guest));
  const rhythm = { animationDelay: `${-(seed % 4000) / 1000}s` };
  const glance = { animationDelay: `${-((seed >>> 12) % 7000) / 1000}s` };
  const id = useId().replace(/:/g, '');
  const body = BODY[guest.shape];
  const top = body.y;
  const eyeY = top + 20;
  const fill = BODY_FILL[guest.color];

  return (
    <svg
      viewBox="0 0 110 126"
      className={`${alive ? 'alive' : ''} ${className ?? ''}`}
      role="img"
      aria-label={title ?? describeGuest(guest)}
    >
      <defs>
        <clipPath id={`clip-${id}`}>
          <rect
            x={body.x}
            y={body.y}
            width={body.w}
            height={body.h}
            rx={body.rx}
          />
        </clipPath>
        <pattern
          id={`stripes-${id}`}
          width={10}
          height={10}
          patternUnits="userSpaceOnUse"
        >
          <rect y={0} width={10} height={4} fill="rgba(27,16,48,0.22)" />
        </pattern>
        <pattern
          id={`spots-${id}`}
          width={16}
          height={16}
          patternUnits="userSpaceOnUse"
        >
          <circle cx={4} cy={4} r={3} fill="rgba(27,16,48,0.22)" />
          <circle cx={12} cy={12} r={3} fill="rgba(27,16,48,0.22)" />
        </pattern>
      </defs>

      {/* shadow and feet */}
      <ellipse cx={50} cy={120} rx={26} ry={4} fill="rgba(0,0,0,0.25)" />
      <ellipse
        className="g-foot-l"
        cx={40}
        cy={116}
        rx={7}
        ry={4.5}
        fill={INK}
      />
      <ellipse
        className="g-foot-r"
        cx={60}
        cy={116}
        rx={7}
        ry={4.5}
        fill={INK}
      />

      <g className="g-rig" style={rhythm}>
        {/* body */}
        <rect
          x={body.x}
          y={body.y}
          width={body.w}
          height={body.h}
          rx={body.rx}
          fill={fill}
        />
        {guest.pattern !== 'plain' && (
          <rect
            x={body.x}
            y={body.y}
            width={body.w}
            height={body.h}
            fill={`url(#${guest.pattern}-${id})`}
            clipPath={`url(#clip-${id})`}
          />
        )}
        <rect
          x={body.x + 5}
          y={body.y + 6}
          width={body.w * 0.28}
          height={body.h * 0.5}
          rx={body.rx * 0.5}
          fill="rgba(255,255,255,0.18)"
          clipPath={`url(#clip-${id})`}
        />
        <rect
          x={body.x}
          y={body.y}
          width={body.w}
          height={body.h}
          rx={body.rx}
          fill="none"
          stroke={INK}
          strokeWidth={3.2}
        />

        {/* face */}
        <g style={glance} className="g-look">
          <Eyes eyewear={guest.eyewear} y={eyeY} />
        </g>
        <Brows expression={expression} y={eyeY} />
        <Mouth expression={expression} y={eyeY} />
        <circle cx={34} cy={eyeY + 10} r={3.2} fill="rgba(255,90,120,0.35)" />
        <circle cx={66} cy={eyeY + 10} r={3.2} fill="rgba(255,90,120,0.35)" />

        <Hat hat={guest.hat} top={top} />
        <Held holding={guest.holding} handY={Math.min(top + 52, 98)} />
      </g>
    </svg>
  );
};

/** Screen-reader description, e.g. "tall striped blue guest in a crown". */
export const describeGuest = (g: Guest): string => {
  const parts = [
    g.shape,
    g.pattern === 'plain' ? '' : g.pattern === 'stripes' ? 'striped' : 'spotty',
    g.color,
    'guest',
  ].filter(Boolean);
  const extras = [
    g.hat !== 'none' && `wearing a ${g.hat === 'tophat' ? 'top hat' : g.hat}`,
    g.eyewear !== 'none' &&
      `with ${g.eyewear === 'shades' ? 'sunglasses' : 'glasses'}`,
    g.holding !== 'none' &&
      `carrying ${g.holding === 'flowers' ? 'flowers' : `a ${g.holding}`}`,
  ].filter(Boolean);
  return [parts.join(' '), ...extras].join(', ');
};
