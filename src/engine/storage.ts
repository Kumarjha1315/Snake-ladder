import type {
  AvatarId,
  BiomeThemeId,
  GameState,
  Player,
  UserProfile,
  UserProfileStats,
} from '../types/game';

export const GAME_STATE_STORAGE_KEY = 'snakes_ladders_game_state';
export const USER_PROFILES_STORAGE_KEY = 'snakes_ladders_user_profiles';
export const UI_PREFS_STORAGE_KEY = 'snakes_ladders_ui_prefs';

export interface UiPreferences {
  isMuted: boolean;
  preferredTheme: BiomeThemeId;
}

export function loadUiPreferences(): UiPreferences {
  try {
    const raw = localStorage.getItem(UI_PREFS_STORAGE_KEY);
    if (!raw) return { isMuted: false, preferredTheme: 'classic' };
    const parsed = JSON.parse(raw) as Partial<UiPreferences>;
    return {
      isMuted: Boolean(parsed.isMuted),
      preferredTheme: parsed.preferredTheme ?? 'classic',
    };
  } catch {
    return { isMuted: false, preferredTheme: 'classic' };
  }
}

export function saveUiPreferences(prefs: UiPreferences): void {
  try {
    localStorage.setItem(UI_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function loadSavedGameState(): GameState | null {
  try {
    const raw = localStorage.getItem(GAME_STATE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (
      !parsed ||
      !Array.isArray(parsed.players) ||
      parsed.players.length < 2 ||
      !parsed.boardLayout ||
      !Array.isArray(parsed.boardLayout.ladders) ||
      !Array.isArray(parsed.boardLayout.snakes)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveGameState(state: GameState): void {
  try {
    localStorage.setItem(GAME_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSavedGameState(): void {
  try {
    localStorage.removeItem(GAME_STATE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function createEmptyProfileStats(): UserProfileStats {
  return {
    gamesPlayed: 0,
    gamesWon: 0,
    totalRolls: 0,
    totalRollSum: 0,
    sixesRolled: 0,
    climbersTaken: 0,
    hazardsHit: 0,
    netCellGain: 0,
    fewestTurnsToWin: null,
    totalTurnsPlayed: 0,
    vsHumanWins: 0,
    vsAiWins: 0,
  };
}

export function loadUserProfiles(): Record<string, UserProfile> {
  try {
    const raw = localStorage.getItem(USER_PROFILES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, UserProfile>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveUserProfiles(profiles: Record<string, UserProfile>): void {
  try {
    localStorage.setItem(USER_PROFILES_STORAGE_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore
  }
}

export function createUserProfile(
  username: string,
  avatar: AvatarId,
  accentColor: string
): UserProfile {
  const id = `usr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    username: username.trim(),
    avatar,
    accentColor,
    createdAt: new Date().toISOString(),
    stats: createEmptyProfileStats(),
  };
}

/**
 * Updates telemetry for all players linked to a local UserProfile upon match completion.
 * Executes synchronously in < 2ms.
 */
export function commitMatchTelemetry(
  profiles: Record<string, UserProfile>,
  players: Player[],
  winnerId: string
): Record<string, UserProfile> {
  const next = { ...profiles };
  const hasHumanOpponent = players.filter((p) => p.type === 'HUMAN').length > 1;
  const hasAiOpponent = players.some((p) => p.type === 'AI');

  for (const player of players) {
    if (!player.profileId || !next[player.profileId]) continue;
    const existing = next[player.profileId];
    const s = existing.stats;
    const won = player.id === winnerId;

    const fewestTurnsToWin = won
      ? s.fewestTurnsToWin === null
        ? player.stats.turnsTaken
        : Math.min(s.fewestTurnsToWin, player.stats.turnsTaken)
      : s.fewestTurnsToWin;

    next[player.profileId] = {
      ...existing,
      stats: {
        gamesPlayed: s.gamesPlayed + 1,
        gamesWon: s.gamesWon + (won ? 1 : 0),
        totalRolls: s.totalRolls + player.stats.rolls,
        totalRollSum: s.totalRollSum + player.stats.rollSum,
        sixesRolled: s.sixesRolled + player.stats.sixesRolled,
        climbersTaken: s.climbersTaken + player.stats.climbersTaken,
        hazardsHit: s.hazardsHit + player.stats.hazardsHit,
        netCellGain: s.netCellGain + player.stats.netShortcutGain,
        fewestTurnsToWin,
        totalTurnsPlayed: s.totalTurnsPlayed + player.stats.turnsTaken,
        vsHumanWins: s.vsHumanWins + (won && hasHumanOpponent ? 1 : 0),
        vsAiWins: s.vsAiWins + (won && hasAiOpponent ? 1 : 0),
      },
    };
  }

  saveUserProfiles(next);
  return next;
}

export function computeDerivedStats(stats: UserProfileStats) {
  const winRate =
    stats.gamesPlayed > 0 ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0;
  const averageRoll =
    stats.totalRolls > 0 ? (stats.totalRollSum / stats.totalRolls).toFixed(2) : '0.00';
  const avgTurnsPerGame =
    stats.gamesPlayed > 0 ? (stats.totalTurnsPlayed / stats.gamesPlayed).toFixed(1) : '0.0';
  return {
    winRate,
    averageRoll,
    avgTurnsPerGame,
  };
}
