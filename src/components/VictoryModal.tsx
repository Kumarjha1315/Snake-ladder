import { RotateCcw, Trophy } from 'lucide-react';
import type { Player } from '../types/game';
import { AvatarIcon } from './AvatarIcon';

interface VictoryModalProps {
  winner: Player | null;
  players: Player[];
  turnCount: number;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
}

export function VictoryModal({
  winner,
  players,
  turnCount,
  onPlayAgain,
  onBackToLobby,
}: VictoryModalProps) {
  if (!winner) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border p-6 shadow-2xl space-y-5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex items-center gap-4">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-full text-white shrink-0"
            style={{ backgroundColor: winner.color }}
          >
            <Trophy size={26} />
          </div>
          <div>
            <h2 id="victory-title" className="font-display text-2xl font-bold">
              {winner.name} Wins the Match
            </h2>
            <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Reached Cell 100 in <span className="font-mono-num">{winner.stats.turnsTaken}</span> personal turns
              {' · '}
              <span className="font-mono-num">{turnCount}</span> total match turns
            </p>
          </div>
        </div>

        {/* Match Summary Table */}
        <div className="overflow-x-auto border-t border-b py-3" style={{ borderColor: 'var(--border-hairline)' }}>
          <table className="w-full text-left text-xs">
            <thead>
              <tr style={{ color: 'var(--text-secondary)' }}>
                <th className="py-1.5 font-medium">Player</th>
                <th className="py-1.5 font-medium text-right">Cell</th>
                <th className="py-1.5 font-medium text-right">Rolls</th>
                <th className="py-1.5 font-medium text-right">Climbers</th>
                <th className="py-1.5 font-medium text-right">Hazards</th>
              </tr>
            </thead>
            <tbody>
              {players.map((p) => (
                <tr key={p.id} className="border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                  <td className="py-2 font-medium">
                    <div className="flex items-center gap-2">
                      <span
                        className="flex h-5 w-5 items-center justify-center rounded-full text-white"
                        style={{ backgroundColor: p.color }}
                      >
                        <AvatarIcon avatar={p.avatar} size={11} />
                      </span>
                      <span>{p.name}</span>
                    </div>
                  </td>
                  <td className="py-2 text-right font-mono-num">{p.position}</td>
                  <td className="py-2 text-right font-mono-num">{p.stats.rolls}</td>
                  <td className="py-2 text-right font-mono-num">{p.stats.climbersTaken}</td>
                  <td className="py-2 text-right font-mono-num">{p.stats.hazardsHit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer hover:opacity-90"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-text)',
            }}
          >
            <RotateCcw size={16} />
            <span>Play Again (New Board)</span>
          </button>
          <button
            type="button"
            onClick={onBackToLobby}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border px-5 py-2.5 text-sm font-semibold cursor-pointer hover:opacity-85"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            Return to Lobby
          </button>
        </div>
      </div>
    </div>
  );
}
