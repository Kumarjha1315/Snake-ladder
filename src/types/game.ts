export type BiomeThemeId =
  | 'classic'
  | 'deep_sea'
  | 'outback_desert'
  | 'jungle_canopy'
  | 'mythical_sky';

export type PlayerType = 'HUMAN' | 'AI';

export type GameStatus = 'LOBBY' | 'IN_PROGRESS' | 'COMPLETED';

export type AvatarId =
  | 'compass'
  | 'crown'
  | 'anchor'
  | 'sun'
  | 'leaf'
  | 'star'
  | 'flame'
  | 'shield';

export interface Shortcut {
  id: string;
  start: number;
  end: number;
  type: 'CLIMBER' | 'HAZARD';
}

export interface BoardLayout {
  ladders: Shortcut[];
  snakes: Shortcut[];
  seedLabel: string;
  generationMs: number;
}

export interface MatchPlayerStats {
  rolls: number;
  rollSum: number;
  sixesRolled: number;
  climbersTaken: number;
  hazardsHit: number;
  netShortcutGain: number;
  turnsTaken: number;
}

export interface Player {
  id: string;
  profileId: string | null;
  name: string;
  type: PlayerType;
  color: string;
  avatar: AvatarId;
  position: number;
  stats: MatchPlayerStats;
}

export interface GameState {
  activeTheme: BiomeThemeId;
  currentTurnIndex: number;
  isPaused: boolean;
  turnCount: number;
  boardLayout: BoardLayout;
  players: Player[];
  gameStatus: GameStatus;
  winnerId: string | null;
  lastEventMessage: string;
  lastDiceValue: number | null;
  updatedAt: string;
}

export interface UserProfileStats {
  gamesPlayed: number;
  gamesWon: number;
  totalRolls: number;
  totalRollSum: number;
  sixesRolled: number;
  climbersTaken: number;
  hazardsHit: number;
  netCellGain: number;
  fewestTurnsToWin: number | null;
  totalTurnsPlayed: number;
  vsHumanWins: number;
  vsAiWins: number;
}

export interface UserProfile {
  id: string;
  username: string;
  avatar: AvatarId;
  accentColor: string;
  createdAt: string;
  stats: UserProfileStats;
}

export interface LobbySeatConfig {
  seatIndex: number;
  enabled: boolean;
  type: PlayerType;
  profileId: string | null;
  guestName: string;
  color: string;
  avatar: AvatarId;
}

export interface ParticleBurstEvent {
  id: number;
  cell: number;
  kind: 'climber' | 'hazard' | 'victory';
}
