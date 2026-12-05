// The club owner: reacts to every call you make at the door.

export type Mood = 'neutral' | 'pleased' | 'cross' | 'smug';

const INK = '#1b1030';

export const OwnerFace = ({
  mood,
  className,
}: {
  mood: Mood;
  className?: string;
}) => {
  const mouth = {
    neutral: 'M23 37 H33',
    pleased: 'M22 35 Q28 41 34 35',
    cross: 'M22 39 Q28 34 34 39',
    smug: 'M22 37 Q30 40 34 34',
  }[mood];
  const brows = {
    neutral: ['M17 20 L24 20', 'M32 20 L39 20'],
    pleased: ['M17 19 Q20 16 24 18', 'M32 18 Q36 16 39 19'],
    cross: ['M17 18 L24 21', 'M32 21 L39 18'],
    smug: ['M17 20 L24 20', 'M32 18 Q36 15 39 18'],
  }[mood];
  return (
    <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
      <circle
        cx={28}
        cy={28}
        r={24}
        fill="#c9b6ff"
        stroke={INK}
        strokeWidth={3}
      />
      <path
        d="M8 22 Q28 2 48 22 Q46 10 28 8 Q10 10 8 22 Z"
        fill="#3a2a5e"
        stroke={INK}
        strokeWidth={2.5}
      />
      {brows.map((d) => (
        <path
          key={d}
          d={d}
          stroke={INK}
          strokeWidth={2.6}
          strokeLinecap="round"
          fill="none"
        />
      ))}
      <g className="owner-blink">
        <circle cx={21} cy={25} r={2.6} fill={INK} />
        <circle cx={35} cy={25} r={2.6} fill={INK} />
      </g>
      <path
        d="M18 31 Q23 28 28 31 Q33 28 38 31 Q33 34 28 32 Q23 34 18 31 Z"
        fill="#3a2a5e"
        stroke={INK}
        strokeWidth={1.6}
      />
      <path
        d={mouth}
        stroke={INK}
        strokeWidth={2.6}
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M20 52 L28 47 L36 52 L36 56 L20 56 Z"
        fill="#ff4fa3"
        stroke={INK}
        strokeWidth={2.2}
      />
    </svg>
  );
};

export const Owner = ({ mood, line }: { mood: Mood; line: string }) => (
  <div className="flex items-center gap-2.5 px-3" aria-live="polite">
    <span key={`face:${line}`} className="owner-talk shrink-0">
      <OwnerFace
        mood={mood}
        className={`block w-11 h-11 ${mood === 'cross' ? 'shake' : ''}`}
      />
    </span>
    <div
      key={`line:${line}`}
      className="pop-in relative rounded-2xl rounded-bl-sm bg-cream text-ink px-3 py-1.5 text-[15px] font-bold leading-snug shadow-[0_3px_0_rgba(0,0,0,0.35)]"
    >
      {line}
    </div>
  </div>
);
