/**
 * Brass posts and a velvet rope behind the guest's feet. When `open`, the
 * rope unhooks in the middle and both halves swing down to let a guest by.
 */
export const Rope = ({ open = false }: { open?: boolean }) => {
  const half = (d: string, inner: string, hinge: string, angle: number) => (
    <g
      style={{
        transformOrigin: hinge,
        transform: open ? `rotate(${angle}deg)` : 'none',
        transition: open
          ? 'transform 200ms cubic-bezier(0.3, 1.4, 0.5, 1)'
          : 'transform 320ms ease-out 120ms',
      }}
    >
      <path
        d={d}
        stroke="#7d0f28"
        strokeWidth={11}
        fill="none"
        strokeLinecap="round"
      />
      <path
        d={inner}
        stroke="var(--color-velvet)"
        strokeWidth={7}
        fill="none"
        strokeLinecap="round"
      />
    </g>
  );
  return (
    <svg
      viewBox="0 0 400 80"
      className="absolute bottom-0 left-0 w-full h-[70px] pointer-events-none"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {half('M30 34 Q120 74 200 40', 'M30 32 Q120 72 200 38', '30px 32px', 32)}
      {half(
        'M200 40 Q280 74 370 34',
        'M200 38 Q280 72 370 32',
        '370px 32px',
        -32
      )}
      {[30, 370].map((x) => (
        <g key={x}>
          <rect
            x={x - 5}
            y={30}
            width={10}
            height={46}
            rx={3}
            fill="var(--color-brass)"
            stroke="#1b1030"
            strokeWidth={2.5}
          />
          <circle
            cx={x}
            cy={26}
            r={9}
            fill="var(--color-brass)"
            stroke="#1b1030"
            strokeWidth={2.5}
          />
          <rect
            x={x - 12}
            y={72}
            width={24}
            height={7}
            rx={3}
            fill="var(--color-brass)"
            stroke="#1b1030"
            strokeWidth={2.5}
          />
        </g>
      ))}
    </svg>
  );
};
