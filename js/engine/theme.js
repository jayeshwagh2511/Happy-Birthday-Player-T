/**
 * THEME CONFIGURATION — HAPPY BIRTHDAY, PLAYER - T
 * Centralized color palette and visual tokens for canvas and UI rendering.
 */
const Theme = {
  // Core Brand Palette
  primary: '#33022F',          // Deep plum
  primaryDark: '#1f011c',      // Darker plum
  primaryLight: '#4d0847',     // Lighter plum
  primaryGradient: 'linear-gradient(135deg, #33022F 0%, #1f011c 100%)',

  secondary: '#D9C1A7',        // Oatmeal / warm parchment
  secondaryLight: '#f5ebe0',   // Soft warm cream
  secondaryDark: '#b89d80',    // Deeper oatmeal
  
  // Supporting Accents
  darkPlum: '#1a0818',
  mutedLavender: '#b8a9c9',
  lavenderGlow: 'rgba(184, 169, 201, 0.4)',
  softGold: '#e5c97b',
  softGoldMuted: '#c5a859',
  goldGlow: 'rgba(229, 201, 123, 0.35)',
  mutedRed: '#b84a5a',
  softGreen: '#7ea172',

  // Canvas / Arena Elements
  bgDark: '#0e0610',
  gridLine: 'rgba(217, 193, 167, 0.07)',
  gridLineHighlight: 'rgba(229, 201, 123, 0.12)',
  arenaRingInner: 'rgba(217, 193, 167, 0.16)',
  arenaRingOuter: 'rgba(184, 169, 201, 0.16)',
  arenaBorder: '#D9C1A7',
  arenaBorderGlow: 'rgba(217, 193, 167, 0.4)',

  // Player & HUD
  playerShield: '#b8a9c9',
  playerHp: '#b84a5a',
  playerDash: '#e5c97b',
  playerCore: '#e5c97b',

  // Minimap
  minimapBg: 'rgba(18, 8, 20, 0.92)',
  minimapBorder: 'rgba(217, 193, 167, 0.35)',
  minimapPlayer: '#D9C1A7',
  minimapEnemy: '#b84a5a',
  minimapBoss: '#e5c97b',
  minimapObstacle: 'rgba(51, 2, 47, 0.65)'
};

window.Theme = Theme;
