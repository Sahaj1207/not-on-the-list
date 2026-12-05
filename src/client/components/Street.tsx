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

      {/* the club front: dark painted wall with neon trim */}
      <div
        className="absolute inset-x-0 top-[22%] bottom-[30px]"
        style={{
          background:
            'repeating-linear-gradient(90deg, rgba(255,255,255,0.025) 0 2px, transparent 2px 46px),' +
            'linear-gradient(#170c26, #241238 60%, #1a0d2a)',
          borderTop: '3px solid #ff4fa3',
          boxShadow: 'inset 0 6px 14px -6px rgba(255,79,163,0.7)',
        }}
      >
        {/* party bulbs strung along the top */}
        <div className="absolute inset-x-0 top-[6px] flex justify-around px-2">
          {Array.from({ length: 14 }, (_, i) => (
            <span
              key={i}
              className="w-[6px] h-[6px] rounded-full twinkle"
              style={{
                marginTop: `${Math.abs(Math.sin(i * 0.9)) * 6}px`,
                background: ['#ffd84a', '#ff4fa3', '#4fd6ff', '#7dff9a'][i % 4],
                boxShadow: `0 0 6px ${['#ffd84a', '#ff4fa3', '#4fd6ff', '#7dff9a'][i % 4]}`,
                animationDelay: `${-i * 0.35}s`,
              }}
            />
          ))}
        </div>

        {/* two lit windows with people dancing inside */}
        {['12%', '72%'].map((left, w) => (
          <div
            key={left}
            className="absolute top-[34%] w-[16%] h-[38%] rounded-t-[40%] overflow-hidden border-2 border-[#0d0719] party"
            style={{
              left,
              background: 'linear-gradient(#ff4fa3, #7b2cff)',
              boxShadow: '0 0 16px rgba(255,79,163,0.5)',
            }}
          >
            {[18, 48, 76].map((x, i) => (
              <span
                key={x}
                className="dance absolute bottom-0 w-[22%] h-[62%] rounded-t-full bg-[#1b0b2e]"
                style={{
                  left: `${x - 10}%`,
                  animationDelay: `${-(i + w) * 0.27}s`,
                }}
              />
            ))}
          </div>
        ))}

        {/* neon OPEN sign */}
        <p
          className="absolute right-[5%] top-[16%] font-display text-[10px] leading-none text-[#7dff9a] neon-flicker"
          style={{ textShadow: '0 0 6px #7dff9a' }}
        >
          OPEN
        </p>
      </div>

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
