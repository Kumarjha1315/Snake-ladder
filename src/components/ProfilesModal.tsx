import { Trash2, UserPlus, X } from 'lucide-react';
import { useState } from 'react';
import { AVATAR_OPTIONS, TOKEN_COLORS } from '../data/themes';
import { computeDerivedStats } from '../engine/storage';
import type { AvatarId, UserProfile } from '../types/game';
import { AvatarIcon } from './AvatarIcon';

interface ProfilesModalProps {
  isOpen: boolean;
  profiles: UserProfile[];
  onClose: () => void;
  onCreateProfile: (username: string, avatar: AvatarId, accentColor: string) => void;
  onDeleteProfile: (id: string) => void;
}

export function ProfilesModal({
  isOpen,
  profiles,
  onClose,
  onCreateProfile,
  onDeleteProfile,
}: ProfilesModalProps) {
  const [username, setUsername] = useState('');
  const [avatar, setAvatar] = useState<AvatarId>('compass');
  const [accentColor, setAccentColor] = useState(TOKEN_COLORS[0].value);
  const [selectedId, setSelectedId] = useState<string | null>(profiles[0]?.id ?? null);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const activeProfile =
    profiles.find((p) => p.id === selectedId) ?? profiles[0] ?? null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = username.trim();
    if (!/^[a-zA-Z0-9]{3,16}$/.test(trimmed)) {
      setError('Username must be 3 to 16 alphanumeric characters (letters and numbers only).');
      return;
    }
    if (profiles.some((p) => p.username.toLowerCase() === trimmed.toLowerCase())) {
      setError('A local profile with that username already exists.');
      return;
    }
    onCreateProfile(trimmed, avatar, accentColor);
    setUsername('');
    setError('');
  };

  const derived = activeProfile ? computeDerivedStats(activeProfile.stats) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profiles-modal-title"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div
          className="flex items-center justify-between border-b px-6 py-4"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div>
            <h2 id="profiles-modal-title" className="font-display text-xl font-bold">
              Local Profiles &amp; Career Analytics
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Stored locally on this device · Assign profiles in the Match Lobby to track telemetry
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profiles modal"
            className="flex h-10 w-10 items-center justify-center rounded-lg border cursor-pointer hover:opacity-80"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 overflow-y-auto">
          {/* Left: Create Profile + Saved List */}
          <div
            className="md:col-span-5 border-b md:border-b-0 md:border-r p-6 space-y-6"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <h3 className="text-sm font-semibold">Create New Profile</h3>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Username (3–16 alphanumeric)
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (error) setError('');
                  }}
                  maxLength={16}
                  placeholder="e.g. Alex01"
                  className="w-full min-h-10 rounded-lg border px-3 py-2 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface-muted)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
                {error && (
                  <p className="mt-1.5 text-xs font-medium" style={{ color: 'var(--accent-hazard)' }}>
                    {error}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Avatar Icon
                  </label>
                  <select
                    value={avatar}
                    onChange={(e) => setAvatar(e.target.value as AvatarId)}
                    className="w-full min-h-10 rounded-lg border px-2.5 py-2 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-surface-muted)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {AVATAR_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Token Color
                  </label>
                  <div className="flex items-center gap-1.5 pt-1.5 flex-wrap">
                    {TOKEN_COLORS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setAccentColor(c.value)}
                        aria-label={`Color ${c.name}`}
                        className="h-6 w-6 rounded-full cursor-pointer"
                        style={{
                          backgroundColor: c.value,
                          boxShadow:
                            accentColor === c.value
                              ? '0 0 0 2px var(--bg-surface), 0 0 0 4px var(--text-primary)'
                              : undefined,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer hover:opacity-90"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-text)',
                }}
              >
                <UserPlus size={16} />
                <span>Create Profile</span>
              </button>
            </form>

            <div className="space-y-2 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
              <h3 className="text-sm font-semibold">Saved Profiles ({profiles.length})</h3>
              {profiles.length === 0 ? (
                <p className="text-xs py-4" style={{ color: 'var(--text-secondary)' }}>
                  No local profiles yet. Create one above to record your lifetime statistics.
                </p>
              ) : (
                <div className="space-y-2">
                  {profiles.map((profile) => {
                    const isSelected = activeProfile?.id === profile.id;
                    return (
                      <div
                        key={profile.id}
                        className="flex items-center justify-between gap-2 rounded-lg border p-2.5"
                        style={{
                          backgroundColor: isSelected
                            ? 'var(--bg-surface-muted)'
                            : 'transparent',
                          borderColor: isSelected
                            ? 'var(--accent-primary)'
                            : 'var(--border-hairline)',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedId(profile.id)}
                          className="flex flex-1 items-center gap-2.5 text-left cursor-pointer min-w-0"
                        >
                          <span
                            className="flex h-8 w-8 items-center justify-center rounded-full text-white shrink-0"
                            style={{ backgroundColor: profile.accentColor }}
                          >
                            <AvatarIcon avatar={profile.avatar} size={14} />
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold truncate">{profile.username}</div>
                            <div className="font-mono-num text-xs" style={{ color: 'var(--text-secondary)' }}>
                              {profile.stats.gamesPlayed} games · {profile.stats.gamesWon} wins
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProfile(profile.id)}
                          aria-label={`Delete ${profile.username}`}
                          className="flex h-8 w-8 items-center justify-center rounded-md opacity-70 hover:opacity-100 cursor-pointer"
                          style={{ color: 'var(--accent-hazard)' }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Career Telemetry Dashboard */}
          <div className="md:col-span-7 p-6">
            {activeProfile && derived ? (
              <div className="space-y-6">
                <div className="flex items-center gap-3.5">
                  <span
                    className="flex h-12 w-12 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: activeProfile.accentColor }}
                  >
                    <AvatarIcon avatar={activeProfile.avatar} size={22} />
                  </span>
                  <div>
                    <h3 className="font-display text-2xl font-bold">{activeProfile.username}</h3>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      Created {new Date(activeProfile.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {/* 5 Telemetry Categories from PRD 3.2.2 */}
                <div className="space-y-5">
                  <div>
                    <h4 className="text-xs font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                      Match History
                    </h4>
                    <div className="grid grid-cols-3 gap-4 border-b pb-4" style={{ borderColor: 'var(--border-hairline)' }}>
                      <div>
                        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Games Played</div>
                        <div className="font-mono-num text-xl font-semibold mt-0.5">{activeProfile.stats.gamesPlayed}</div>
                      </div>
                      <div>
                        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Games Won</div>
                        <div className="font-mono-num text-xl font-semibold mt-0.5">{activeProfile.stats.gamesWon}</div>
                      </div>
                      <div>
                        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Win Rate</div>
                        <div className="font-mono-num text-xl font-semibold mt-0.5">{derived.winRate}%</div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                      Dice Statistics
                    </h4>
                    <div className="grid grid-cols-3 gap-4 border-b pb-4" style={{ borderColor: 'var(--border-hairline)' }}>
                      <div>
                        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Total Rolls</div>
                        <div className="font-mono-num text-xl font-semibold mt-0.5">{activeProfile.stats.totalRolls}</div>
                      </div>
                      <div>
                        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Average Roll</div>
                        <div className="font-mono-num text-xl font-semibold mt-0.5">{derived.averageRoll}</div>
                      </div>
                      <div>
                        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Sixes Rolled</div>
                        <div className="font-mono-num text-xl font-semibold mt-0.5">{activeProfile.stats.sixesRolled}</div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                      Shortcut Analytics
                    </h4>
                    <div className="grid grid-cols-3 gap-4 border-b pb-4" style={{ borderColor: 'var(--border-hairline)' }}>
                      <div>
                        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Climbers Taken</div>
                        <div className="font-mono-num text-xl font-semibold mt-0.5" style={{ color: 'var(--accent-climber)' }}>
                          {activeProfile.stats.climbersTaken}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Hazards Hit</div>
                        <div className="font-mono-num text-xl font-semibold mt-0.5" style={{ color: 'var(--accent-hazard)' }}>
                          {activeProfile.stats.hazardsHit}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Net Cell Gain</div>
                        <div className="font-mono-num text-xl font-semibold mt-0.5">
                          {activeProfile.stats.netCellGain >= 0
                            ? `+${activeProfile.stats.netCellGain}`
                            : activeProfile.stats.netCellGain}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <h4 className="text-xs font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                        Turn Efficiency
                      </h4>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Fewest Turns</div>
                          <div className="font-mono-num text-lg font-semibold mt-0.5">
                            {activeProfile.stats.fewestTurnsToWin ?? '—'}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Avg Turns</div>
                          <div className="font-mono-num text-lg font-semibold mt-0.5">
                            {derived.avgTurnsPerGame}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                        Opponent Record
                      </h4>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>vs Human Wins</div>
                          <div className="font-mono-num text-lg font-semibold mt-0.5">
                            {activeProfile.stats.vsHumanWins}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>vs AI Wins</div>
                          <div className="font-mono-num text-lg font-semibold mt-0.5">
                            {activeProfile.stats.vsAiWins}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center">
                <p className="font-display text-lg font-semibold">No Profile Selected</p>
                <p className="mt-1 text-sm max-w-sm" style={{ color: 'var(--text-secondary)' }}>
                  Create a local profile on the left to start tracking win rate, average dice roll,
                  climber efficiency, and fastest wins.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
