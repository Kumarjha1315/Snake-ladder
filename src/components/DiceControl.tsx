import { Dices } from 'lucide-react';

interface DiceControlProps {
  value: number | null;
  isRolling: boolean;
  disabled: boolean;
  isAiTurn: boolean;
  isPaused: boolean;
  playerName: string;
  playerColor: string;
  onRoll: () => void;
}

const PIP_POSITIONS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

export function DiceControl({
  value,
  isRolling,
  disabled,
  isAiTurn,
  isPaused,
  playerName,
  playerColor,
  onRoll,
}: DiceControlProps) {
  const displayFace = value ?? 1;
  const pips = PIP_POSITIONS[displayFace] ?? PIP_POSITIONS[1];

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        type="button"
        onClick={onRoll}
        disabled={disabled}
        aria-label={`Roll dice for ${playerName}`}
        className={`group relative flex h-24 w-24 items-center justify-center rounded-2xl border transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 ${
          disabled
            ? 'cursor-not-allowed opacity-65'
            : 'cursor-pointer hover:-translate-y-0.5 active:scale-95'
        } ${isRolling ? 'animate-spin' : ''}`}
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: disabled ? 'var(--border-hairline)' : playerColor,
          boxShadow: '0 8px 20px rgba(0,0,0,0.12)',
        }}
      >
        <svg viewBox="0 0 100 100" className="h-20 w-20" aria-hidden="true">
          <rect
            x="6"
            y="6"
            width="88"
            height="88"
            rx="16"
            fill="var(--bg-surface-muted)"
            stroke="var(--border-hairline)"
            strokeWidth="2"
          />
          {pips.map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r={8.5} fill="var(--text-primary)" />
          ))}
        </svg>
      </button>

      <button
        type="button"
        onClick={onRoll}
        disabled={disabled}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold whitespace-nowrap transition-opacity duration-150 disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{
          backgroundColor: 'var(--accent-primary)',
          color: 'var(--accent-primary-text)',
        }}
      >
        <Dices size={18} />
        <span>
          {isPaused
            ? 'Match Paused'
            : isAiTurn
              ? `${playerName} Rolling...`
              : isRolling
                ? 'Rolling...'
                : 'Roll Dice (Space)'}
        </span>
      </button>
    </div>
  );
}
