import { seeded } from '../../shared/game/random';

// A one-shot burst of neon confetti for cracking the night. Pure CSS: each
// piece gets its own drift, spin and delay. Hidden for reduced motion.

const COLORS = [
  '#ff4fa3',
  '#ffd84a',
  '#3ddc97',
  '#7ec8ff',
  '#c9b6ff',
  '#fff4e0',
];
const PIECES = 46;

const rand = seeded('confetti');
const pieces = Array.from({ length: PIECES }, (_, i) => ({
  left: 50 + (rand() - 0.5) * 30,
  dx: (rand() - 0.5) * 340,
  rise: 140 + rand() * 180,
  spin: (rand() - 0.5) * 1080,
  delay: rand() * 0.12,
  dur: 1.3 + rand() * 0.7,
  w: 6 + rand() * 6,
  round: i % 4 === 0,
  color: COLORS[i % COLORS.length],
}));

export const Confetti = () => {
  return (
    <div
      className="confetti pointer-events-none absolute inset-0 overflow-hidden z-30"
      aria-hidden="true"
    >
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            width: p.w,
            height: p.round ? p.w : p.w * 0.45,
            borderRadius: p.round ? '50%' : 2,
            background: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.dur}s`,
          }}
          ref={(el) => {
            el?.style.setProperty('--dx', `${p.dx}px`);
            el?.style.setProperty('--rise', `${-p.rise}px`);
            el?.style.setProperty('--spin', `${p.spin}deg`);
          }}
        />
      ))}
    </div>
  );
};
