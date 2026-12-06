import { useId } from 'react';
import {
  guestKey,
  type Color,
  type Guest,
  type Shape,
} from '../../shared/game/guest';
import { hashString } from '../../shared/game/random';

// Guests are little people, drawn from parts: build, outfit colour and
// pattern, face, eyewear, hat and whatever they carry. Chibi proportions (a
// big head) keep hats and eyewear readable even at thumbnail size, and every
// feature differs in shape, not only colour.
//
// Everyone shares one stylized skin tone, the owner's lavender, so skin can
// never look like part of tonight's rule.

/** How the guest feels right now; drives the mouth and brows. */
export type Expression = 'neutral' | 'happy' | 'sad' | 'worried';

const INK = '#1b1030';
const SKIN = '#c9b6ff';
const HAIR = '#3a2a5e';
const PANTS = '#2b2140';
const CX = 50;

export const BODY_FILL: Record<Color, string> = {
  yellow: '#ffc93c',
  blue: '#4c7cff',
  pink: '#ff7ab6',
  green: '#2fbf71',
};

type Build = {
  head: { cy: number; r: number };
  torso: { x: number; y: number; w: number; h: number; rx: number };
  /** Where the legs start; they all end at the shoes. */
  hip: number;
  legW: number;
  legX: [number, number];
};

/** short ("round"), tall, broad ("square"): three silhouettes you can't confuse. */
const BUILD: Record<Shape, Build> = {
  round: {
    head: { cy: 47, r: 21 },
    torso: { x: 29, y: 64, w: 42, h: 36, rx: 17 },
    hip: 96,
    legW: 10,
    legX: [41, 59],
  },
  tall: {
    head: { cy: 22, r: 18 },
    torso: { x: 38, y: 37, w: 24, h: 46, rx: 9 },
    hip: 80,
    legW: 8,
    legX: [45, 55],
  },
  square: {
    head: { cy: 34, r: 19 },
    torso: { x: 23, y: 51, w: 54, h: 43, rx: 5 },
    hip: 92,
    legW: 11,
    legX: [40, 60],
  },
};

const FOOT_Y = 116;

const Hat = ({ hat, top }: { hat: Guest['hat']; top: number }) => {
  switch (hat) {
    case 'tophat':
      return (
        <g stroke={INK} strokeWidth={3} strokeLinejoin="round">
          <rect
            x={37}
            y={top - 24}
            width={26}
            height={22}
            rx={2}
            fill="#5a4a8f"
          />
          <rect
            x={41}
            y={top - 21}
            width={5}
            height={12}
            rx={2}
            fill="rgba(255,255,255,0.25)"
            stroke="none"
          />
          <rect x={37} y={top - 8} width={26} height={5} fill="#e0384a" />
          <rect
            x={29}
            y={top - 4}
            width={42}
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
            d={`M31 ${top + 8} Q31 ${top - 18} 50 ${top - 18} Q69 ${top - 18} 69 ${top + 8} Z`}
            fill="#ff8a3d"
          />
          <rect
            x={29}
            y={top + 2}
            width={42}
            height={8}
            rx={3}
            fill="#ffd2a8"
          />
          <circle cx={50} cy={top - 21} r={6} fill="#ffd2a8" />
        </g>
      );
    case 'crown':
      return (
        <path
          d={`M34 ${top + 3} L34 ${top - 14} L42 ${top - 6} L50 ${top - 18} L58 ${top - 6} L66 ${top - 14} L66 ${top + 3} Z`}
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

const EYE_DX = 7.5;

const Eyes = ({ eyewear, y }: { eyewear: Guest['eyewear']; y: number }) => {
  const pupils = (
    <g className="g-blink" fill={INK}>
      <ellipse cx={CX - EYE_DX} cy={y} rx={2.8} ry={3.5} />
      <ellipse cx={CX + EYE_DX} cy={y} rx={2.8} ry={3.5} />
      <circle cx={CX - EYE_DX + 1} cy={y - 1.3} r={1} fill="#fff" />
      <circle cx={CX + EYE_DX + 1} cy={y - 1.3} r={1} fill="#fff" />
    </g>
  );
  switch (eyewear) {
    case 'none':
      return pupils;
    case 'glasses':
      return (
        <g>
          {pupils}
          <g fill="rgba(255,255,255,0.35)" stroke={INK} strokeWidth={2.4}>
            <circle cx={CX - EYE_DX} cy={y} r={6.5} />
            <circle cx={CX + EYE_DX} cy={y} r={6.5} />
          </g>
          <path
            d={`M49 ${y - 1} Q50 ${y - 2.5} 51 ${y - 1}`}
            stroke={INK}
            strokeWidth={2.4}
            fill="none"
          />
        </g>
      );
    case 'shades':
      return (
        <g stroke={INK} strokeWidth={2.4} strokeLinejoin="round">
          <path d={`M33 ${y - 4} H67`} />
          <rect x={36} y={y - 5} width={13} height={9} rx={3.5} fill={INK} />
          <rect x={51} y={y - 5} width={13} height={9} rx={3.5} fill={INK} />
          <path
            d={`M39 ${y - 2.5} L42 ${y - 2.5}`}
            stroke="#8f86b8"
            strokeWidth={1.8}
          />
          <path
            d={`M54 ${y - 2.5} L57 ${y - 2.5}`}
            stroke="#8f86b8"
            strokeWidth={1.8}
          />
        </g>
      );
  }
};

const Mouth = ({ expression, y }: { expression: Expression; y: number }) => {
  const line = {
    stroke: INK,
    strokeWidth: 2.4,
    fill: 'none',
    strokeLinecap: 'round' as const,
  };
  switch (expression) {
    case 'happy':
      return (
        <path
          d={`M44 ${y - 1} Q50 ${y + 8} 56 ${y - 1} Z`}
          fill={INK}
          stroke={INK}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      );
    case 'sad':
      return <path d={`M45 ${y + 3} Q50 ${y - 2} 55 ${y + 3}`} {...line} />;
    case 'worried':
      return <ellipse cx={CX} cy={y + 1} rx={2.3} ry={2.9} fill={INK} />;
    case 'neutral':
      return <path d={`M46 ${y} Q50 ${y + 3.5} 54 ${y}`} {...line} />;
  }
};

const Brows = ({ expression, y }: { expression: Expression; y: number }) => {
  if (expression !== 'sad' && expression !== 'worried') return null;
  const lift = expression === 'worried' ? 2.6 : 1.4;
  return (
    <g stroke={INK} strokeWidth={2.4} strokeLinecap="round">
      <path d={`M38 ${y} L46 ${y - lift}`} />
      <path d={`M54 ${y - lift} L62 ${y}`} />
    </g>
  );
};

/** What they carry, drawn around a hand at (86, handY) and moved to the real hand. */
const Held = ({
  holding,
  handX,
  handY,
}: {
  holding: Guest['holding'];
  handX: number;
  handY: number;
}) => {
  if (holding === 'none') return null;
  const item = (() => {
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
          </g>
        );
      case 'briefcase':
        return (
          <g stroke={INK} strokeWidth={3} strokeLinejoin="round">
            <path
              d={`M81 ${handY + 3} V${handY - 2} H91 V${handY + 3}`}
              fill="none"
            />
            <rect
              x={73}
              y={handY + 3}
              width={26}
              height={19}
              rx={3}
              fill="#a8703f"
            />
            <path d={`M73 ${handY + 10} H99`} strokeWidth={2} />
          </g>
        );
    }
  })();
  return <g transform={`translate(${handX - 86} 0)`}>{item}</g>;
};

/** A sleeve from the shoulder to the hand: outline, then cloth, then the hand. */
const Arm = ({
  from,
  to,
  fill,
}: {
  from: [number, number];
  to: [number, number];
  fill: string;
}) => {
  const d = `M${from[0]} ${from[1]} L${to[0]} ${to[1]}`;
  return (
    <g strokeLinecap="round">
      <path d={d} stroke={INK} strokeWidth={10} />
      <path d={d} stroke={fill} strokeWidth={5.5} />
      <circle
        cx={to[0]}
        cy={to[1]}
        r={4.3}
        fill={SKIN}
        stroke={INK}
        strokeWidth={2.2}
      />
    </g>
  );
};

export const GuestArt = ({
  guest,
  className,
  title,
  alive = false,
  expression = 'neutral',
  compact = false,
}: {
  guest: Guest;
  className?: string;
  title?: string;
  /** Breathing, blinking and glancing around. For the guest at the door. */
  alive?: boolean;
  expression?: Expression;
  /** Trims the empty margins so the guest fills a small thumbnail. */
  compact?: boolean;
}) => {
  const id = useId().replace(/:/g, '');
  const b = BUILD[guest.shape];
  const { torso, head } = b;
  const fill = BODY_FILL[guest.color];
  const eyeY = head.cy + 1;
  const holds = guest.holding !== 'none';

  // Each guest gets their own rhythm, so a queue never moves in lockstep.
  const seed = hashString(guestKey(guest));
  const rhythm = { animationDelay: `${-(seed % 4000) / 1000}s` };
  const glance = { animationDelay: `${-((seed >>> 12) % 7000) / 1000}s` };

  const shoulderY = torso.y + 7;
  const handY = Math.min(torso.y + torso.h - (holds ? 6 : 1), 100);
  const leftHand: [number, number] = [torso.x - 5, handY];
  const rightHand: [number, number] = [
    torso.x + torso.w + (holds ? 10 : 5),
    holds ? handY - 4 : handY,
  ];

  return (
    <svg
      viewBox={compact ? '12 -22 94 148' : '0 -22 110 148'}
      className={`${alive ? 'alive' : ''} ${className ?? ''}`}
      role="img"
      aria-label={title ?? describeGuest(guest)}
    >
      <defs>
        <clipPath id={`clip-${id}`}>
          <rect
            x={torso.x}
            y={torso.y}
            width={torso.w}
            height={torso.h}
            rx={torso.rx}
          />
        </clipPath>
        {/* Bold enough to read on a thumbnail, on every outfit colour. */}
        <pattern
          id={`stripes-${id}`}
          width={10}
          height={10}
          patternUnits="userSpaceOnUse"
        >
          <rect y={0} width={10} height={4.5} fill="rgba(27,16,48,0.5)" />
        </pattern>
        <pattern
          id={`spots-${id}`}
          width={16}
          height={16}
          patternUnits="userSpaceOnUse"
        >
          <circle cx={4} cy={4} r={3.6} fill="rgba(27,16,48,0.5)" />
          <circle cx={12} cy={12} r={3.6} fill="rgba(27,16,48,0.5)" />
        </pattern>
      </defs>

      {/* shadow */}
      <ellipse cx={CX} cy={121} rx={26} ry={4} fill="rgba(0,0,0,0.25)" />

      {/* legs and shoes, which step when walking */}
      {b.legX.map((x, i) => (
        <g key={x} className={i === 0 ? 'g-foot-l' : 'g-foot-r'}>
          <rect
            x={x - b.legW / 2}
            y={b.hip - 4}
            width={b.legW}
            height={FOOT_Y - b.hip + 4}
            rx={3}
            fill={PANTS}
            stroke={INK}
            strokeWidth={2.5}
          />
          <ellipse
            cx={x + (i === 0 ? -2 : 2)}
            cy={FOOT_Y + 1}
            rx={b.legW / 2 + 4}
            ry={4.3}
            fill={INK}
          />
        </g>
      ))}

      <g className="g-rig" style={rhythm}>
        {/* arms behind the outfit */}
        <Arm from={[torso.x + 4, shoulderY]} to={leftHand} fill={fill} />
        <Arm
          from={[torso.x + torso.w - 4, shoulderY]}
          to={rightHand}
          fill={fill}
        />

        {/* outfit */}
        <rect
          x={torso.x}
          y={torso.y}
          width={torso.w}
          height={torso.h}
          rx={torso.rx}
          fill={fill}
        />
        {guest.pattern !== 'plain' && (
          <rect
            x={torso.x}
            y={torso.y}
            width={torso.w}
            height={torso.h}
            fill={`url(#${guest.pattern}-${id})`}
            clipPath={`url(#clip-${id})`}
          />
        )}
        <rect
          x={torso.x + 4}
          y={torso.y + 5}
          width={torso.w * 0.24}
          height={torso.h * 0.55}
          rx={torso.rx * 0.5}
          fill="rgba(255,255,255,0.2)"
          clipPath={`url(#clip-${id})`}
        />
        <rect
          x={torso.x}
          y={torso.y}
          width={torso.w}
          height={torso.h}
          rx={torso.rx}
          fill="none"
          stroke={INK}
          strokeWidth={3}
        />
        {/* collar */}
        <path
          d={`M${CX - 6} ${torso.y + 1} L${CX} ${torso.y + 8} L${CX + 6} ${torso.y + 1}`}
          fill={SKIN}
          stroke={INK}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />

        {/* head */}
        <circle
          cx={CX}
          cy={head.cy}
          r={head.r}
          fill={SKIN}
          stroke={INK}
          strokeWidth={3}
        />
        <path
          d={`M${CX - head.r} ${head.cy - 1} Q${CX - head.r} ${head.cy - head.r - 4} ${CX} ${head.cy - head.r - 2} Q${CX + head.r} ${head.cy - head.r - 4} ${CX + head.r} ${head.cy - 1} Q${CX + head.r * 0.45} ${head.cy - head.r * 0.62} ${CX} ${head.cy - head.r * 0.5} Q${CX - head.r * 0.55} ${head.cy - head.r * 0.68} ${CX - head.r} ${head.cy - 1} Z`}
          fill={HAIR}
          stroke={INK}
          strokeWidth={2.4}
          strokeLinejoin="round"
        />
        <g style={glance} className="g-look">
          <Eyes eyewear={guest.eyewear} y={eyeY} />
        </g>
        <Brows expression={expression} y={eyeY - 7} />
        <Mouth expression={expression} y={head.cy + 10} />
        <circle
          cx={CX - 12}
          cy={head.cy + 7}
          r={2.8}
          fill="rgba(255,90,120,0.4)"
        />
        <circle
          cx={CX + 12}
          cy={head.cy + 7}
          r={2.8}
          fill="rgba(255,90,120,0.4)"
        />

        <Hat hat={guest.hat} top={head.cy - head.r + 3} />
        <Held
          holding={guest.holding}
          handX={rightHand[0]}
          handY={rightHand[1]}
        />
      </g>
    </svg>
  );
};

const BUILD_WORDS: Record<Shape, string> = {
  round: 'short',
  tall: 'tall',
  square: 'broad',
};

/** Screen-reader description, e.g. "tall guest in a striped blue outfit, wearing a crown". */
export const describeGuest = (g: Guest): string => {
  const outfit = [
    g.pattern === 'plain'
      ? ''
      : g.pattern === 'stripes'
        ? 'striped'
        : 'spotted',
    g.color,
    'outfit',
  ]
    .filter(Boolean)
    .join(' ');
  const extras = [
    g.hat !== 'none' && `wearing a ${g.hat === 'tophat' ? 'top hat' : g.hat}`,
    g.eyewear !== 'none' &&
      `with ${g.eyewear === 'shades' ? 'sunglasses' : 'glasses'}`,
    g.holding !== 'none' &&
      `carrying ${g.holding === 'flowers' ? 'flowers' : `a ${g.holding}`}`,
  ].filter(Boolean);
  return [`${BUILD_WORDS[g.shape]} guest in a ${outfit}`, ...extras].join(', ');
};
