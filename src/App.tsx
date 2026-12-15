import {
  Bot,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AvatarIcon } from './components/AvatarIcon';
import { DiceControl } from './components/DiceControl';
import { GameBoard } from './components/GameBoard';
import { MatchLobby } from './components/MatchLobby';
import { PlayGuideModal } from './components/PlayGuideModal';
import { ProfilesModal } from './components/ProfilesModal';
import { VercelGuideModal } from './components/VercelGuideModal';
import { VictoryModal } from './components/VictoryModal';
import { BIOME_THEMES, BIOME_THEME_LIST, TOKEN_COLORS } from './data/themes';
import { audioSynth } from './engine/audioSynth';
import { generateProceduralBoard } from './engine/boardGenerator';
import {
  commitMatchTelemetry,
  createUserProfile,
  loadSavedGameState,
  loadUiPreferences,
  loadUserProfiles,
  saveGameState,
  saveUiPreferences,
  saveUserProfiles,
} from './engine/storage';
import type {
  AvatarId,
  BiomeThemeId,
  GameState,
  LobbySeatConfig,
  ParticleBurstEvent,
  Player,
  UserProfile,
} from './types/game';

type ActiveView = 'LOBBY' | 'BOARD';

const DEFAULT_SEATS: LobbySeatConfig[] = [
  {
    seatIndex: 0,
    enabled: true,
    type: 'HUMAN',
    profileId: null,
    guestName: 'Player 1',
    color: TOKEN_COLORS[0].value,
    avatar: 'compass',
  },
  {
    seatIndex: 1,
    enabled: true,
    type: 'AI',
    profileId: null,
    guestName: 'Bot Atlas',
    color: TOKEN_COLORS[1].value,
    avatar: 'shield',
  },
  {
    seatIndex: 2,
    enabled: false,
    type: 'HUMAN',
    profileId: null,
    guestName: 'Player 3',
    color: TOKEN_COLORS[2].value,
    avatar: 'leaf',
  },
  {
    seatIndex: 3,
    enabled: false,
    type: 'AI',
    profileId: null,
    guestName: 'Bot Nova',
    color: TOKEN_COLORS[3].value,
    avatar: 'star',
  },
];

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export default function App() {
  const initialPrefs = useMemo(() => loadUiPreferences(), []);
  const [activeTheme, setActiveTheme] = useState<BiomeThemeId>(initialPrefs.preferredTheme);
  const [isMuted, setIsMuted] = useState<boolean>(initialPrefs.isMuted);
  const [view, setView] = useState<ActiveView>('LOBBY');

  const [profilesMap, setProfilesMap] = useState<Record<string, UserProfile>>(() =>
    loadUserProfiles()
  );
  const profilesList = useMemo(() => Object.values(profilesMap), [profilesMap]);

  const [seatCount, setSeatCount] = useState<2 | 3 | 4>(2);
  const [seats, setSeats] = useState<LobbySeatConfig[]>(DEFAULT_SEATS);

  const [savedGame, setSavedGame] = useState<GameState | null>(() => loadSavedGameState());
  const [gameState, setGameState] = useState<GameState | null>(null);

  const [isRolling, setIsRolling] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isShortcutAnimating, setIsShortcutAnimating] = useState(false);
  const [activeShortcutId, setActiveShortcutId] = useState<string | null>(null);
  const [particleBurst, setParticleBurst] = useState<ParticleBurstEvent | null>(null);

  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isProfilesOpen, setIsProfilesOpen] = useState(false);
  const [isVercelGuideOpen, setIsVercelGuideOpen] = useState(false);

  const matchEpochRef = useRef(0);
  const burstCounterRef = useRef(0);

  // Apply biome CSS theme variables instantaneously (<16ms)
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeTheme);
    saveUiPreferences({ isMuted, preferredTheme: activeTheme });
  }, [activeTheme, isMuted]);

  useEffect(() => {
    audioSynth.setMuted(isMuted);
  }, [isMuted]);

  const handleSelectTheme = useCallback((theme: BiomeThemeId) => {
    setActiveTheme(theme);
    setGameState((prev) => {
      if (!prev) return prev;
      const updated: GameState = {
        ...prev,
        activeTheme: theme,
        updatedAt: new Date().toISOString(),
      };
      saveGameState(updated);
      setSavedGame(updated);
      return updated;
    });
  }, []);

  const handleUpdateSeat = useCallback(
    (index: number, patch: Partial<LobbySeatConfig>) => {
      setSeats((prev) =>
        prev.map((seat, idx) => (idx === index ? { ...seat, ...patch } : seat))
      );
    },
    []
  );

  const buildPlayersFromSeats = useCallback((): Player[] => {
    return seats.slice(0, seatCount).map((seat, idx) => {
      const linkedProfile = seat.profileId ? profilesMap[seat.profileId] : null;
      const fallbackName =
        seat.type === 'AI' ? `Bot ${idx + 1}` : `Player ${idx + 1}`;
      const name = linkedProfile
        ? linkedProfile.username
        : seat.guestName.trim() || fallbackName;

      return {
        id: `seat_${idx + 1}_${Date.now().toString(36)}`,
        profileId: seat.type === 'HUMAN' && linkedProfile ? linkedProfile.id : null,
        name,
        type: seat.type,
        color: linkedProfile ? linkedProfile.accentColor : seat.color,
        avatar: linkedProfile ? linkedProfile.avatar : seat.avatar,
        position: 1,
        stats: {
          rolls: 0,
          rollSum: 0,
          sixesRolled: 0,
          climbersTaken: 0,
          hazardsHit: 0,
          netShortcutGain: 0,
          turnsTaken: 0,
        },
      };
    });
  }, [seats, seatCount, profilesMap]);

  const startFreshMatch = useCallback(
    (customPlayers?: Player[]) => {
      matchEpochRef.current += 1;
      setIsRolling(false);
      setIsAnimating(false);
      setIsShortcutAnimating(false);
      setActiveShortcutId(null);

      const boardLayout = generateProceduralBoard();
      const players = customPlayers ?? buildPlayersFromSeats();

      const fresh: GameState = {
        activeTheme,
        currentTurnIndex: 0,
        isPaused: false,
        turnCount: 0,
        boardLayout,
        players,
        gameStatus: 'IN_PROGRESS',
        winnerId: null,
        lastEventMessage: `${players[0].name} goes first. Roll the dice to begin!`,
        lastDiceValue: null,
        updatedAt: new Date().toISOString(),
      };

      saveGameState(fresh);
      setSavedGame(fresh);
      setGameState(fresh);
      setView('BOARD');
    },
    [activeTheme, buildPlayersFromSeats]
  );

  const handleResumeSavedGame = useCallback(() => {
    if (!savedGame) return;
    matchEpochRef.current += 1;
    setIsRolling(false);
    setIsAnimating(false);
    setIsShortcutAnimating(false);
    setActiveShortcutId(null);
    setActiveTheme(savedGame.activeTheme);
    setGameState(savedGame);
    setView('BOARD');
  }, [savedGame]);

  const handlePlayAgainSameRoster = useCallback(() => {
    if (!gameState) {
      startFreshMatch();
      return;
    }
    const resetRoster: Player[] = gameState.players.map((p) => ({
      ...p,
      position: 1,
      stats: {
        rolls: 0,
        rollSum: 0,
        sixesRolled: 0,
        climbersTaken: 0,
        hazardsHit: 0,
        netShortcutGain: 0,
        turnsTaken: 0,
      },
    }));
    startFreshMatch(resetRoster);
  }, [gameState, startFreshMatch]);

  const triggerBurst = useCallback(
    (cell: number, kind: ParticleBurstEvent['kind']) => {
      burstCounterRef.current += 1;
      setParticleBurst({ id: burstCounterRef.current, cell, kind });
    },
    []
  );

  const executeTurn = useCallback(async () => {
    if (!gameState || gameState.gameStatus !== 'IN_PROGRESS' || gameState.isPaused) {
      return;
    }
    if (isAnimating) return;

    const epoch = matchEpochRef.current;
    const turnIdx = gameState.currentTurnIndex;
    const currentPlayer = gameState.players[turnIdx];
    if (!currentPlayer) return;

    setIsAnimating(true);
    setIsRolling(true);
    audioSynth.playDiceRoll();

    await sleep(260);
    if (matchEpochRef.current !== epoch) return;

    const roll = Math.floor(Math.random() * 6) + 1;
    setIsRolling(false);

    let workingState: GameState = {
      ...gameState,
      lastDiceValue: roll,
      turnCount: gameState.turnCount + 1,
      players: gameState.players.map((p, idx) =>
        idx === turnIdx
          ? {
              ...p,
              stats: {
                ...p.stats,
                rolls: p.stats.rolls + 1,
                rollSum: p.stats.rollSum + roll,
                sixesRolled: p.stats.sixesRolled + (roll === 6 ? 1 : 0),
                turnsTaken: p.stats.turnsTaken + 1,
              },
            }
          : p
      ),
    };

    const startPos = currentPlayer.position;

    // Strict PRD Exact-Roll Rule for Cell 100
    if (startPos + roll > 100) {
      audioSynth.playBlockedRoll();
      const needed = 100 - startPos;
      const nextTurnIndex = (turnIdx + 1) % workingState.players.length;
      const nextPlayer = workingState.players[nextTurnIndex];

      workingState = {
        ...workingState,
        currentTurnIndex: nextTurnIndex,
        lastEventMessage: `${currentPlayer.name} rolled ${roll} (needs exact ${needed}). Stayed on Cell ${startPos}. ${nextPlayer.name}'s turn.`,
        updatedAt: new Date().toISOString(),
      };
      setGameState(workingState);
      saveGameState(workingState);
      setSavedGame(workingState);
      setIsAnimating(false);
      return;
    }

    // Sequential 300ms step hops
    let pos = startPos;
    for (let step = 0; step < roll; step++) {
      pos += 1;
      audioSynth.playHop(step);
      workingState = {
        ...workingState,
        players: workingState.players.map((p, idx) =>
          idx === turnIdx ? { ...p, position: pos } : p
        ),
        lastEventMessage: `${currentPlayer.name} rolled ${roll} → moving to Cell ${pos}...`,
      };
      setGameState(workingState);
      await sleep(310);
      if (matchEpochRef.current !== epoch) return;
    }

    // Check shortcuts (Climber or Hazard)
    const climber = workingState.boardLayout.ladders.find((l) => l.start === pos);
    const hazard = workingState.boardLayout.snakes.find((s) => s.start === pos);
    const biomeMeta = BIOME_THEMES[workingState.activeTheme];

    if (climber) {
      setActiveShortcutId(climber.id);
      setIsShortcutAnimating(true);
      await sleep(200);
      if (matchEpochRef.current !== epoch) return;

      audioSynth.playClimberAscend();
      triggerBurst(climber.end, 'climber');
      const delta = climber.end - climber.start;
      pos = climber.end;

      workingState = {
        ...workingState,
        players: workingState.players.map((p, idx) =>
          idx === turnIdx
            ? {
                ...p,
                position: pos,
                stats: {
                  ...p.stats,
                  climbersTaken: p.stats.climbersTaken + 1,
                  netShortcutGain: p.stats.netShortcutGain + delta,
                },
              }
            : p
        ),
        lastEventMessage: `${currentPlayer.name} climbed ${biomeMeta.climberName} from ${climber.start} to ${climber.end}!`,
      };
      setGameState(workingState);
      await sleep(540);
      if (matchEpochRef.current !== epoch) return;
      setIsShortcutAnimating(false);
      setActiveShortcutId(null);
    } else if (hazard) {
      setActiveShortcutId(hazard.id);
      setIsShortcutAnimating(true);
      await sleep(200);
      if (matchEpochRef.current !== epoch) return;

      audioSynth.playHazardDescend();
      triggerBurst(hazard.end, 'hazard');
      const delta = hazard.end - hazard.start;
      pos = hazard.end;

      workingState = {
        ...workingState,
        players: workingState.players.map((p, idx) =>
          idx === turnIdx
            ? {
                ...p,
                position: pos,
                stats: {
                  ...p.stats,
                  hazardsHit: p.stats.hazardsHit + 1,
                  netShortcutGain: p.stats.netShortcutGain + delta,
                },
              }
            : p
        ),
        lastEventMessage: `${currentPlayer.name} hit a ${biomeMeta.hazardName.slice(0, -1)} at ${hazard.start} → slid to ${hazard.end}!`,
      };
      setGameState(workingState);
      await sleep(540);
      if (matchEpochRef.current !== epoch) return;
      setIsShortcutAnimating(false);
      setActiveShortcutId(null);
    }

    // Check Victory on Cell 100
    if (pos === 100) {
      audioSynth.playVictory();
      triggerBurst(100, 'victory');

      const completedState: GameState = {
        ...workingState,
        gameStatus: 'COMPLETED',
        winnerId: currentPlayer.id,
        lastEventMessage: `${currentPlayer.name} reached Cell 100 and won the match!`,
        updatedAt: new Date().toISOString(),
      };
      setGameState(completedState);
      saveGameState(completedState);
      setSavedGame(completedState);

      setProfilesMap((prevProfiles) =>
        commitMatchTelemetry(prevProfiles, completedState.players, currentPlayer.id)
      );
      setIsAnimating(false);
      return;
    }

    // Advance turn & persist to LocalStorage
    const nextTurnIndex = (turnIdx + 1) % workingState.players.length;
    const nextPlayer = workingState.players[nextTurnIndex];
    const finalized: GameState = {
      ...workingState,
      currentTurnIndex: nextTurnIndex,
      lastEventMessage:
        climber || hazard
          ? `${workingState.lastEventMessage} ${nextPlayer.name}'s turn.`
          : `${currentPlayer.name} rolled ${roll} to Cell ${pos}. ${nextPlayer.name}'s turn.`,
      updatedAt: new Date().toISOString(),
    };
    setGameState(finalized);
    saveGameState(finalized);
    setSavedGame(finalized);
    setIsAnimating(false);
  }, [gameState, isAnimating, triggerBurst]);

  // AI Bot automatic execution 1.0s after turn begins
  useEffect(() => {
    if (
      view !== 'BOARD' ||
      !gameState ||
      gameState.gameStatus !== 'IN_PROGRESS' ||
      gameState.isPaused ||
      isAnimating
    ) {
      return;
    }

    const activePlayer = gameState.players[gameState.currentTurnIndex];
    if (!activePlayer || activePlayer.type !== 'AI') return;

    const timer = window.setTimeout(() => {
      void executeTurn();
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [view, gameState, isAnimating, executeTurn]);

  // Spacebar shortcut for Human turn roll
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      if (isGuideOpen || isProfilesOpen || isVercelGuideOpen) return;
      if (
        view !== 'BOARD' ||
        !gameState ||
        gameState.gameStatus !== 'IN_PROGRESS' ||
        gameState.isPaused ||
        isAnimating
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)) {
        return;
      }
      const activePlayer = gameState.players[gameState.currentTurnIndex];
      if (activePlayer?.type === 'HUMAN') {
        e.preventDefault();
        void executeTurn();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    view,
    gameState,
    isAnimating,
    isGuideOpen,
    isProfilesOpen,
    isVercelGuideOpen,
    executeTurn,
  ]);

  const handleTogglePause = () => {
    if (!gameState || gameState.gameStatus !== 'IN_PROGRESS') return;
    const next: GameState = {
      ...gameState,
      isPaused: !gameState.isPaused,
      updatedAt: new Date().toISOString(),
    };
    setGameState(next);
    saveGameState(next);
    setSavedGame(next);
  };

  const handleCreateProfile = (
    username: string,
    avatar: AvatarId,
    accentColor: string
  ) => {
    const created = createUserProfile(username, avatar, accentColor);
    setProfilesMap((prev) => {
      const next = { ...prev, [created.id]: created };
      saveUserProfiles(next);
      return next;
    });
  };

  const handleDeleteProfile = (id: string) => {
    setProfilesMap((prev) => {
      const next = { ...prev };
      delete next[id];
      saveUserProfiles(next);
      return next;
    });
    setSeats((prev) =>
      prev.map((s) => (s.profileId === id ? { ...s, profileId: null } : s))
    );
  };

  const activePlayer = gameState?.players[gameState.currentTurnIndex] ?? null;
  const winner =
    gameState?.gameStatus === 'COMPLETED' && gameState.winnerId
      ? gameState.players.find((p) => p.id === gameState.winnerId) ?? null
      : null;
  const currentBiomeMeta = BIOME_THEMES[activeTheme];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header
        className="border-b px-4 sm:px-8 py-3.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => setView('LOBBY')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer text-left"
          >
            Snakes &amp; Ladders
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav
            className="flex items-center gap-4 sm:gap-6 text-sm font-medium overflow-x-auto"
            aria-label="Primary navigation"
          >
            <button
              type="button"
              onClick={() => setView('LOBBY')}
              className="whitespace-nowrap shrink-0 cursor-pointer hover:opacity-100 transition-opacity"
              style={{
                color: view === 'LOBBY' ? 'var(--text-primary)' : 'var(--text-secondary)',
                textDecoration: view === 'LOBBY' ? 'underline' : 'none',
                textUnderlineOffset: '6px',
              }}
            >
              Lobby
            </button>
            <button
              type="button"
              onClick={() => {
                if (gameState) {
                  setView('BOARD');
                } else if (savedGame) {
                  handleResumeSavedGame();
                } else {
                  startFreshMatch();
                }
              }}
              className="whitespace-nowrap shrink-0 cursor-pointer hover:opacity-100 transition-opacity"
              style={{
                color: view === 'BOARD' ? 'var(--text-primary)' : 'var(--text-secondary)',
                textDecoration: view === 'BOARD' ? 'underline' : 'none',
                textUnderlineOffset: '6px',
              }}
            >
              Board
            </button>
            <button
              type="button"
              onClick={() => setIsProfilesOpen(true)}
              className="whitespace-nowrap shrink-0 cursor-pointer hover:opacity-100 transition-opacity"
              style={{ color: 'var(--text-secondary)' }}
            >
              Profiles
            </button>
            <button
              type="button"
              onClick={() => setIsGuideOpen(true)}
              className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer hover:opacity-100 transition-opacity"
              style={{ color: 'var(--text-secondary)' }}
              aria-label="Open Interactive Play Guide"
            >
              <HelpCircle size={15} />
              <span>Play Guide</span>
            </button>
          </nav>

          {/* Zone 3: Single Primary Action CTA */}
          <div className="shrink-0 hidden sm:block">
            <button
              type="button"
              onClick={() => startFreshMatch()}
              className="min-h-10 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-text)',
              }}
            >
              {view === 'BOARD' ? 'New Match' : 'Quick Start'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1">
        {view === 'LOBBY' ? (
          <MatchLobby
            seats={seats}
            seatCount={seatCount}
            activeTheme={activeTheme}
            profiles={profilesList}
            savedGame={savedGame}
            onSeatCountChange={setSeatCount}
            onUpdateSeat={handleUpdateSeat}
            onSelectTheme={handleSelectTheme}
            onStartMatch={() => startFreshMatch()}
            onResumeSavedGame={handleResumeSavedGame}
            onOpenProfiles={() => setIsProfilesOpen(true)}
          />
        ) : (
          gameState && (
            <div className="mx-auto w-full max-w-[1240px] px-4 py-5 sm:px-6 sm:py-6">
              {/* Workspace Toolbar (Theme Switcher, Pause/Resume, Sound, New Board) */}
              <div
                className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="flex items-center gap-2 text-xs sm:text-sm">
                  <span className="font-semibold">{currentBiomeMeta.name}</span>
                  <span style={{ color: 'var(--text-secondary)' }} aria-hidden="true">
                    ·
                  </span>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {currentBiomeMeta.hazardName} &amp; {currentBiomeMeta.climberName}
                  </span>
                  <span
                    className="hidden md:inline font-mono-num text-xs"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    · Seed {gameState.boardLayout.seedLabel} ({gameState.boardLayout.generationMs}ms)
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor="workspace-theme-select">
                    Biome Theme
                  </label>
                  <select
                    id="workspace-theme-select"
                    value={activeTheme}
                    onChange={(e) => handleSelectTheme(e.target.value as BiomeThemeId)}
                    className="min-h-9 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-surface-muted)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {BIOME_THEME_LIST.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={handleTogglePause}
                    disabled={gameState.gameStatus !== 'IN_PROGRESS'}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer disabled:opacity-50"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    {gameState.isPaused ? <Play size={14} /> : <Pause size={14} />}
                    <span>{gameState.isPaused ? 'Resume' : 'Pause'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsMuted((m) => !m)}
                    aria-label={isMuted ? 'Unmute synthesized sound' : 'Mute synthesized sound'}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    <span className="hidden sm:inline">{isMuted ? 'Muted' : 'Sound'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePlayAgainSameRoster}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <RotateCcw size={14} />
                    <span>New Board</span>
                  </button>
                </div>
              </div>

              {/* Main 2-Column Arena: Board + HUD Sidebar */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
                <div className="lg:col-span-8">
                  <GameBoard
                    layout={gameState.boardLayout}
                    theme={activeTheme}
                    players={gameState.players}
                    currentTurnIndex={gameState.currentTurnIndex}
                    activeShortcutId={activeShortcutId}
                    isShortcutAnimating={isShortcutAnimating}
                    particleBurst={particleBurst}
                  />
                </div>

                {/* Right HUD Panel */}
                <aside className="lg:col-span-4 space-y-5">
                  {/* Active Turn & Dice Control */}
                  <div
                    className="rounded-xl border p-5 space-y-4"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    {activePlayer && (
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="flex h-9 w-9 items-center justify-center rounded-full text-white shrink-0"
                            style={{ backgroundColor: activePlayer.color }}
                          >
                            <AvatarIcon avatar={activePlayer.avatar} size={17} />
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                              Current Turn · Turn{' '}
                              <span className="font-mono-num">{gameState.turnCount + 1}</span>
                            </div>
                            <div className="font-display text-lg font-bold truncate">
                              {activePlayer.name}
                            </div>
                          </div>
                        </div>
                        <span
                          className="inline-flex items-center gap-1 text-xs font-semibold shrink-0"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {activePlayer.type === 'AI' ? <Bot size={14} /> : <User size={14} />}
                          <span>{activePlayer.type === 'AI' ? 'AI Bot' : 'Human'}</span>
                        </span>
                      </div>
                    )}

                    <DiceControl
                      value={gameState.lastDiceValue}
                      isRolling={isRolling}
                      disabled={
                        isAnimating ||
                        gameState.isPaused ||
                        gameState.gameStatus !== 'IN_PROGRESS' ||
                        activePlayer?.type === 'AI'
                      }
                      isAiTurn={
                        activePlayer?.type === 'AI' &&
                        gameState.gameStatus === 'IN_PROGRESS' &&
                        !gameState.isPaused
                      }
                      isPaused={gameState.isPaused}
                      playerName={activePlayer?.name ?? 'Player'}
                      playerColor={activePlayer?.color ?? '#b45309'}
                      onRoll={() => void executeTurn()}
                    />

                    <div
                      className="rounded-lg border p-3 text-xs leading-relaxed"
                      style={{
                        backgroundColor: 'var(--bg-surface-muted)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      {gameState.lastEventMessage}
                    </div>
                  </div>

                  {/* Standings / Player Positions */}
                  <div
                    className="rounded-xl border p-5 space-y-3"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <h2 className="font-display text-base font-semibold">Match Standings</h2>
                    <div className="space-y-2.5">
                      {gameState.players.map((p, idx) => {
                        const isTurn = idx === gameState.currentTurnIndex;
                        return (
                          <div
                            key={p.id}
                            className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5"
                            style={{
                              backgroundColor: isTurn
                                ? 'var(--bg-surface-muted)'
                                : 'transparent',
                              borderColor: isTurn
                                ? p.color
                                : 'var(--border-hairline)',
                            }}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="flex h-7 w-7 items-center justify-center rounded-full text-white shrink-0"
                                style={{ backgroundColor: p.color }}
                              >
                                <AvatarIcon avatar={p.avatar} size={13} />
                              </span>
                              <div className="min-w-0">
                                <div className="text-sm font-semibold truncate">
                                  {p.name}
                                  {isTurn && gameState.gameStatus === 'IN_PROGRESS' && (
                                    <span
                                      className="ml-2 text-xs font-medium"
                                      style={{ color: 'var(--accent-primary)' }}
                                    >
                                      Active
                                    </span>
                                  )}
                                </div>
                                <div
                                  className="font-mono-num text-[11px]"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  {p.type} · ↑{p.stats.climbersTaken} · ↓{p.stats.hazardsHit}
                                </div>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="font-mono-num text-base font-bold">
                                {p.position}
                              </div>
                              <div
                                className="text-[10px]"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                of 100
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </aside>
              </div>
            </div>
          )
        )}
      </main>

      {/* Quiet Footer */}
      <footer
        className="border-t px-4 sm:px-8 py-4 text-xs"
        style={{
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-secondary)',
        }}
      >
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3">
          <span>
            Snakes &amp; Ladders · Local Pass-and-Play &amp; AI Bots · Saved in Browser Storage
          </span>
          <button
            type="button"
            onClick={() => setIsVercelGuideOpen(true)}
            className="underline underline-offset-4 cursor-pointer hover:opacity-80"
          >
            Deploy to Vercel
          </button>
        </div>
      </footer>

      {/* Modals */}
      <PlayGuideModal
        isOpen={isGuideOpen}
        activeTheme={activeTheme}
        onSelectTheme={handleSelectTheme}
        onClose={() => setIsGuideOpen(false)}
      />

      <ProfilesModal
        isOpen={isProfilesOpen}
        profiles={profilesList}
        onClose={() => setIsProfilesOpen(false)}
        onCreateProfile={handleCreateProfile}
        onDeleteProfile={handleDeleteProfile}
      />

      <VictoryModal
        winner={winner}
        players={gameState?.players ?? []}
        turnCount={gameState?.turnCount ?? 0}
        onPlayAgain={handlePlayAgainSameRoster}
        onBackToLobby={() => setView('LOBBY')}
      />

      <VercelGuideModal
        isOpen={isVercelGuideOpen}
        onClose={() => setIsVercelGuideOpen(false)}
      />
    </div>
  );
}
