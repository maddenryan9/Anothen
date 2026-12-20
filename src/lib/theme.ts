// Anothen design tokens, matched to the prototype's neon look.
// Color rules: neon yellow-green (C.cyan, kept as the token name) = actions, gold = milestones, magenta = community only.
export const C = {
  bg: '#010206',
  bg2: '#050b14',
  ink: '#eaf7f9',
  mute: '#8eaeb7',
  faint: '#4d6670',
  glass: 'rgba(190,255,150,0.055)',
  glass2: 'rgba(190,255,150,0.10)',
  line: 'rgba(190,255,150,0.16)',
  cyan: '#c6ff3a',
  mint: '#d9ffa8',
  magenta: '#ff2bd6',
  gold: '#ffd27a',
  violet: '#8f3bff',
  danger: '#ff6b81',
} as const;

export type StageId = 'rooted' | 'growing' | 'established' | 'sent' | 'multiplying';

// Each stage world has its own light: Garden soft green, Vineyard amber,
// Ridge cold blue, Summit snow white, Beacon warm firelight.
export const STAGE_LOOK: Record<StageId, { color: string; rgb: string; glow: string; world: string }> = {
  rooted: { color: '#7dffa8', rgb: '125,255,168', glow: 'rgba(125,255,168,0.17)', world: 'Garden' },
  growing: { color: '#ffb347', rgb: '255,179,71', glow: 'rgba(255,170,70,0.17)', world: 'Vineyard' },
  established: { color: '#6fb8ff', rgb: '111,184,255', glow: 'rgba(90,150,255,0.18)', world: 'Ridge' },
  sent: { color: '#dff1ff', rgb: '223,241,255', glow: 'rgba(210,235,255,0.16)', world: 'Summit' },
  multiplying: { color: '#ffd9a0', rgb: '255,217,160', glow: 'rgba(255,205,140,0.18)', world: 'Beacon' },
};

export const F = {
  display: 'Sora_700Bold',
  displayHeavy: 'Sora_800ExtraBold',
  displayMed: 'Sora_600SemiBold',
  body: 'Manrope_500Medium',
  bodyBold: 'Manrope_700Bold',
  bodySemi: 'Manrope_600SemiBold',
  serif: 'Literata_400Regular',
  serifMed: 'Literata_500Medium',
  serifItalic: 'Literata_400Regular_Italic',
} as const;

export const MAX_W = 560;

// Main tagline (Ryan dropped "Time is running out" on 2026-12-20; this one is a stand-in until he picks).
export const TAGLINE = 'Made new. Now live new.';
