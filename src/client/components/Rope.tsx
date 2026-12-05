/** Brass posts and a velvet rope behind the guest's feet. */
export const Rope = () => (
  <svg
    viewBox="0 0 400 80"
    className="absolute bottom-0 left-0 w-full h-[70px]"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <path
      d="M30 34 Q120 74 200 40 Q280 74 370 34"
      stroke="#7d0f28"
      strokeWidth={11}
      fill="none"
      strokeLinecap="round"
    />
    <path
      d="M30 32 Q120 72 200 38 Q280 72 370 32"
      stroke="var(--color-velvet)"
      strokeWidth={7}
      fill="none"
      strokeLinecap="round"
    />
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
