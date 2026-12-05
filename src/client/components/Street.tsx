// The street outside the club: a strip of night sky, a brick wall, wet
// pavement that catches the neon, and a clock on the wall. As the line goes
// by, the clock runs from 10 PM to 4 AM and the sky goes dark and starry.

const START_MIN = 22 * 60;
const SPAN_MIN = 6 * 60;

const mix = (a: string, b: string, t: number): string => {
  const ch = (hex: string, i: number) =>
    parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const c = [0, 1, 2].map((i) =>
    Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t)
  );
  return `rgb(${c.join(',')})`;
};

/** "11:40 PM" for how far through the night we are (0 to 1). */
export const clockTime = (progress: number): string => {
  const mins = START_MIN + Math.round((progress * SPAN_MIN) / 5) * 5;
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${h24 < 12 ? 'AM' : 'PM'}`;
};

// Fixed star positions (x%, y%); more of them appear as it gets late.
const STARS = [
  [8, 30],
  [17, 62],
  [26, 22],
  [34, 70],
  [41, 40],
  [58, 28],
  [63, 66],
  [71, 18],
  [79, 52],
  [86, 30],
  [93, 68],
  [12, 80],
  [48, 76],
  [67, 44],
  [90, 12],
  [3, 50],
];

export const Street = ({ progress }: { progress: number }) => {
  const p = Math.max(0, Math.min(1, progress));
  const skyTop = mix('#3b2a7a', '#07040f', p);
  const skyLow = mix('#7a3b7a', '#170b2a', p);
  const stars = Math.round(4 + p * (STARS.length - 4));

  return (
    <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
      {/* sky */}
      <div
        className="absolute inset-x-0 top-0 h-[22%] transition-[background] duration-700"
        style={{ background: `linear-gradient(${skyTop}, ${skyLow})` }}
      >
        {STARS.slice(0, stars).map(([x, y], i) => (
          <span
            key={i}
            className="absolute w-[2px] h-[2px] rounded-full bg-cream twinkle"
            style={{
              left: `${x}%`,
              top: `${y}%`,
              animationDelay: `${-i * 0.7}s`,
            }}
          />
        ))}
        <span
          className="absolute w-5 h-5 rounded-full"
          style={{
            right: '9%',
            top: `${18 + p * 30}%`,
            background: '#fff4e0',
            boxShadow:
              '0 0 14px rgba(255,244,224,0.55), inset -5px -2px 0 #e6dcc8',
            transition: 'top 700ms ease',
          }}
        />
      </div>

      {/* brick wall, with a ledge along the top */}
      <svg
        className="absolute inset-x-0 top-[22%] bottom-[30px] w-full h-[calc(78%-30px)]"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern
            id="bricks"
            width="44"
            height="22"
            patternUnits="userSpaceOnUse"
          >
            <rect width="44" height="22" fill="#3a1e2e" />
            <path
              d="M0 0.75 H44 M0 11.75 H44 M22 0 V11 M0 11 V22 M44 11 V22"
              stroke="#22101b"
              strokeWidth="1.5"
            />
            <rect
              x="3"
              y="3"
              width="15"
              height="2"
              rx="1"
              fill="rgba(255,255,255,0.05)"
            />
            <rect
              x="25"
              y="14"
              width="15"
              height="2"
              rx="1"
              fill="rgba(255,255,255,0.05)"
            />
          </pattern>
          <linearGradient id="wall-shade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="rgba(0,0,0,0.45)" />
            <stop offset="0.5" stopColor="rgba(0,0,0,0.1)" />
            <stop offset="1" stopColor="rgba(0,0,0,0.35)" />
          </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#bricks)" />
        <rect width="100%" height="100%" fill="url(#wall-shade)" />
        <rect width="100%" height="6" fill="#22101b" />
      </svg>

      {/* wet pavement, catching the neon above it */}
      <div
        className="absolute inset-x-0 bottom-0 h-[30px]"
        style={{
          background:
            'radial-gradient(ellipse 26% 70% at 50% 15%, rgba(255,79,163,0.45), transparent 70%),' +
            'radial-gradient(ellipse 6% 50% at 8% 30%, rgba(233,180,76,0.35), transparent 70%),' +
            'radial-gradient(ellipse 6% 50% at 92% 30%, rgba(233,180,76,0.35), transparent 70%),' +
            'linear-gradient(#1a0f26, #0c0614)',
        }}
      >
        <div className="absolute inset-x-[30%] top-[40%] h-[2px] rounded-full bg-neon/30 blur-[1px] shimmer" />
      </div>

      {/* clock on the wall */}
      <div className="absolute left-[4%] top-[27%] rounded-lg border-2 border-brass/80 bg-night/85 px-1.5 py-0.5 shadow-[0_0_10px_rgba(233,180,76,0.25)]">
        <p className="font-display text-[11px] leading-none text-neon-2 tabular-nums">
          {clockTime(p)}
        </p>
      </div>
    </div>
  );
};
