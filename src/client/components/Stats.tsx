import type { Me, NightStats } from '../../shared/api';

// The "come back tomorrow" card: your week, your totals, and how everyone
// else did tonight, with your own bar lit up.

const WEEKDAY = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const BUCKETS: { label: string; from: number; to: number }[] = [
  { label: '3–4', from: 3, to: 4 },
  { label: '5–6', from: 5, to: 6 },
  { label: '7–8', from: 7, to: 8 },
  { label: '9–10', from: 9, to: 10 },
  { label: '11–13', from: 11, to: 13 },
  { label: '14–16', from: 14, to: 16 },
  { label: '17+', from: 17, to: Infinity },
];

const Total = ({ value, label }: { value: string; label: string }) => (
  <div className="text-center">
    <p className="font-display text-2xl leading-none">{value}</p>
    <p className="text-[10px] uppercase tracking-widest font-bold text-muted mt-1">
      {label}
    </p>
  </div>
);

export const Stats = ({
  me,
  stats,
  myScore,
  cracked,
}: {
  me: Me;
  stats: NightStats;
  myScore: number;
  cracked: boolean;
}) => {
  const rows = [
    ...BUCKETS.map((b) => ({
      label: b.label,
      count: stats.histogram.reduce(
        (acc, n, i) => (i >= b.from && i <= b.to ? acc + n : acc),
        0
      ),
      mine: cracked && myScore >= b.from && myScore <= b.to,
    })),
    { label: 'Busted', count: stats.plays - stats.cracked, mine: !cracked },
  ];
  const most = Math.max(1, ...rows.map((r) => r.count));
  const crackedPct =
    me.plays > 0 ? Math.round((me.cracked / me.plays) * 100) : 0;
  const today = me.week[me.week.length - 1]?.dateKey;

  return (
    <section
      className="mx-3 rounded-3xl bg-night-2 border-2 border-plum-2 p-4"
      aria-label="Your stats"
    >
      <div className="grid grid-cols-3 gap-2">
        <Total value={String(me.plays)} label="Played" />
        <Total value={`${crackedPct}%`} label="Cracked" />
        <Total value={`🔥${me.bestStreak}`} label="Best streak" />
      </div>

      <p className="text-[11px] uppercase tracking-widest font-bold text-muted mt-4 mb-1.5">
        Your week
      </p>
      <ol className="grid grid-cols-7 gap-1.5">
        {me.week.map((d) => {
          const day = WEEKDAY[new Date(`${d.dateKey}T00:00:00Z`).getUTCDay()];
          const isToday = d.dateKey === today;
          return (
            <li
              key={d.dateKey}
              className="flex flex-col items-center gap-1"
              aria-label={`${d.dateKey}: ${d.outcome ?? 'not played'}`}
            >
              <span
                className={`text-[10px] font-extrabold ${isToday ? 'text-neon-2' : 'text-muted'}`}
              >
                {day}
              </span>
              <span
                className={`w-8 h-8 rounded-full grid place-items-center text-sm font-black text-ink ${
                  d.outcome === 'cracked'
                    ? 'bg-in'
                    : d.outcome === 'busted'
                      ? 'bg-out'
                      : 'border-2 border-dashed border-muted/40'
                } ${isToday ? 'ring-2 ring-neon-2 ring-offset-2 ring-offset-night-2' : ''}`}
              >
                {d.outcome === 'cracked'
                  ? '✓'
                  : d.outcome === 'busted'
                    ? '✕'
                    : ''}
              </span>
            </li>
          );
        })}
      </ol>

      <p className="text-[11px] uppercase tracking-widest font-bold text-muted mt-4 mb-1.5">
        How tonight went · {stats.plays} bouncer{stats.plays === 1 ? '' : 's'}
      </p>
      <ul
        className="flex flex-col gap-1"
        aria-label="Scores tonight, in guests"
      >
        {rows.map((r) => (
          <li
            key={r.label}
            className="grid grid-cols-[44px_1fr] items-center gap-2 text-xs font-bold"
          >
            <span className="text-right text-muted">{r.label}</span>
            <span className="flex items-center">
              <span
                className={`h-5 rounded-md flex items-center justify-end px-1.5 text-[11px] font-extrabold transition-[width] duration-700 ${
                  r.mine ? 'bg-neon text-ink' : 'bg-plum-2 text-cream'
                }`}
                style={{ width: `max(22px, ${(r.count / most) * 100}%)` }}
              >
                {r.count}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
};
