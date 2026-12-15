import type { AvatarId, BiomeThemeId } from '../types/game';

export interface BiomeThemeMeta {
  id: BiomeThemeId;
  name: string;
  shortName: string;
  subtitle: string;
  hazardName: string;
  climberName: string;
  hazardDesc: string;
  climberDesc: string;
  previewBg: string;
  previewTileA: string;
  previewTileB: string;
  previewAccent: string;
  climberStroke: string;
  climberDetail: string;
  hazardBody: string;
  hazardPattern: string;
  hazardEye: string;
}

export const BIOME_THEMES: Record<BiomeThemeId, BiomeThemeMeta> = {
  classic: {
    id: 'classic',
    name: 'Classic Board',
    shortName: 'Classic',
    subtitle: 'Warm wood frame and parchment tiles',
    hazardName: 'Classic Snakes',
    climberName: 'Wooden Ladders',
    hazardDesc: 'Banded forest and crimson serpents coiled across parchment tiles.',
    climberDesc: 'Hand-joined oak ladders bridging higher rows.',
    previewBg: '#f5efe6',
    previewTileA: '#fbf7f0',
    previewTileB: '#e8d8c0',
    previewAccent: '#b45309',
    climberStroke: '#78350f',
    climberDetail: '#b45309',
    hazardBody: '#b91c1c',
    hazardPattern: '#fbbf24',
    hazardEye: '#fef2f2',
  },
  deep_sea: {
    id: 'deep_sea',
    name: 'Deep Sea Trench',
    shortName: 'Deep Sea',
    subtitle: 'Bioluminescent cyan & midnight abyss',
    hazardName: 'Moray Eels',
    climberName: 'Bioluminescent Kelp Vines',
    hazardDesc: 'Crested deep-water moray eels with dorsal fins and glowing eyes.',
    climberDesc: 'Luminous emerald kelp fronds ascending from the ocean floor.',
    previewBg: '#061322',
    previewTileA: '#0e243e',
    previewTileB: '#133152',
    previewAccent: '#06b6d4',
    climberStroke: '#059669',
    climberDetail: '#34d399',
    hazardBody: '#e11d48',
    hazardPattern: '#38bdf8',
    hazardEye: '#fef08a',
  },
  outback_desert: {
    id: 'outback_desert',
    name: 'Outback Desert',
    shortName: 'Outback',
    subtitle: 'Sandstone, ochre & terracotta dunes',
    hazardName: 'Legless Lizards',
    climberName: 'Desert Vine Ropes',
    hazardDesc: 'Speckled Pygopodidae desert legless lizards weaving over warm dunes.',
    climberDesc: 'Braided desert hemp and cactus-fiber climbing ropes.',
    previewBg: '#f7ebd7',
    previewTileA: '#fcf4e6',
    previewTileB: '#e8c79b',
    previewAccent: '#c2410c',
    climberStroke: '#4d7c0f',
    climberDetail: '#a3e635',
    hazardBody: '#9a3412',
    hazardPattern: '#fdba74',
    hazardEye: '#fefce8',
  },
  jungle_canopy: {
    id: 'jungle_canopy',
    name: 'Jungle Canopy',
    shortName: 'Jungle',
    subtitle: 'Mossy emerald foliage & mahogany bark',
    hazardName: 'Caecilians',
    climberName: 'Hanging Jungle Vines',
    hazardDesc: 'Ringed amphibious caecilians burrowing through mossy rainforest strata.',
    climberDesc: 'Thick liana vines draped with canopy leaves.',
    previewBg: '#0e2116',
    previewTileA: '#1b3b28',
    previewTileB: '#244b33',
    previewAccent: '#16a34a',
    climberStroke: '#65a30d',
    climberDetail: '#bef264',
    hazardBody: '#ea580c',
    hazardPattern: '#fde047',
    hazardEye: '#fff7ed',
  },
  mythical_sky: {
    id: 'mythical_sky',
    name: 'Mythical Sky',
    shortName: 'Sky',
    subtitle: 'Twilight violet, starlight & golden clouds',
    hazardName: 'Sky Wyrms',
    climberName: 'Rainbow Bridges',
    hazardDesc: 'Wingless astral sky wyrms trailing stardust across violet clouds.',
    climberDesc: 'Prismatic luminous bridges linking celestial tiers.',
    previewBg: '#19102d',
    previewTileA: '#281c47',
    previewTileB: '#34245a',
    previewAccent: '#f59e0b',
    climberStroke: '#38bdf8',
    climberDetail: '#f472b6',
    hazardBody: '#db2777',
    hazardPattern: '#fde047',
    hazardEye: '#ffffff',
  },
};

export const BIOME_THEME_LIST: BiomeThemeMeta[] = [
  BIOME_THEMES.classic,
  BIOME_THEMES.deep_sea,
  BIOME_THEMES.outback_desert,
  BIOME_THEMES.jungle_canopy,
  BIOME_THEMES.mythical_sky,
];

export const TOKEN_COLORS = [
  { name: 'Crimson', value: '#dc2626' },
  { name: 'Cobalt', value: '#2563eb' },
  { name: 'Emerald', value: '#059669' },
  { name: 'Amber', value: '#d97706' },
  { name: 'Violet', value: '#7c3aed' },
  { name: 'Teal', value: '#0d9488' },
];

export const AVATAR_OPTIONS: { id: AvatarId; label: string }[] = [
  { id: 'compass', label: 'Compass' },
  { id: 'crown', label: 'Crown' },
  { id: 'anchor', label: 'Anchor' },
  { id: 'sun', label: 'Sun' },
  { id: 'leaf', label: 'Leaf' },
  { id: 'star', label: 'Star' },
  { id: 'flame', label: 'Flame' },
  { id: 'shield', label: 'Shield' },
];
