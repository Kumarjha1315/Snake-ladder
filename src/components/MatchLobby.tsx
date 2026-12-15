import { Bot, Play, RotateCcw, User, UserPlus } from 'lucide-react';
import {
  AVATAR_OPTIONS,
  BIOME_THEME_LIST,
  TOKEN_COLORS,
} from '../data/themes';
import type {
  AvatarId,
  BiomeThemeId,
  GameState,
  LobbySeatConfig,
  PlayerType,
  UserProfile,
} from '../types/game';
import { AvatarIcon } from './AvatarIcon';

interface MatchLobbyProps {
  seats: LobbySeatConfig[];
  seatCount: 2 | 3 | 4;
  activeTheme: BiomeThemeId;
  profiles: UserProfile[];
  savedGame: GameState | null;
  onSeatCountChange: (count: 2 | 3 | 4) => void;
  onUpdateSeat: (index: number, patch: Partial<LobbySeatConfig>) => void;
  onSelectTheme: (theme: BiomeThemeId) => void;
  onStartMatch: () => void;
  onResumeSavedGame: () => void;
  onOpenProfiles: () => void;
}

export function MatchLobby({
  seats,
  seatCount,
  activeTheme,
  profiles,
  savedGame,
  onSeatCountChange,
  onUpdateSeat,
  onSelectTheme,
  onStartMatch,
  onResumeSavedGame,
  onOpenProfiles,
}: MatchLobbyProps) {
  const activeSeats = seats.slice(0, seatCount);

  return (
    <div className="mx-auto w-full max-w-[1160px] px-4 py-6 sm:px-6 sm:py-8">
      {/* Resume Saved Session Banner if available */}
      {savedGame && savedGame.gameStatus === 'IN_PROGRESS' && (
        <section
          className="mb-8 flex flex-col gap-4 rounded-xl border p-5 sm:flex-row sm:items-center sm:justify-between"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div>
            <h2 className="font-display text-lg font-semibold">
              Unfinished Match in Progress
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
              Turn <span className="font-mono-num">{savedGame.turnCount}</span>
              {' · '}
              {savedGame.players.map((p) => `${p.name} (${p.position})`).join(' · ')}
            </p>
          </div>
          <button
            type="button"
            onClick={onResumeSavedGame}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-text)',
            }}
          >
            <RotateCcw size={16} />
            <span>Resume Match</span>
          </button>
        </section>
      )}

      {/* Hero Intro + Primary Setup Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left Column: Match Configuration & Seats */}
        <section className="lg:col-span-7 space-y-6">
          <div className="space-y-2">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance">
              Set Up Your Procedural Board
            </h1>
            <p className="text-sm sm:text-base max-w-2xl" style={{ color: 'var(--text-secondary)' }}>
              Every match generates 7 climbers and 6 biome hazards with zero overlapping paths.
              Play pass-and-play with up to 4 people or fill open seats with AI opponents.
            </p>
          </div>

          {/* Seat Count & Profile Trigger */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold">Players</span>
              <div
                className="inline-flex rounded-lg p-1 border"
                style={{
                  backgroundColor: 'var(--bg-surface-muted)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                {([2, 3, 4] as const).map((count) => {
                  const selected = seatCount === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => onSeatCountChange(count)}
                      className="min-h-9 rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                      style={{
                        backgroundColor: selected ? 'var(--bg-surface)' : 'transparent',
                        color: selected ? 'var(--text-primary)' : 'var(--text-secondary)',
                      }}
                    >
                      {count} Seats
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenProfiles}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-opacity hover:opacity-85"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <UserPlus size={15} />
              <span>Manage Local Profiles ({profiles.length})</span>
            </button>
          </div>

          {/* Player Seat Configurators */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {activeSeats.map((seat, idx) => {
              const isAi = seat.type === 'AI';
              return (
                <div
                  key={seat.seatIndex}
                  className="rounded-xl border p-4 space-y-3.5"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-full text-white shrink-0"
                        style={{ backgroundColor: seat.color }}
                      >
                        <AvatarIcon avatar={seat.avatar} size={15} />
                      </span>
                      <span className="text-sm font-semibold">Seat {idx + 1}</span>
                    </div>

                    {/* Human vs AI toggle */}
                    <div
                      className="inline-flex rounded-lg p-0.5 border"
                      style={{
                        backgroundColor: 'var(--bg-surface-muted)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      {(['HUMAN', 'AI'] as PlayerType[]).map((type) => {
                        const active = seat.type === type;
                        return (
                          <button
                            key={type}
                            type="button"
                            onClick={() =>
                              onUpdateSeat(idx, {
                                type,
                                profileId: type === 'AI' ? null : seat.profileId,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer"
                            style={{
                              backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                              color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                            }}
                          >
                            {type === 'HUMAN' ? <User size={12} /> : <Bot size={12} />}
                            <span>{type === 'HUMAN' ? 'Human' : 'AI Bot'}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Profile selector or Name input */}
                  {!isAi ? (
                    <div className="space-y-2">
                      <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                        Profile or Guest Name
                      </label>
                      {profiles.length > 0 && (
                        <select
                          value={seat.profileId ?? ''}
                          onChange={(e) => {
                            const val = e.target.value || null;
                            const chosen = profiles.find((p) => p.id === val);
                            onUpdateSeat(idx, {
                              profileId: val,
                              guestName: chosen ? chosen.username : seat.guestName,
                              color: chosen ? chosen.accentColor : seat.color,
                              avatar: chosen ? chosen.avatar : seat.avatar,
                            });
                          }}
                          className="w-full min-h-10 rounded-lg border px-3 py-2 text-sm"
                          style={{
                            backgroundColor: 'var(--bg-surface-muted)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          <option value="">Guest Player</option>
                          {profiles.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.username} ({p.stats.gamesWon}W / {p.stats.gamesPlayed}G)
                            </option>
                          ))}
                        </select>
                      )}
                      {!seat.profileId && (
                        <input
                          type="text"
                          maxLength={16}
                          value={seat.guestName}
                          onChange={(e) => onUpdateSeat(idx, { guestName: e.target.value })}
                          placeholder={`Player ${idx + 1}`}
                          className="w-full min-h-10 rounded-lg border px-3 py-2 text-sm"
                          style={{
                            backgroundColor: 'var(--bg-surface-muted)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-primary)',
                          }}
                        />
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                        Bot Name
                      </label>
                      <input
                        type="text"
                        maxLength={16}
                        value={seat.guestName}
                        onChange={(e) => onUpdateSeat(idx, { guestName: e.target.value })}
                        placeholder={`Bot ${idx + 1}`}
                        className="w-full min-h-10 rounded-lg border px-3 py-2 text-sm"
                        style={{
                          backgroundColor: 'var(--bg-surface-muted)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>
                  )}

                  {/* Color & Avatar compact row */}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5" role="group" aria-label="Token color">
                      {TOKEN_COLORS.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() => onUpdateSeat(idx, { color: c.value })}
                          aria-label={`Select ${c.name} token`}
                          className="h-6 w-6 rounded-full cursor-pointer transition-transform hover:scale-110"
                          style={{
                            backgroundColor: c.value,
                            boxShadow:
                              seat.color === c.value
                                ? '0 0 0 2px var(--bg-surface), 0 0 0 4px var(--text-primary)'
                                : undefined,
                          }}
                        />
                      ))}
                    </div>

                    <select
                      aria-label="Token icon"
                      value={seat.avatar}
                      onChange={(e) =>
                        onUpdateSeat(idx, { avatar: e.target.value as AvatarId })
                      }
                      className="min-h-8 rounded-md border px-2 py-1 text-xs"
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
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Column: Biome Selector & Start CTA */}
        <aside className="lg:col-span-5 space-y-5">
          <div
            className="rounded-xl border p-5 space-y-4"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div>
              <h2 className="font-display text-xl font-semibold">Biome &amp; Creatures</h2>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                Themes swap board materials, climbers, and serpentine hazards live.
              </p>
            </div>

            <div className="space-y-2.5">
              {BIOME_THEME_LIST.map((biome) => {
                const selected = activeTheme === biome.id;
                return (
                  <button
                    key={biome.id}
                    type="button"
                    onClick={() => onSelectTheme(biome.id)}
                    className="flex w-full items-center gap-3.5 rounded-xl border p-3 text-left cursor-pointer transition-colors"
                    style={{
                      backgroundColor: selected
                        ? 'var(--bg-surface-muted)'
                        : 'transparent',
                      borderColor: selected
                        ? 'var(--accent-primary)'
                        : 'var(--border-hairline)',
                    }}
                  >
                    {/* Mini 2x2 tile swatch */}
                    <div
                      className="grid grid-cols-2 h-11 w-11 shrink-0 overflow-hidden rounded-lg border"
                      style={{ borderColor: 'rgba(0,0,0,0.15)' }}
                    >
                      <span style={{ backgroundColor: biome.previewTileA }} />
                      <span style={{ backgroundColor: biome.previewTileB }} />
                      <span style={{ backgroundColor: biome.previewTileB }} />
                      <span style={{ backgroundColor: biome.previewAccent }} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold truncate">{biome.name}</span>
                        {selected && (
                          <span
                            className="text-xs font-semibold shrink-0"
                            style={{ color: 'var(--accent-primary)' }}
                          >
                            Active
                          </span>
                        )}
                      </div>
                      <p
                        className="mt-0.5 text-xs truncate"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {biome.hazardName} · {biome.climberName}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 space-y-3">
              <button
                type="button"
                onClick={onStartMatch}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-6 py-3 text-base font-semibold cursor-pointer transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-text)',
                }}
              >
                <Play size={18} />
                <span>Start Procedural Match</span>
              </button>
              <p className="text-xs text-center" style={{ color: 'var(--text-secondary)' }}>
                Exact roll required for Cell 100 · Auto-saves every turn
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
