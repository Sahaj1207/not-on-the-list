import { OwnerFace } from './Owner';

export const Loading = ({ text = 'Checking the list…' }: { text?: string }) => (
  <div className="h-full flex flex-col items-center justify-center gap-3">
    <OwnerFace mood="neutral" className="w-14 h-14 bob" />
    <p className="text-muted font-bold">{text}</p>
  </div>
);

export const Problem = ({
  text,
  action,
}: {
  text: string;
  action?: { label: string; run: () => void };
}) => (
  <div className="h-full flex flex-col items-center justify-center gap-3 px-6 text-center">
    <OwnerFace mood="cross" className="w-14 h-14" />
    <p className="font-bold">{text}</p>
    {action && (
      <button
        className="rounded-2xl bg-neon text-ink font-display px-5 py-2"
        onClick={action.run}
      >
        {action.label}
      </button>
    )}
  </div>
);
