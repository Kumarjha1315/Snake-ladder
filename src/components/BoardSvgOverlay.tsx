import { useCallback, useEffect, useState } from 'react';
import { BIOME_THEMES } from '../data/themes';
import type { BiomeThemeId, BoardLayout, Shortcut } from '../types/game';

interface Point {
  x: number;
  y: number;
}

interface MeasuredShortcut {
  shortcut: Shortcut;
  from: Point;
  to: Point;
}

interface BoardSvgOverlayProps {
  boardRef: React.RefObject<HTMLDivElement | null>;
  cellRefs: React.MutableRefObject<Record<number, HTMLDivElement | null>>;
  layout: BoardLayout;
  theme: BiomeThemeId;
  activeShortcutId: string | null;
}

function buildSerpentineCurve(from: Point, to: Point, index: number) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const dir = index % 2 === 0 ? 1 : -1;
  const waveAmp = Math.min(34, Math.max(16, len * 0.16)) * dir;

  const p1 = {
    x: from.x + dx * 0.25 + nx * waveAmp,
    y: from.y + dy * 0.25 + ny * waveAmp,
  };
  const mid = {
    x: from.x + dx * 0.5,
    y: from.y + dy * 0.5,
  };
  const p2 = {
    x: from.x + dx * 0.75 - nx * waveAmp,
    y: from.y + dy * 0.75 - ny * waveAmp,
  };

  const d = `M ${from.x.toFixed(1)} ${from.y.toFixed(1)} Q ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} ${mid.x.toFixed(1)} ${mid.y.toFixed(1)} T ${to.x.toFixed(1)} ${to.y.toFixed(1)}`;
  const angle = (Math.atan2(p1.y - from.y, p1.x - from.x) * 180) / Math.PI;
  return { d, p1, mid, p2, angle, nx, ny, len };
}

function renderClimberGraphic(
  item: MeasuredShortcut,
  theme: BiomeThemeId,
  isHighlighted: boolean
) {
  const { from, to, shortcut } = item;
  const meta = BIOME_THEMES[theme];
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * 6.5;
  const ny = (dx / len) * 6.5;
  const steps = Math.max(4, Math.floor(len / 22));

  if (theme === 'classic') {
    const rungs = Array.from({ length: steps - 1 }, (_, i) => {
      const t = (i + 1) / steps;
      const cx = from.x + dx * t;
      const cy = from.y + dy * t;
      return (
        <line
          key={i}
          x1={cx - nx}
          y1={cy - ny}
          x2={cx + nx}
          y2={cy + ny}
          stroke={meta.climberDetail}
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      );
    });

    return (
      <g
        key={shortcut.id}
        opacity={isHighlighted ? 1 : 0.88}
        className="transition-opacity duration-200"
      >
        <line
          x1={from.x - nx}
          y1={from.y - ny}
          x2={to.x - nx}
          y2={to.y - ny}
          stroke={meta.climberStroke}
          strokeWidth={3.2}
          strokeLinecap="round"
        />
        <line
          x1={from.x + nx}
          y1={from.y + ny}
          x2={to.x + nx}
          y2={to.y + ny}
          stroke={meta.climberStroke}
          strokeWidth={3.2}
          strokeLinecap="round"
        />
        {rungs}
      </g>
    );
  }

  if (theme === 'mythical_sky') {
    // Rainbow Bridge with prismatic parallel arcs
    const midX = (from.x + to.x) / 2 + nx * 2.2;
    const midY = (from.y + to.y) / 2 + ny * 2.2;
    const bands = [
      { offset: -4, color: '#f43f5e' },
      { offset: 0, color: '#f59e0b' },
      { offset: 4, color: '#38bdf8' },
    ];
    return (
      <g key={shortcut.id} opacity={isHighlighted ? 1 : 0.88}>
        {bands.map((b, i) => (
          <path
            key={i}
            d={`M ${(from.x + (nx / 6.5) * b.offset).toFixed(1)} ${(from.y + (ny / 6.5) * b.offset).toFixed(1)} Q ${(midX + (nx / 6.5) * b.offset).toFixed(1)} ${(midY + (ny / 6.5) * b.offset).toFixed(1)} ${(to.x + (nx / 6.5) * b.offset).toFixed(1)} ${(to.y + (ny / 6.5) * b.offset).toFixed(1)}`}
            fill="none"
            stroke={b.color}
            strokeWidth={2.6}
            strokeLinecap="round"
          />
        ))}
        <circle cx={from.x} cy={from.y} r={4.5} fill="#fde047" />
        <circle cx={to.x} cy={to.y} r={5} fill="#38bdf8" />
      </g>
    );
  }

  // Kelp Vines (deep_sea), Desert Vine Ropes (outback_desert), Hanging Jungle Vines (jungle_canopy)
  const curveShift = nx * 1.4;
  const curveShiftY = ny * 1.4;
  const pathD = `M ${from.x.toFixed(1)} ${from.y.toFixed(1)} Q ${(from.x + dx * 0.5 + curveShift).toFixed(1)} ${(from.y + dy * 0.5 + curveShiftY).toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}`;
  const nodes = Array.from({ length: steps }, (_, i) => {
    const t = (i + 0.5) / steps;
    const inv = 1 - t;
    const ctrlX = from.x + dx * 0.5 + curveShift;
    const ctrlY = from.y + dy * 0.5 + curveShiftY;
    const px = inv * inv * from.x + 2 * inv * t * ctrlX + t * t * to.x;
    const py = inv * inv * from.y + 2 * inv * t * ctrlY + t * t * to.y;
    const side = i % 2 === 0 ? 1 : -1;

    if (theme === 'outback_desert') {
      return (
        <circle
          key={i}
          cx={px}
          cy={py}
          r={3.2}
          fill={meta.climberDetail}
          stroke={meta.climberStroke}
          strokeWidth={1.2}
        />
      );
    }

    // Leaf / kelp frond bud
    return (
      <ellipse
        key={i}
        cx={px + (nx / 6.5) * 6 * side}
        cy={py + (ny / 6.5) * 6 * side}
        rx={5.2}
        ry={2.7}
        transform={`rotate(${(Math.atan2(dy, dx) * 180) / Math.PI + side * 42} ${px + (nx / 6.5) * 6 * side} ${py + (ny / 6.5) * 6 * side})`}
        fill={meta.climberDetail}
      />
    );
  });

  return (
    <g key={shortcut.id} opacity={isHighlighted ? 1 : 0.9}>
      <path
        d={pathD}
        fill="none"
        stroke={meta.climberStroke}
        strokeWidth={4.5}
        strokeLinecap="round"
        strokeDasharray={theme === 'outback_desert' ? '8 4' : undefined}
      />
      {nodes}
      <circle cx={from.x} cy={from.y} r={4} fill={meta.climberDetail} />
      <circle cx={to.x} cy={to.y} r={4.5} fill={meta.climberDetail} />
    </g>
  );
}

function renderHazardCreature(
  item: MeasuredShortcut,
  index: number,
  theme: BiomeThemeId,
  isHighlighted: boolean
) {
  const { from, to, shortcut } = item;
  const meta = BIOME_THEMES[theme];
  const { d, angle } = buildSerpentineCurve(from, to, index);

  return (
    <g key={shortcut.id} opacity={isHighlighted ? 1 : 0.92}>
      {/* Outer shadow stroke */}
      <path
        d={d}
        fill="none"
        stroke="rgba(0,0,0,0.28)"
        strokeWidth={11}
        strokeLinecap="round"
      />

      {/* Deep Sea Moray Eel dorsal fin */}
      {theme === 'deep_sea' && (
        <path
          d={d}
          fill="none"
          stroke={meta.hazardPattern}
          strokeWidth={12}
          strokeLinecap="round"
          strokeDasharray="3 7"
          opacity={0.75}
        />
      )}

      {/* Primary serpentine body */}
      <path
        d={d}
        fill="none"
        stroke={meta.hazardBody}
        strokeWidth={7.5}
        strokeLinecap="round"
      />

      {/* Biome-specific dorsal markings */}
      {theme === 'classic' && (
        <path
          d={d}
          fill="none"
          stroke={meta.hazardPattern}
          strokeWidth={3.5}
          strokeDasharray="5 7"
          strokeLinecap="round"
        />
      )}

      {theme === 'outback_desert' && (
        <path
          d={d}
          fill="none"
          stroke={meta.hazardPattern}
          strokeWidth={3.2}
          strokeDasharray="2 6"
          strokeLinecap="round"
        />
      )}

      {theme === 'jungle_canopy' && (
        /* Caecilian annuli rings */
        <path
          d={d}
          fill="none"
          stroke={meta.hazardPattern}
          strokeWidth={7}
          strokeDasharray="2 8"
          strokeLinecap="butt"
        />
      )}

      {theme === 'mythical_sky' && (
        /* Sky Wyrm luminous spine */
        <path
          d={d}
          fill="none"
          stroke={meta.hazardPattern}
          strokeWidth={2.5}
          strokeDasharray="4 5"
          strokeLinecap="round"
        />
      )}

      {/* Creature Head at `from` (hazard start) */}
      <g transform={`translate(${from.x.toFixed(1)}, ${from.y.toFixed(1)}) rotate(${angle.toFixed(1)})`}>
        {theme === 'classic' && (
          <path d="M 6 0 L -7 -4 L -7 4 Z" fill={meta.hazardBody} />
        )}
        <ellipse
          cx={0}
          cy={0}
          rx={theme === 'jungle_canopy' ? 7 : 8}
          ry={theme === 'outback_desert' ? 5.2 : 6}
          fill={meta.hazardBody}
          stroke="rgba(0,0,0,0.35)"
          strokeWidth={1}
        />
        {/* Wyrm / Moray crest */}
        {(theme === 'mythical_sky' || theme === 'deep_sea') && (
          <>
            <path d="M -2 -5 L -8 -10 L 1 -4 Z" fill={meta.hazardPattern} />
            <path d="M -2 5 L -8 10 L 1 4 Z" fill={meta.hazardPattern} />
          </>
        )}
        {/* Eyes */}
        <circle cx={2.2} cy={-2.5} r={1.6} fill={meta.hazardEye} />
        <circle cx={2.2} cy={2.5} r={1.6} fill={meta.hazardEye} />
        <circle cx={2.6} cy={-2.5} r={0.75} fill="#0f172a" />
        <circle cx={2.6} cy={2.5} r={0.75} fill="#0f172a" />
      </g>

      {/* Tail tip */}
      <circle cx={to.x} cy={to.y} r={3} fill={meta.hazardBody} />
    </g>
  );
}

export function BoardSvgOverlay({
  boardRef,
  cellRefs,
  layout,
  theme,
  activeShortcutId,
}: BoardSvgOverlayProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [measuredLadders, setMeasuredLadders] = useState<MeasuredShortcut[]>([]);
  const [measuredSnakes, setMeasuredSnakes] = useState<MeasuredShortcut[]>([]);

  const measurePositions = useCallback(() => {
    const boardEl = boardRef.current;
    if (!boardEl) return;

    const boardRect = boardEl.getBoundingClientRect();
    if (boardRect.width === 0 || boardRect.height === 0) return;

    const getCenter = (cell: number): Point | null => {
      const el = cellRefs.current[cell];
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: r.left - boardRect.left + r.width / 2,
        y: r.top - boardRect.top + r.height / 2,
      };
    };

    const nextLadders: MeasuredShortcut[] = [];
    for (const shortcut of layout.ladders) {
      const from = getCenter(shortcut.start);
      const to = getCenter(shortcut.end);
      if (from && to) nextLadders.push({ shortcut, from, to });
    }

    const nextSnakes: MeasuredShortcut[] = [];
    for (const shortcut of layout.snakes) {
      const from = getCenter(shortcut.start);
      const to = getCenter(shortcut.end);
      if (from && to) nextSnakes.push({ shortcut, from, to });
    }

    setSize({ width: boardRect.width, height: boardRect.height });
    setMeasuredLadders(nextLadders);
    setMeasuredSnakes(nextSnakes);
  }, [boardRef, cellRefs, layout]);

  useEffect(() => {
    let rafId = requestAnimationFrame(measurePositions);

    const handleResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(measurePositions);
    };

    window.addEventListener('resize', handleResize);
    const observer =
      typeof ResizeObserver !== 'undefined' && boardRef.current
        ? new ResizeObserver(handleResize)
        : null;
    if (observer && boardRef.current) {
      observer.observe(boardRef.current);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
    };
  }, [boardRef, measurePositions]);

  if (size.width === 0 || size.height === 0) return null;

  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full z-10"
      viewBox={`0 0 ${size.width} ${size.height}`}
      aria-hidden="true"
    >
      {measuredLadders.map((item) =>
        renderClimberGraphic(item, theme, activeShortcutId === item.shortcut.id)
      )}
      {measuredSnakes.map((item, idx) =>
        renderHazardCreature(item, idx, theme, activeShortcutId === item.shortcut.id)
      )}
    </svg>
  );
}
