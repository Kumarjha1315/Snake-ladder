import { ArrowDownRight, ArrowUpRight, Flag, Trophy } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { buildZigzagGrid, getCellGridCoords } from '../engine/boardGenerator';
import type {
  BiomeThemeId,
  BoardLayout,
  ParticleBurstEvent,
  Player,
} from '../types/game';
import { AvatarIcon } from './AvatarIcon';
import { BoardSvgOverlay } from './BoardSvgOverlay';
import { ParticleCanvas } from './ParticleCanvas';

interface GameBoardProps {
  layout: BoardLayout;
  theme: BiomeThemeId;
  players: Player[];
  currentTurnIndex: number;
  activeShortcutId: string | null;
  isShortcutAnimating: boolean;
  particleBurst: ParticleBurstEvent | null;
}

const TOKEN_OFFSETS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-8, -5],
    [8, 5],
  ],
  3: [
    [0, -9],
    [-9, 7],
    [9, 7],
  ],
  4: [
    [-8, -8],
    [8, -8],
    [-8, 8],
    [8, 8],
  ],
};

export function GameBoard({
  layout,
  theme,
  players,
  currentTurnIndex,
  activeShortcutId,
  isShortcutAnimating,
  particleBurst,
}: GameBoardProps) {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const cellRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const [boardSize, setBoardSize] = useState({ width: 0, height: 0 });

  const gridCells = useMemo(() => buildZigzagGrid(), []);

  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setBoardSize({ width: rect.width, height: rect.height });
      }
    };

    let rafId = requestAnimationFrame(updateSize);
    const onResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateSize);
    };

    window.addEventListener('resize', onResize);
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    observer?.observe(el);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      observer?.disconnect();
    };
  }, []);

  const shortcutStartMap = useMemo(() => {
    const map = new Map<number, { type: 'CLIMBER' | 'HAZARD'; target: number }>();
    for (const l of layout.ladders) map.set(l.start, { type: 'CLIMBER', target: l.end });
    for (const s of layout.snakes) map.set(s.start, { type: 'HAZARD', target: s.end });
    return map;
  }, [layout]);

  const playersByCell = useMemo(() => {
    const grouped = new Map<number, Player[]>();
    for (const player of players) {
      const list = grouped.get(player.position) ?? [];
      list.push(player);
      grouped.set(player.position, list);
    }
    return grouped;
  }, [players]);

  const activePlayerId = players[currentTurnIndex]?.id;

  return (
    <div
      className="relative w-full max-w-[660px] mx-auto rounded-2xl p-2 sm:p-3.5 shadow-lg"
      style={{
        backgroundColor: 'var(--bg-board-frame)',
      }}
    >
      <div
        ref={boardRef}
        className="relative grid grid-cols-10 aspect-square w-full overflow-hidden rounded-xl border"
        style={{
          borderColor: 'var(--tile-border)',
        }}
        role="grid"
        aria-label="10 by 10 Snakes and Ladders board"
      >
        {gridCells.map((cell) => {
          const shortcut = shortcutStartMap.get(cell.cellNumber);
          const isStart = cell.cellNumber === 1;
          const isGoal = cell.cellNumber === 100;

          return (
            <div
              key={cell.cellNumber}
              ref={(el) => {
                cellRefs.current[cell.cellNumber] = el;
              }}
              role="gridcell"
              aria-label={`Cell ${cell.cellNumber}${
                shortcut
                  ? shortcut.type === 'CLIMBER'
                    ? `, climber to ${shortcut.target}`
                    : `, hazard to ${shortcut.target}`
                  : ''
              }`}
              className="relative flex flex-col justify-between p-0.5 sm:p-1 select-none border-[0.5px]"
              style={{
                backgroundColor: cell.isEvenTile ? 'var(--tile-even)' : 'var(--tile-odd)',
                borderColor: 'var(--tile-border)',
                color: 'var(--tile-text)',
              }}
            >
              <div className="flex items-start justify-between leading-none">
                <span className="font-mono-num text-[9px] sm:text-[11px] font-semibold opacity-85">
                  {cell.cellNumber}
                </span>
                {isStart && (
                  <Flag
                    size={10}
                    className="opacity-80 shrink-0 hidden sm:block"
                    aria-hidden="true"
                  />
                )}
                {isGoal && (
                  <Trophy
                    size={12}
                    className="shrink-0"
                    style={{ color: 'var(--accent-primary)' }}
                    aria-hidden="true"
                  />
                )}
                {!isStart && !isGoal && shortcut && (
                  <span
                    className="hidden sm:inline-flex items-center font-mono-num text-[9px] font-semibold"
                    style={{
                      color:
                        shortcut.type === 'CLIMBER'
                          ? 'var(--accent-climber)'
                          : 'var(--accent-hazard)',
                    }}
                  >
                    {shortcut.type === 'CLIMBER' ? (
                      <ArrowUpRight size={10} />
                    ) : (
                      <ArrowDownRight size={10} />
                    )}
                  </span>
                )}
              </div>
            </div>
          );
        })}

        <BoardSvgOverlay
          boardRef={boardRef}
          cellRefs={cellRefs}
          layout={layout}
          theme={theme}
          activeShortcutId={activeShortcutId}
        />

        {/* Stable Token Overlay Layer for Smooth 300ms Cubic-Bezier Compositor Hops */}
        {boardSize.width > 0 && (
          <div className="pointer-events-none absolute inset-0 z-20">
            {players.map((player) => {
              const { visualRow, visualCol } = getCellGridCoords(player.position);
              const cellGroup = playersByCell.get(player.position) ?? [player];
              const idxInCell = Math.max(
                0,
                cellGroup.findIndex((p) => p.id === player.id)
              );
              const offsets = TOKEN_OFFSETS[cellGroup.length] ?? TOKEN_OFFSETS[4];
              const [ox, oy] = offsets[idxInCell] ?? [0, 0];

              const cellW = boardSize.width / 10;
              const cellH = boardSize.height / 10;
              const cx = (visualCol + 0.5) * cellW + ox;
              const cy = (visualRow + 0.5) * cellH + oy;
              const isActive = player.id === activePlayerId;

              return (
                <div
                  key={player.id}
                  title={`${player.name} (Cell ${player.position})`}
                  className={`absolute top-0 left-0 -ml-3 -mt-3 sm:-ml-3.5 sm:-mt-3.5 flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full border-2 border-white text-white ${
                    isShortcutAnimating
                      ? 'token-shortcut-transition'
                      : 'token-hop-transition'
                  }`}
                  style={{
                    backgroundColor: player.color,
                    transform: `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) scale(${
                      isActive ? 1.12 : 0.94
                    })`,
                    zIndex: isActive ? 25 : 21,
                    boxShadow: isActive
                      ? '0 0 0 2px var(--bg-surface), 0 6px 14px rgba(0,0,0,0.38)'
                      : '0 2px 6px rgba(0,0,0,0.3)',
                  }}
                >
                  <AvatarIcon avatar={player.avatar} size={13} />
                </div>
              );
            })}
          </div>
        )}

        <ParticleCanvas boardRef={boardRef} cellRefs={cellRefs} burst={particleBurst} />
      </div>
    </div>
  );
}
