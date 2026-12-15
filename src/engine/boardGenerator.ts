import type { BoardLayout, Shortcut } from '../types/game';

export interface GridCellInfo {
  cellNumber: number;
  visualRow: number; // 0 = top row, 9 = bottom row
  visualCol: number; // 0 = left col, 9 = right col
  isEvenTile: boolean;
}

/**
 * Generates the 100 cells ordered visually from top-left (visualRow 0, visualCol 0)
 * to bottom-right (visualRow 9, visualCol 9).
 * Cell 1 is bottom-left (visualRow 9, visualCol 0).
 * Cell 100 is top-left (visualRow 0, visualCol 0).
 */
export function buildZigzagGrid(): GridCellInfo[] {
  const cells: GridCellInfo[] = [];
  for (let visualRow = 0; visualRow < 10; visualRow++) {
    const bottomRow = 9 - visualRow; // 9 at top, 0 at bottom
    const isLeftToRight = bottomRow % 2 === 0;
    for (let visualCol = 0; visualCol < 10; visualCol++) {
      const offsetInRow = isLeftToRight ? visualCol : 9 - visualCol;
      const cellNumber = bottomRow * 10 + offsetInRow + 1;
      cells.push({
        cellNumber,
        visualRow,
        visualCol,
        isEvenTile: (visualRow + visualCol) % 2 === 0,
      });
    }
  }
  return cells;
}

export function getCellGridCoords(cellNumber: number): { visualRow: number; visualCol: number } {
  const clamped = Math.max(1, Math.min(100, cellNumber));
  const bottomRow = Math.floor((clamped - 1) / 10);
  const visualRow = 9 - bottomRow;
  const offsetInRow = (clamped - 1) % 10;
  const isLeftToRight = bottomRow % 2 === 0;
  const visualCol = isLeftToRight ? offsetInRow : 9 - offsetInRow;
  return { visualRow, visualCol };
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Procedural Board Generator:
 * - Strictly 7 ascending Climbers (end - start >= 10)
 * - Strictly 6 descending Hazards (start - end >= 10)
 * - Safe Zones: Cell 1 and Cell 100 strictly excluded
 * - No Overlaps & No Infinite Loops: Every start/end across all 13 shortcuts is unique
 * - Executes well under 5ms
 */
export function generateProceduralBoard(): BoardLayout {
  const t0 = performance.now();
  const CLIMBER_COUNT = 7;
  const HAZARD_COUNT = 6;

  for (let attempt = 0; attempt < 25; attempt++) {
    const usedCells = new Set<number>([1, 100]);
    const ladders: Shortcut[] = [];
    const snakes: Shortcut[] = [];

    // Spread climbers across board bands for balanced gameplay
    let guard = 0;
    while (ladders.length < CLIMBER_COUNT && guard < 400) {
      guard++;
      const start = randomInt(2, 85);
      if (usedCells.has(start)) continue;

      const minEnd = start + 12;
      const maxEnd = Math.min(98, start + 42);
      if (minEnd > maxEnd) continue;

      const end = randomInt(minEnd, maxEnd);
      if (usedCells.has(end)) continue;

      const startCoords = getCellGridCoords(start);
      const endCoords = getCellGridCoords(end);
      // Ensure visual separation across at least 1 row
      if (startCoords.visualRow === endCoords.visualRow) continue;

      usedCells.add(start);
      usedCells.add(end);
      ladders.push({
        id: `climber_${ladders.length + 1}`,
        start,
        end,
        type: 'CLIMBER',
      });
    }

    guard = 0;
    while (snakes.length < HAZARD_COUNT && guard < 400) {
      guard++;
      const start = randomInt(18, 99);
      if (usedCells.has(start)) continue;

      const minEnd = Math.max(2, start - 45);
      const maxEnd = start - 12;
      if (minEnd > maxEnd) continue;

      const end = randomInt(minEnd, maxEnd);
      if (usedCells.has(end)) continue;

      const startCoords = getCellGridCoords(start);
      const endCoords = getCellGridCoords(end);
      if (startCoords.visualRow === endCoords.visualRow) continue;

      usedCells.add(start);
      usedCells.add(end);
      snakes.push({
        id: `hazard_${snakes.length + 1}`,
        start,
        end,
        type: 'HAZARD',
      });
    }

    if (ladders.length === CLIMBER_COUNT && snakes.length === HAZARD_COUNT) {
      ladders.sort((a, b) => a.start - b.start);
      snakes.sort((a, b) => a.start - b.start);
      const generationMs = Math.max(0.1, Number((performance.now() - t0).toFixed(2)));
      const seedLabel = Math.random().toString(36).slice(2, 8).toUpperCase();
      return { ladders, snakes, seedLabel, generationMs };
    }
  }

  // Deterministic guaranteed-valid fallback if random retries ever fail
  const fallbackLadders: Shortcut[] = [
    { id: 'climber_1', start: 4, end: 25, type: 'CLIMBER' },
    { id: 'climber_2', start: 13, end: 46, type: 'CLIMBER' },
    { id: 'climber_3', start: 33, end: 49, type: 'CLIMBER' },
    { id: 'climber_4', start: 42, end: 63, type: 'CLIMBER' },
    { id: 'climber_5', start: 50, end: 69, type: 'CLIMBER' },
    { id: 'climber_6', start: 62, end: 81, type: 'CLIMBER' },
    { id: 'climber_7', start: 74, end: 92, type: 'CLIMBER' },
  ];
  const fallbackSnakes: Shortcut[] = [
    { id: 'hazard_1', start: 27, end: 5, type: 'HAZARD' },
    { id: 'hazard_2', start: 40, end: 3, type: 'HAZARD' },
    { id: 'hazard_3', start: 54, end: 31, type: 'HAZARD' },
    { id: 'hazard_4', start: 66, end: 45, type: 'HAZARD' },
    { id: 'hazard_5', start: 89, end: 53, type: 'HAZARD' },
    { id: 'hazard_6', start: 97, end: 78, type: 'HAZARD' },
  ];

  return {
    ladders: fallbackLadders,
    snakes: fallbackSnakes,
    seedLabel: 'STD-01',
    generationMs: Math.max(0.1, Number((performance.now() - t0).toFixed(2))),
  };
}
