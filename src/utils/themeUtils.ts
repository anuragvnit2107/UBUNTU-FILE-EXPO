export type ThemePreference = 'system' | 'dark' | 'light';
export type ResolvedTheme = 'dark' | 'light';

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface HSL {
  h: number; // 0..360
  s: number; // 0..100
  l: number; // 0..100
}

export interface WallpaperPreset {
  id: string;
  name: string;
  /** CSS gradient background preview / backdrop */
  cssBackground: string;
  /** Colors painted onto hidden <canvas> for real dominant color extraction */
  canvasStops: [string, string, string];
}

export interface ThemeSettings {
  preference: ThemePreference;
  /** ID of built-in preset, 'custom' for uploaded image, or 'default' for original reference look */
  wallpaperId: 'default' | 'custom' | string;
  /** Data URL when user uploads their own wallpaper image */
  customWallpaperUrl?: string;
  /** Hex color extracted from the active wallpaper via hidden <canvas> */
  extractedAccent: string;
  /** Whether to tint backgrounds and disk bars from the extracted accent */
  syncWallpaperTint: boolean;
}

export const DEFAULT_ACCENT_HEX = '#c12d75';

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  preference: 'dark',
  wallpaperId: 'default',
  extractedAccent: DEFAULT_ACCENT_HEX,
  syncWallpaperTint: false,
};

/**
 * Built-in wallpaper presets (no external URLs so previews never fail offline).
 * Selecting a preset renders its gradient into a hidden <canvas> to extract the
 * real dominant accent color via `extractDominantAccentFromPixels`.
 */
export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'alpine-teal',
    name: 'Alpine Teal',
    cssBackground:
      'radial-gradient(circle at 18% 22%, #1d8a8a 0%, transparent 52%), radial-gradient(circle at 82% 76%, #0f4c5c 0%, transparent 58%), linear-gradient(135deg, #0b242c 0%, #113a43 52%, #0a1b22 100%)',
    canvasStops: ['#167c80', '#0f4c5c', '#21a098'],
  },
  {
    id: 'cobalt-dusk',
    name: 'Cobalt Dusk',
    cssBackground:
      'radial-gradient(circle at 20% 20%, #3b6be8 0%, transparent 50%), radial-gradient(circle at 80% 78%, #22449f 0%, transparent 56%), linear-gradient(135deg, #101936 0%, #1b2f68 55%, #0c1328 100%)',
    canvasStops: ['#2c5ce0', '#3d74ff', '#1e3f8f'],
  },
  {
    id: 'amber-ridge',
    name: 'Amber Ridge',
    cssBackground:
      'radial-gradient(circle at 78% 18%, #d97a26 0%, transparent 52%), radial-gradient(circle at 18% 82%, #7d3c16 0%, transparent 56%), linear-gradient(135deg, #24160e 0%, #4b2613 54%, #1a100b 100%)',
    canvasStops: ['#d17424', '#a85119', '#e59233'],
  },
  {
    id: 'forest-moss',
    name: 'Forest Moss',
    cssBackground:
      'radial-gradient(circle at 24% 28%, #2e8b57 0%, transparent 52%), radial-gradient(circle at 80% 75%, #1d5736 0%, transparent 58%), linear-gradient(135deg, #0f1f16 0%, #1c3d2a 55%, #0b1610 100%)',
    canvasStops: ['#2e8b57', '#3ba368', '#1e633c'],
  },
  {
    id: 'plum-nebula',
    name: 'Plum Nebula',
    cssBackground:
      'radial-gradient(circle at 22% 24%, #8d43b8 0%, transparent 52%), radial-gradient(circle at 80% 78%, #4d2274 0%, transparent 58%), linear-gradient(135deg, #180f24 0%, #2f1a47 54%, #120b1c 100%)',
    canvasStops: ['#8a42b3', '#a654cc', '#5a2682'],
  },
];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '').trim();
  const normalized =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = Number.parseInt(normalized, 16);
  if (Number.isNaN(num)) return { r: 194, g: 51, b: 112 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case rn:
        h = 60 * (((gn - bn) / delta) % 6);
        break;
      case gn:
        h = 60 * ((bn - rn) / delta + 2);
        break;
      default:
        h = 60 * ((rn - gn) / delta + 4);
        break;
    }
  }

  if (h < 0) h += 360;
  return { h, s: s * 100, l: l * 100 };
}

export function hslToRgb({ h, s, l }: HSL): RGB {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;

  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;

  let rp = 0;
  let gp = 0;
  let bp = 0;

  if (hn < 60) {
    rp = c;
    gp = x;
  } else if (hn < 120) {
    rp = x;
    gp = c;
  } else if (hn < 180) {
    gp = c;
    bp = x;
  } else if (hn < 240) {
    gp = x;
    bp = c;
  } else if (hn < 300) {
    rp = x;
    bp = c;
  } else {
    rp = c;
    bp = x;
  }

  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

export function mixRgb(base: RGB, tint: RGB, weight: number): RGB {
  const w = clamp(weight, 0, 1);
  return {
    r: Math.round(base.r * (1 - w) + tint.r * w),
    g: Math.round(base.g * (1 - w) + tint.g * w),
    b: Math.round(base.b * (1 - w) + tint.b * w),
  };
}

export function rgbaString({ r, g, b }: RGB, alpha: number): string {
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

/** WCAG 2.1 relative luminance for sRGB channels. */
export function getRelativeLuminance({ r, g, b }: RGB): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/** WCAG 2.1 contrast ratio between two RGB colors (>= 4.5 for AA body text). */
export function getContrastRatio(a: RGB, b: RGB): number {
  const la = getRelativeLuminance(a);
  const lb = getRelativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Picks the higher-contrast foreground (#ffffff or #111315) for a background color. */
export function pickContrastingText(bg: RGB): string {
  const white: RGB = { r: 255, g: 255, b: 255 };
  const ink: RGB = { r: 17, g: 19, b: 21 };
  return getContrastRatio(bg, white) >= getContrastRatio(bg, ink) ? '#ffffff' : '#111315';
}

/**
 * Extracts a balanced, vibrant dominant accent color from RGBA canvas pixel data
 * using weighted hue bucketing. Ignores near-transparent, near-black, and
 * near-white pixels so neutral backgrounds do not produce muddy grays.
 */
export function extractDominantAccentFromPixels(
  data: Uint8ClampedArray | number[],
): string {
  const binCount = 24;
  const weights = new Float64Array(binCount);
  const rSum = new Float64Array(binCount);
  const gSum = new Float64Array(binCount);
  const bSum = new Float64Array(binCount);

  for (let i = 0; i + 3 < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 180) continue;

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const hsl = rgbToHsl({ r, g, b });

    if (hsl.l < 12 || hsl.l > 90) continue;
    if (hsl.s < 14) continue;

    const bin = Math.floor((hsl.h % 360) / (360 / binCount)) % binCount;
    const midLightWeight = 1 - Math.abs(hsl.l - 50) / 50;
    const weight = (hsl.s / 100) * (0.4 + 0.6 * midLightWeight);

    weights[bin] += weight;
    rSum[bin] += r * weight;
    gSum[bin] += g * weight;
    bSum[bin] += b * weight;
  }

  let bestBin = -1;
  let bestWeight = 0;
  for (let i = 0; i < binCount; i++) {
    if (weights[i] > bestWeight) {
      bestWeight = weights[i];
      bestBin = i;
    }
  }

  if (bestBin === -1 || bestWeight <= 0) {
    return DEFAULT_ACCENT_HEX;
  }

  const avgRgb: RGB = {
    r: rSum[bestBin] / bestWeight,
    g: gSum[bestBin] / bestWeight,
    b: bSum[bestBin] / bestWeight,
  };
  const avgHsl = rgbToHsl(avgRgb);
  const tunedRgb = hslToRgb({
    h: avgHsl.h,
    s: clamp(avgHsl.s, 54, 76),
    l: clamp(avgHsl.l, 42, 54),
  });
  return rgbToHex(tunedRgb);
}

/**
 * Ensures the active accent color produces readable contrast against white or
 * dark button text in the target theme.
 */
export function normalizeAccentForMode(accentHex: string, mode: ResolvedTheme): {
  accent: RGB;
  hover: RGB;
  textOnAccent: string;
} {
  const hsl = rgbToHsl(hexToRgb(accentHex));
  const targetL = mode === 'dark' ? clamp(hsl.l, 42, 50) : clamp(hsl.l, 38, 46);
  const accent = hslToRgb({
    h: hsl.h,
    s: clamp(hsl.s, 50, 78),
    l: targetL,
  });
  const hover = hslToRgb({
    h: hsl.h,
    s: clamp(hsl.s + 4, 52, 82),
    l: mode === 'dark' ? clamp(targetL + 6, 48, 58) : clamp(targetL - 6, 30, 42),
  });
  const textOnAccent = pickContrastingText(accent);
  return { accent, hover, textOnAccent };
}

/**
 * Builds the complete dictionary of CSS custom properties for the app root.
 * Includes the requested core variables:
 * `--bg-surface`, `--bg-card`, `--accent-color`, `--text-primary`, `--border-subtle`.
 */
export function buildThemeVariables(
  mode: ResolvedTheme,
  accentHex: string,
  tinted: boolean,
  hasWallpaper: boolean,
): Record<string, string> {
  const isDefaultDarkLook = mode === 'dark' && !tinted && !hasWallpaper;

  if (isDefaultDarkLook) {
    return {
      '--bg-surface': '#222323',
      '--bg-topbar': '#242525',
      '--bg-tab-active': '#242525',
      '--bg-tab-inactive': '#292a2a',
      '--bg-card': '#2b2c2c',
      '--bg-card-hover': '#343535',
      '--bg-input': '#414242',
      '--bg-input-focus': '#4a4b4b',
      '--bg-panel': '#292a2a',
      '--bg-menu': '#343636',
      '--bg-footer': '#222323',
      '--bg-sidebar-top': '#24251f',
      '--bg-sidebar-mid': '#20221e',
      '--bg-sidebar-bot': '#1d201e',
      '--bg-sidebar-hover': 'rgba(255, 255, 255, 0.055)',
      '--accent-color': '#c12d75',
      '--accent-hover': '#d43a84',
      '--accent-gradient': 'linear-gradient(100deg, #c12d75, #a92368)',
      '--accent-shadow': '0 4px 13px rgba(169, 35, 104, 0.25)',
      '--accent-soft': 'rgba(193, 45, 117, 0.16)',
      '--accent-soft-hover': 'rgba(193, 45, 117, 0.28)',
      '--accent-text': '#ffffff',
      '--accent-soft-text': '#f5b3d2',
      '--bar-track': '#454646',
      '--bar-fill-start': '#087df0',
      '--bar-fill-end': '#13a7ed',
      '--text-primary': '#e8e8e8',
      '--text-secondary': '#c2c4c2',
      '--text-muted': '#9a9c99',
      '--border-subtle': '#393a39',
      '--border-sidebar': '#171817',
    };
  }

  const { accent, hover, textOnAccent } = normalizeAccentForMode(accentHex, mode);
  const accentHsl = rgbToHsl(accent);

  const barFillStart = hslToRgb({
    h: tinted ? accentHsl.h : 209,
    s: tinted ? clamp(accentHsl.s + 6, 58, 86) : 100,
    l: mode === 'dark' ? 50 : 45,
  });
  const barFillEnd = hslToRgb({
    h: tinted ? (accentHsl.h + 16) % 360 : 202,
    s: tinted ? clamp(accentHsl.s + 8, 60, 88) : 100,
    l: mode === 'dark' ? 62 : 55,
  });

  if (mode === 'dark') {
    const baseSurface: RGB = { r: 28, g: 29, b: 31 };
    const baseCard: RGB = { r: 42, g: 43, b: 46 };
    const baseCardHover: RGB = { r: 52, g: 53, b: 56 };
    const baseTopbar: RGB = { r: 34, g: 35, b: 37 };
    const baseTabActive: RGB = { r: 42, g: 43, b: 46 };
    const baseInput: RGB = { r: 51, g: 52, b: 56 };
    const basePanel: RGB = { r: 34, g: 35, b: 38 };
    const baseSidebarTop: RGB = { r: 36, g: 37, b: 39 };
    const baseSidebarBot: RGB = { r: 20, g: 21, b: 23 };

    const tintW = tinted ? 0.1 : 0;
    const glassAlpha = hasWallpaper ? 0.78 : 1;
    const sidebarAlpha = hasWallpaper ? 0.68 : 1;

    const surfaceRgb = mixRgb(baseSurface, accent, tintW * 0.75);
    const topbarRgb = mixRgb(baseTopbar, accent, tintW * 0.8);
    const tabActiveRgb = mixRgb(baseTabActive, accent, tintW * 0.85);
    const cardRgb = mixRgb(baseCard, accent, tintW * 0.72);
    const cardHoverRgb = mixRgb(baseCardHover, accent, tintW * 0.75);
    const inputRgb = mixRgb(baseInput, accent, tintW * 0.7);
    const panelRgb = mixRgb(basePanel, accent, tintW * 0.78);
    const sbTopRgb = mixRgb(baseSidebarTop, accent, tintW * 1.1);
    const sbMidRgb = mixRgb(baseSurface, accent, tintW * 0.9);
    const sbBotRgb = mixRgb(baseSidebarBot, accent, tintW * 0.6);

    const accentSoftText = rgbToHex(
      hslToRgb({ h: accentHsl.h, s: clamp(accentHsl.s, 50, 82), l: 84 }),
    );

    const accentEnd = rgbToHex(
      hslToRgb({
        h: (accentHsl.h + 352) % 360,
        s: clamp(accentHsl.s + 4, 50, 82),
        l: clamp(accentHsl.l - 6, 32, 46),
      }),
    );

    return {
      '--bg-surface': rgbaString(surfaceRgb, glassAlpha),
      '--bg-topbar': rgbaString(topbarRgb, hasWallpaper ? 0.78 : 1),
      '--bg-tab-active': rgbaString(tabActiveRgb, hasWallpaper ? 0.84 : 1),
      '--bg-tab-inactive': rgbaString(cardRgb, hasWallpaper ? 0.65 : 1),
      '--bg-card': rgbaString(cardRgb, hasWallpaper ? 0.78 : 1),
      '--bg-card-hover': rgbaString(cardHoverRgb, hasWallpaper ? 0.9 : 1),
      '--bg-input': rgbaString(inputRgb, hasWallpaper ? 0.8 : 1),
      '--bg-input-focus': rgbaString(cardHoverRgb, 0.95),
      '--bg-panel': rgbaString(panelRgb, hasWallpaper ? 0.82 : 1),
      '--bg-menu': rgbaString(cardRgb, 0.96),
      '--bg-footer': rgbaString(topbarRgb, hasWallpaper ? 0.8 : 1),
      '--bg-sidebar-top': rgbaString(sbTopRgb, sidebarAlpha),
      '--bg-sidebar-mid': rgbaString(sbMidRgb, sidebarAlpha),
      '--bg-sidebar-bot': rgbaString(sbBotRgb, hasWallpaper ? 0.84 : 1),
      '--bg-sidebar-hover': 'rgba(255, 255, 255, 0.07)',
      '--accent-color': rgbToHex(accent),
      '--accent-hover': rgbToHex(hover),
      '--accent-gradient': `linear-gradient(100deg, ${rgbToHex(accent)}, ${accentEnd})`,
      '--accent-shadow': `0 4px 13px ${rgbaString(accent, 0.25)}`,
      '--accent-soft': rgbaString(accent, 0.2),
      '--accent-soft-hover': rgbaString(accent, 0.34),
      '--accent-text': textOnAccent,
      '--accent-soft-text': accentSoftText,
      '--bar-track': 'rgba(255, 255, 255, 0.16)',
      '--bar-fill-start': rgbToHex(barFillStart),
      '--bar-fill-end': rgbToHex(barFillEnd),
      '--text-primary': '#e8e8e8',
      '--text-secondary': '#c2c4c2',
      '--text-muted': '#9da1aa',
      '--border-subtle': 'rgba(255, 255, 255, 0.09)',
      '--border-sidebar': 'rgba(0, 0, 0, 0.38)',
    };
  }

  // Light theme (crisp, airy, strongly legible)
  const baseSurface: RGB = { r: 243, g: 244, b: 246 };
  const baseTopbar: RGB = { r: 235, g: 237, b: 240 };
  const baseTabActive: RGB = { r: 249, g: 250, b: 252 };
  const baseCard: RGB = { r: 255, g: 255, b: 255 };
  const baseCardHover: RGB = { r: 244, g: 246, b: 249 };
  const baseInput: RGB = { r: 229, g: 231, b: 235 };
  const basePanel: RGB = { r: 247, g: 248, b: 250 };
  const baseSidebarTop: RGB = { r: 232, g: 234, b: 238 };
  const baseSidebarBot: RGB = { r: 222, g: 225, b: 230 };

  const tintW = tinted ? 0.08 : 0;
  const glassAlpha = hasWallpaper ? 0.8 : 1;
  const sidebarAlpha = hasWallpaper ? 0.72 : 1;

  const surfaceRgb = mixRgb(baseSurface, accent, tintW * 0.65);
  const topbarRgb = mixRgb(baseTopbar, accent, tintW * 0.7);
  const tabActiveRgb = mixRgb(baseTabActive, accent, tintW * 0.5);
  const cardRgb = mixRgb(baseCard, accent, tintW * 0.28);
  const cardHoverRgb = mixRgb(baseCardHover, accent, tintW * 0.65);
  const inputRgb = mixRgb(baseInput, accent, tintW * 0.55);
  const panelRgb = mixRgb(basePanel, accent, tintW * 0.6);
  const sbTopRgb = mixRgb(baseSidebarTop, accent, tintW * 1.0);
  const sbMidRgb = mixRgb(baseTopbar, accent, tintW * 0.85);
  const sbBotRgb = mixRgb(baseSidebarBot, accent, tintW * 0.75);

  const accentSoftText = rgbToHex(
    hslToRgb({ h: accentHsl.h, s: clamp(accentHsl.s, 55, 85), l: 28 }),
  );

  const lightAccentEnd = rgbToHex(
    hslToRgb({
      h: (accentHsl.h + 352) % 360,
      s: clamp(accentHsl.s + 4, 52, 82),
      l: clamp(accentHsl.l - 5, 30, 44),
    }),
  );

  return {
    '--bg-surface': rgbaString(surfaceRgb, glassAlpha),
    '--bg-topbar': rgbaString(topbarRgb, hasWallpaper ? 0.8 : 1),
    '--bg-tab-active': rgbaString(tabActiveRgb, hasWallpaper ? 0.86 : 1),
    '--bg-tab-inactive': rgbaString(topbarRgb, hasWallpaper ? 0.65 : 1),
    '--bg-card': rgbaString(cardRgb, hasWallpaper ? 0.82 : 1),
    '--bg-card-hover': rgbaString(cardHoverRgb, hasWallpaper ? 0.92 : 1),
    '--bg-input': rgbaString(inputRgb, hasWallpaper ? 0.8 : 1),
    '--bg-input-focus': rgbaString(baseCard, 0.96),
    '--bg-panel': rgbaString(panelRgb, hasWallpaper ? 0.84 : 1),
    '--bg-menu': rgbaString(baseCard, 0.98),
    '--bg-footer': rgbaString(topbarRgb, hasWallpaper ? 0.82 : 1),
    '--bg-sidebar-top': rgbaString(sbTopRgb, sidebarAlpha),
    '--bg-sidebar-mid': rgbaString(sbMidRgb, sidebarAlpha),
    '--bg-sidebar-bot': rgbaString(sbBotRgb, hasWallpaper ? 0.8 : 1),
    '--bg-sidebar-hover': 'rgba(15, 23, 42, 0.065)',
    '--accent-color': rgbToHex(accent),
    '--accent-hover': rgbToHex(hover),
    '--accent-gradient': `linear-gradient(100deg, ${rgbToHex(accent)}, ${lightAccentEnd})`,
    '--accent-shadow': `0 4px 12px ${rgbaString(accent, 0.22)}`,
    '--accent-soft': rgbaString(accent, 0.14),
    '--accent-soft-hover': rgbaString(accent, 0.22),
    '--accent-text': textOnAccent,
    '--accent-soft-text': accentSoftText,
    '--bar-track': 'rgba(15, 23, 42, 0.12)',
    '--bar-fill-start': rgbToHex(barFillStart),
    '--bar-fill-end': rgbToHex(barFillEnd),
    '--text-primary': '#14171c',
    '--text-secondary': '#3e4450',
    '--text-muted': '#5c6472',
    '--border-subtle': 'rgba(15, 23, 42, 0.09)',
    '--border-sidebar': 'rgba(15, 23, 42, 0.10)',
  };
}

/**
 * Extracts dominant accent color from an image URL / data URL using a hidden
 * browser `<canvas>` element.
 */
export function extractAccentFromImageUrl(imageUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 64;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(DEFAULT_ACCENT_HEX);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const pixels = ctx.getImageData(0, 0, size, size).data;
        resolve(extractDominantAccentFromPixels(pixels));
      } catch {
        resolve(DEFAULT_ACCENT_HEX);
      }
    };
    img.onerror = () => reject(new Error('Could not read wallpaper image.'));
    img.src = imageUrl;
  });
}

/**
 * Extracts dominant accent color from a built-in gradient preset by painting
 * its stops onto a hidden `<canvas>` element.
 */
export function extractAccentFromPreset(preset: WallpaperPreset): string {
  if (typeof document === 'undefined') {
    return preset.canvasStops[0];
  }
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return preset.canvasStops[0];

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, preset.canvasStops[0]);
  grad.addColorStop(0.5, preset.canvasStops[1]);
  grad.addColorStop(1, preset.canvasStops[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const pixels = ctx.getImageData(0, 0, size, size).data;
  return extractDominantAccentFromPixels(pixels);
}

const THEME_STORAGE_KEY = 'deepdesk_files_theme_v2';

export function loadThemeSettings(): ThemeSettings {
  if (typeof window === 'undefined') return DEFAULT_THEME_SETTINGS;
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return DEFAULT_THEME_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ThemeSettings>;
    return {
      preference:
        parsed.preference === 'light' || parsed.preference === 'dark' || parsed.preference === 'system'
          ? parsed.preference
          : 'system',
      wallpaperId: typeof parsed.wallpaperId === 'string' ? parsed.wallpaperId : 'default',
      customWallpaperUrl:
        typeof parsed.customWallpaperUrl === 'string' ? parsed.customWallpaperUrl : undefined,
      extractedAccent:
        typeof parsed.extractedAccent === 'string' && parsed.extractedAccent.startsWith('#')
          ? parsed.extractedAccent
          : DEFAULT_ACCENT_HEX,
      syncWallpaperTint: Boolean(parsed.syncWallpaperTint),
    };
  } catch {
    return DEFAULT_THEME_SETTINGS;
  }
}

export function saveThemeSettings(settings: ThemeSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors (e.g., very large custom wallpaper image)
  }
}
