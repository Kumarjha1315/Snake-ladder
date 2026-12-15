import {
  ArrowDownRight,
  ArrowUpRight,
  Dices,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { BIOME_THEME_LIST } from '../data/themes';
import { audioSynth } from '../engine/audioSynth';
import type { BiomeThemeId } from '../types/game';

interface PlayGuideModalProps {
  isOpen: boolean;
  activeTheme: BiomeThemeId;
  onSelectTheme: (theme: BiomeThemeId) => void;
  onClose: () => void;
}

type GuideTab = 'rules' | 'shortcuts' | 'procedural' | 'biomes' | 'sandbox';

// 3x3 zigzag grid: top-left=7, top-mid=8, top-right=9? Wait:
// Row 0 bottom (1, 2, 3 L->R), Row 1 mid (6, 5, 4 R->L), Row 2 top (7, 8, 9 L->R)
const SANDBOX_CELLS = [
  { num: 7, row: 0, col: 0 },
  { num: 8, row: 0, col: 1 },
  { num: 9, row: 0, col: 2 },
  { num: 6, row: 1, col: 0 },
  { num: 5, row: 1, col: 1 },
  { num: 4, row: 1, col: 2 },
  { num: 1, row: 2, col: 0 },
  { num: 2, row: 2, col: 1 },
  { num: 3, row: 2, col: 2 },
];

export function PlayGuideModal({
  isOpen,
  activeTheme,
  onSelectTheme,
  onClose,
}: PlayGuideModalProps) {
  const [tab, setTab] = useState<GuideTab>('rules');
  const [sandboxPos, setSandboxPos] = useState(1);
  const [sandboxRoll, setSandboxRoll] = useState<number | null>(null);
  const [sandboxMsg, setSandboxMsg] = useState('Roll the practice die (1–3) to test hops, the climber (2→7), and the hazard (8→3).');
  const [sandboxBusy, setSandboxBusy] = useState(false);

  if (!isOpen) return null;

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const handleSandboxRoll = async () => {
    if (sandboxBusy) return;
    if (sandboxPos === 9) {
      setSandboxPos(1);
      setSandboxRoll(null);
      setSandboxMsg('Reset to Cell 1. Roll again!');
      return;
    }

    setSandboxBusy(true);
    audioSynth.playDiceRoll();
    const roll = Math.floor(Math.random() * 3) + 1;
    setSandboxRoll(roll);

    if (sandboxPos + roll > 9) {
      audioSynth.playBlockedRoll();
      setSandboxMsg(`Rolled ${roll}, which overshoots Cell 9. Stay at Cell ${sandboxPos} (Exact Roll rule).`);
      setSandboxBusy(false);
      return;
    }

    let current = sandboxPos;
    for (let step = 0; step < roll; step++) {
      current += 1;
      setSandboxPos(current);
      audioSynth.playHop(step);
      await sleep(280);
    }

    if (current === 2) {
      setSandboxMsg('Landed on Climber base (Cell 2)! Climbing up to Cell 7.');
      await sleep(220);
      audioSynth.playClimberAscend();
      setSandboxPos(7);
    } else if (current === 8) {
      setSandboxMsg('Landed on Hazard head (Cell 8)! Sliding down to Cell 3.');
      await sleep(220);
      audioSynth.playHazardDescend();
      setSandboxPos(3);
    } else if (current === 9) {
      audioSynth.playVictory();
      setSandboxMsg('Exact roll landed on Cell 9! Sandbox victory.');
    } else {
      setSandboxMsg(`Hopped ${roll} space${roll > 1 ? 's' : ''} to Cell ${current}.`);
    }
    setSandboxBusy(false);
  };

  const resetSandbox = () => {
    if (sandboxBusy) return;
    setSandboxPos(1);
    setSandboxRoll(null);
    setSandboxMsg('Reset to Cell 1. Roll the practice die (1–3) to try movement.');
  };

  const tabs: { id: GuideTab; label: string }[] = [
    { id: 'rules', label: 'Rules' },
    { id: 'shortcuts', label: 'Climbers & Hazards' },
    { id: 'procedural', label: 'Procedural Layout' },
    { id: 'biomes', label: 'Biome Directory' },
    { id: 'sandbox', label: '3×3 Sandbox' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="play-guide-title"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border shadow-2xl"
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
            <h2 id="play-guide-title" className="font-display text-xl font-bold">
              Interactive Play Guide
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Rules, serpentine biome creatures, procedural layout logic, and 3×3 practice grid
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Play Guide"
            className="flex h-10 w-10 items-center justify-center rounded-lg border cursor-pointer hover:opacity-80"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Section Tabs */}
        <div
          className="flex items-center gap-1 overflow-x-auto border-b px-6 py-2.5"
          style={{
            backgroundColor: 'var(--bg-surface-muted)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          {tabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className="min-h-9 rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Content Body */}
        <div className="overflow-y-auto p-6 space-y-5">
          {tab === 'rules' && (
            <div className="space-y-4">
              <h3 className="font-display text-lg font-semibold">Basic Rules &amp; Objective</h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                All 2 to 4 players begin at Cell 1 in the bottom-left corner and race along the
                10×10 alternating zigzag path toward Cell 100 in the top-left corner.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div
                  className="rounded-xl border p-4 space-y-1.5"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div className="text-sm font-semibold">Turn Sequence</div>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Players take turns rolling a six-sided die (1–6). Human seats roll with the
                    button or Spacebar; AI Bot seats automatically roll after 1.0 second.
                  </p>
                </div>
                <div
                  className="rounded-xl border p-4 space-y-1.5"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div className="text-sm font-semibold">Exact Roll Win Condition</div>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    You must roll the exact number of steps needed to reach Cell 100. Any roll
                    that exceeds 100 leaves your token in place until your next turn.
                  </p>
                </div>
              </div>
            </div>
          )}

          {tab === 'shortcuts' && (
            <div className="space-y-4">
              <h3 className="font-display text-lg font-semibold">Climbers &amp; Hazards</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div
                  className="rounded-xl border p-4 space-y-2"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--accent-climber)' }}>
                    <ArrowUpRight size={17} />
                    <span>7 Ascending Climbers</span>
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Landing on the base of a ladder, kelp frond, desert rope, jungle vine, or
                    rainbow bridge immediately lifts your token to its upper destination cell
                    (always +12 or more cells ahead).
                  </p>
                </div>
                <div
                  className="rounded-xl border p-4 space-y-2"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--accent-hazard)' }}>
                    <ArrowDownRight size={17} />
                    <span>6 Descending Hazards</span>
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Landing on the head of a Classic Snake, Moray Eel, Legless Lizard, Caecilian,
                    or Sky Wyrm slides your token down to its tail cell (12+ cells lower).
                  </p>
                </div>
              </div>
            </div>
          )}

          {tab === 'procedural' && (
            <div className="space-y-4">
              <h3 className="font-display text-lg font-semibold">Procedural Board Generation</h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                No two matches share the same layout. Every new game triggers a fresh procedural
                placement pass in under 5ms that enforces four strict guarantees:
              </p>
              <ul className="space-y-2.5 text-sm">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-semibold pt-0.5">01.</span>
                  <span>
                    <strong>No Overlaps:</strong> All 26 shortcut endpoints are unique cells.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-semibold pt-0.5">02.</span>
                  <span>
                    <strong>No Infinite Loops:</strong> A climber never lands on a hazard head, and a hazard tail never hits a climber base.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-semibold pt-0.5">03.</span>
                  <span>
                    <strong>Protected Safe Zones:</strong> Cell 1 (Start) and Cell 100 (Goal) never host shortcuts.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-semibold pt-0.5">04.</span>
                  <span>
                    <strong>Minimum Displacement:</strong> Every shortcut crosses rows and shifts at least 10 cells.
                  </span>
                </li>
              </ul>
            </div>
          )}

          {tab === 'biomes' && (
            <div className="space-y-4">
              <h3 className="font-display text-lg font-semibold">Animal Biome Directory</h3>
              <div className="space-y-3">
                {BIOME_THEME_LIST.map((b) => {
                  const isCurrent = activeTheme === b.id;
                  return (
                    <div
                      key={b.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-4"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="grid grid-cols-2 h-10 w-10 shrink-0 rounded-lg overflow-hidden border"
                          style={{ borderColor: 'rgba(0,0,0,0.18)' }}
                        >
                          <span style={{ backgroundColor: b.previewTileA }} />
                          <span style={{ backgroundColor: b.previewTileB }} />
                          <span style={{ backgroundColor: b.previewBg }} />
                          <span style={{ backgroundColor: b.previewAccent }} />
                        </div>
                        <div>
                          <div className="text-sm font-semibold">
                            {b.name} — {b.hazardName} &amp; {b.climberName}
                          </div>
                          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                            {b.hazardDesc}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectTheme(b.id)}
                        className="min-h-9 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                        style={{
                          backgroundColor: isCurrent ? 'var(--accent-primary)' : 'transparent',
                          color: isCurrent ? 'var(--accent-primary-text)' : 'var(--text-primary)',
                          borderColor: isCurrent ? 'var(--accent-primary)' : 'var(--border-hairline)',
                        }}
                      >
                        {isCurrent ? 'Active Theme' : 'Switch Theme'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'sandbox' && (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
              <div className="sm:col-span-6">
                <div
                  className="relative grid grid-cols-3 aspect-square max-w-[260px] mx-auto rounded-xl overflow-hidden border"
                  style={{
                    borderColor: 'var(--tile-border)',
                    backgroundColor: 'var(--bg-board-frame)',
                  }}
                >
                  {SANDBOX_CELLS.map((c) => {
                    const hasToken = sandboxPos === c.num;
                    return (
                      <div
                        key={c.num}
                        className="relative flex flex-col justify-between p-2 border-[0.5px]"
                        style={{
                          backgroundColor:
                            (c.row + c.col) % 2 === 0 ? 'var(--tile-even)' : 'var(--tile-odd)',
                          borderColor: 'var(--tile-border)',
                          color: 'var(--tile-text)',
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono-num text-xs font-semibold">{c.num}</span>
                          {c.num === 2 && (
                            <span className="font-mono-num text-[10px]" style={{ color: 'var(--accent-climber)' }}>
                              ↑7
                            </span>
                          )}
                          {c.num === 8 && (
                            <span className="font-mono-num text-[10px]" style={{ color: 'var(--accent-hazard)' }}>
                              ↓3
                            </span>
                          )}
                          {c.num === 9 && (
                            <Trophy size={12} style={{ color: 'var(--accent-primary)' }} />
                          )}
                        </div>
                        {hasToken && (
                          <div className="flex items-center justify-center flex-1">
                            <span
                              className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-white shadow"
                              style={{ backgroundColor: 'var(--accent-primary)' }}
                            >
                              <Sparkles size={13} />
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-6 space-y-4">
                <div>
                  <h3 className="font-display text-lg font-semibold">3×3 Practice Sandbox</h3>
                  <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {sandboxMsg}
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs font-mono-num" style={{ color: 'var(--text-secondary)' }}>
                  <span>Cell: {sandboxPos} / 9</span>
                  <span>·</span>
                  <span>Last Roll: {sandboxRoll ?? '—'}</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleSandboxRoll}
                    disabled={sandboxBusy}
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-60"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-primary-text)',
                    }}
                  >
                    <Dices size={16} />
                    <span>{sandboxPos === 9 ? 'Replay Sandbox' : 'Roll Practice Die (1–3)'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetSandbox}
                    disabled={sandboxBusy}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium cursor-pointer"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <RotateCcw size={15} />
                    <span>Reset</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
