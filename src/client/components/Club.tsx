// The club behind the rope: the door guests walk through, the queue still
// waiting outside, and lights sweeping the dark.

const INK = '#1b1030';

/** The club door. Swings open, spilling light, as a guest walks in. */
export const ClubDoor = ({ open }: { open: boolean }) => (
  <svg
    viewBox="0 0 140 170"
    className="absolute bottom-[34px] left-1/2 -translate-x-1/2 h-[78%] max-h-[230px] w-auto pointer-events-none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="club-inside" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffd84a" />
        <stop offset="1" stopColor="#ff4fa3" />
      </linearGradient>
      <radialGradient id="club-spill" cx="0.5" cy="0" r="1">
        <stop offset="0" stopColor="#ffd84a" stopOpacity="0.55" />
        <stop offset="1" stopColor="#ffd84a" stopOpacity="0" />
      </radialGradient>
    </defs>

    {/* neon sign */}
    <g className="neon-flicker">
      <rect
        x={40}
        y={4}
        width={60}
        height={22}
        rx={11}
        fill="none"
        stroke="#ff4fa3"
        strokeWidth={3}
      />
      <text
        x={70}
        y={20}
        textAnchor="middle"
        fontFamily="Bungee, sans-serif"
        fontSize={13}
        fill="#ffd1ea"
        style={{ filter: 'drop-shadow(0 0 4px #ff4fa3)' }}
      >
        VIP
      </text>
    </g>

    {/* frame and the light inside */}
    <rect
      x={30}
      y={34}
      width={80}
      height={132}
      rx={6}
      fill="#0d0719"
      stroke={INK}
      strokeWidth={4}
    />
    <rect
      x={36}
      y={40}
      width={68}
      height={126}
      rx={3}
      fill="url(#club-inside)"
      className={open ? 'party' : ''}
      style={{ opacity: open ? 1 : 0.12, transition: 'opacity 180ms ease-out' }}
    />

    {/* the door itself, hinged on the left */}
    <g
      style={{
        transformBox: 'fill-box',
        transformOrigin: '0% 50%',
        transform: open ? 'scaleX(0.14)' : 'scaleX(1)',
        transition: 'transform 220ms ease-out',
      }}
    >
      <rect
        x={36}
        y={40}
        width={68}
        height={126}
        rx={3}
        fill="#4a2c1d"
        stroke={INK}
        strokeWidth={3}
      />
      <rect
        x={44}
        y={50}
        width={52}
        height={46}
        rx={4}
        fill="#38200f"
        stroke={INK}
        strokeWidth={2}
      />
      <rect
        x={44}
        y={104}
        width={52}
        height={52}
        rx={4}
        fill="#38200f"
        stroke={INK}
        strokeWidth={2}
      />
      <circle
        cx={92}
        cy={102}
        r={4}
        fill="var(--color-brass)"
        stroke={INK}
        strokeWidth={2}
      />
    </g>

    {/* light on the pavement */}
    <path
      d="M36 166 L104 166 L134 170 L6 170 Z"
      fill="url(#club-spill)"
      style={{ opacity: open ? 1 : 0, transition: 'opacity 180ms ease-out' }}
    />
  </svg>
);

/** Shadowy figures still in line. Fewer as the night goes on. */
export const Queue = ({ count }: { count: number }) => (
  <div
    className="absolute bottom-[30px] right-[3%] flex items-end gap-1 pointer-events-none"
    aria-hidden="true"
  >
    {Array.from({ length: Math.max(0, Math.min(3, count)) }, (_, i) => (
      <svg
        key={i}
        viewBox="0 0 40 60"
        className="queue-bob w-auto"
        style={{
          height: 44 - i * 6,
          opacity: 0.75 - i * 0.18,
          animationDelay: `${-i * 0.7}s`,
        }}
      >
        <rect
          x={4}
          y={[14, 4, 18][i % 3]}
          width={32}
          height={[44, 54, 40][i % 3]}
          rx={[16, 14, 6][i % 3]}
          fill="#2a1a4a"
          stroke="#140b26"
          strokeWidth={2}
        />
        <circle cx={15} cy={[28, 20, 30][i % 3]} r={2} fill="#cbbcff" />
        <circle cx={25} cy={[28, 20, 30][i % 3]} r={2} fill="#cbbcff" />
      </svg>
    ))}
  </div>
);

/** Two slow spotlight beams behind everything. */
export const Beams = ({ tint }: { tint: string }) => (
  <div
    className="absolute inset-0 overflow-hidden pointer-events-none"
    aria-hidden="true"
  >
    {[22, 78].map((left, i) => (
      <div
        key={left}
        className="beam absolute -top-4 h-[140%] w-[70px]"
        style={{
          left: `${left}%`,
          background: `linear-gradient(to bottom, ${tint}, transparent 75%)`,
          opacity: 0.16,
          filter: 'blur(6px)',
          animationDelay: `${-i * 4.5}s`,
          animationDirection: i ? 'alternate-reverse' : 'alternate',
        }}
      />
    ))}
  </div>
);
