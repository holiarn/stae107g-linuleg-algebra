/**
 * Theme-aware colour palette for every 2D (`Plane2D`) and 3D (`Scene3D`) graph.
 *
 * Dark mode values are the exact colours the graphs have always used — nothing
 * changes there. Light mode swaps to a crisp, high-contrast "scientific" palette
 * (GeoGebra / Desmos style): slate-tinted canvas, real grid lines, near-black
 * axes, and deep 600/700-weight accent colours that hold up on a light ground.
 *
 * Modules keep passing their (pastel, dark-tuned) colours; the graph components
 * run every incoming colour through `adaptGraphColor`, which is the identity in
 * dark mode and deepens / strengthens colours in light mode.
 */
import type { CSSProperties } from 'react';

export interface GraphPalette {
  isDark: boolean;
  /** Canvas / 3D scene background */
  background: string;
  /** Tailwind class for the 3D scene container background */
  backgroundClass: string;

  // 2D grid (canvas strokes)
  gridMinor: string;
  gridMajor: string;
  /** Major grid when a custom/skewed basis grid is drawn on top */
  gridMajorFaint: string;
  /** 3D ground grid lines */
  grid3D: string;

  // Axes
  axis: string;
  axisWidth2D: number;
  axisWidth3D: number;
  /** Draw arrowheads on the positive axis ends */
  axisArrows: boolean;
  axisLabel: string;
  tickLabel: string;
  /** Halo drawn behind canvas text so it never fights grid lines (null = none) */
  textHalo: string | null;

  // Semantic accent colours
  primary: string; // v1, b̂
  secondary: string; // v2, T(e2)
  tertiary: string; // v3
  target: string; // b, y
  error: string; // b − b̂, T(e1)

  // Planes / spans / parallelograms
  planeFill: string;
  planeBorder: string;
  /** Range that light-mode fill opacities are pushed into */
  fillOpacityMin: number;
  fillOpacityMax: number;

  // Dashed projection / residual lines
  dashed: string;
  residual: string;
  /** Extra line width added to dashed / residual lines */
  dashedWidthBoost: number;
  /** Minimum stroke width for 2D vector arrows */
  minVectorWidth2D: number;

  unitCircle: string;
  /** Glow blur radius for `glow: true` strokes (softer on light ground) */
  glowBlur: number;

  // Label badges
  /** Tailwind classes for neutral (axis) badges in 3D */
  neutralBadgeClass: string;
  /** Canvas fill for 2D vector-label pills */
  labelPillFill: string;
  pointLabel: string;
}

const DARK_PALETTE: GraphPalette = {
  isDark: true,
  background: '#090d16',
  backgroundClass: 'bg-[#090d16]',
  gridMinor: 'rgba(148, 163, 184, 0.05)',
  gridMajor: 'rgba(148, 163, 184, 0.13)',
  gridMajorFaint: 'rgba(148, 163, 184, 0.06)',
  grid3D: '#1e293b',
  axis: 'rgba(203, 213, 225, 0.45)',
  axisWidth2D: 1.6,
  axisWidth3D: 1.6,
  axisArrows: false,
  axisLabel: '#cbd5e1',
  tickLabel: 'rgba(148, 163, 184, 0.7)',
  textHalo: null,
  primary: '#38bdf8',
  secondary: '#34d399',
  tertiary: '#a78bfa',
  target: '#fbbf24',
  error: '#fb7185',
  planeFill: '#38bdf8',
  planeBorder: '#38bdf8',
  fillOpacityMin: 0,
  fillOpacityMax: 1,
  dashed: '#94a3b8',
  residual: '#fb7185',
  dashedWidthBoost: 0,
  minVectorWidth2D: 0,
  unitCircle: 'rgba(99, 102, 241, 0.35)',
  glowBlur: 14,
  neutralBadgeClass: 'text-slate-300 bg-slate-900/75 border-slate-700/60',
  labelPillFill: 'rgba(9, 13, 22, 0.78)',
  pointLabel: '#e2e8f0',
};

const LIGHT_PALETTE: GraphPalette = {
  isDark: false,
  background: '#f1f5f9',
  backgroundClass: 'bg-slate-100',
  gridMinor: '#cbd5e1',
  gridMajor: '#94a3b8',
  gridMajorFaint: '#cbd5e1',
  grid3D: '#cbd5e1',
  axis: '#1e293b',
  axisWidth2D: 2,
  axisWidth3D: 2.4,
  axisArrows: true,
  axisLabel: '#0f172a',
  tickLabel: '#334155',
  textHalo: '#f1f5f9',
  primary: '#0284c7',
  secondary: '#059669',
  tertiary: '#7c3aed',
  target: '#d97706',
  error: '#e11d48',
  planeFill: '#0284c7',
  planeBorder: '#0369a1',
  fillOpacityMin: 0.26,
  fillOpacityMax: 0.34,
  dashed: '#475569',
  residual: '#be123c',
  dashedWidthBoost: 0.8,
  minVectorWidth2D: 2.5,
  unitCircle: 'rgba(79, 70, 229, 0.6)',
  glowBlur: 6,
  neutralBadgeClass:
    'bg-white/95 text-slate-900 border-slate-300 shadow-sm font-semibold',
  labelPillFill: 'rgba(255, 255, 255, 0.95)',
  pointLabel: '#0f172a',
};

export function getGraphPalette(isDark: boolean): GraphPalette {
  return isDark ? DARK_PALETTE : LIGHT_PALETTE;
}

/* ------------------------------------------------------------------ */
/* Light-mode colour adaptation                                        */
/* ------------------------------------------------------------------ */

/**
 * Pastel / mid-weight Tailwind colours used by the modules (tuned for a dark
 * canvas) → deep, saturated equivalents that read well on a light canvas.
 */
const LIGHT_COLOR_MAP: Record<string, string> = {
  // sky / cyan / blue
  '#38bdf8': '#0284c7', // sky-400 → sky-600 (primary, b̂)
  '#0ea5e9': '#0284c7',
  '#06b6d4': '#0891b2', // cyan-500 → cyan-600
  '#22d3ee': '#0891b2',
  '#3b82f6': '#2563eb', // blue-500 → blue-600
  '#60a5fa': '#2563eb',
  // emerald / green / teal
  '#34d399': '#059669', // emerald-400 → emerald-600 (secondary)
  '#10b981': '#059669',
  '#22c55e': '#16a34a',
  '#4ade80': '#16a34a',
  '#14b8a6': '#0d9488',
  '#2dd4bf': '#0d9488',
  // violet / indigo / purple
  '#a78bfa': '#7c3aed', // violet-400 → violet-600 (tertiary)
  '#8b5cf6': '#7c3aed',
  '#818cf8': '#4f46e5',
  '#6366f1': '#4f46e5',
  '#c084fc': '#9333ea',
  // amber / orange / yellow
  '#fbbf24': '#d97706', // amber-400 → amber-600 (target, b, y)
  '#f59e0b': '#d97706',
  '#facc15': '#ca8a04',
  '#fb923c': '#ea580c',
  '#f97316': '#ea580c',
  // rose / red / pink / fuchsia
  '#fb7185': '#e11d48', // rose-400 → rose-600 (error, T(e1))
  '#f43f5e': '#e11d48',
  '#ef4444': '#dc2626',
  '#f87171': '#dc2626',
  '#ec4899': '#db2777',
  '#f472b6': '#db2777',
  '#d946ef': '#c026d3',
  '#e879f9': '#c026d3',
  // slate (neutral / "ghost" vectors)
  '#94a3b8': '#475569',
  '#64748b': '#475569',
  '#cbd5e1': '#64748b',
};

export type ColorRole = 'stroke' | 'fill';

interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

function parseColor(color: string): Rgba | null {
  const c = color.trim().toLowerCase();
  if (c.startsWith('#')) {
    let hex = c.slice(1);
    if (hex.length === 3) hex = hex.split('').map((ch) => ch + ch).join('');
    if (hex.length !== 6 && hex.length !== 8) return null;
    const n = parseInt(hex.slice(0, 6), 16);
    if (Number.isNaN(n)) return null;
    const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a };
  }
  const m = c.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/);
  if (m) {
    return {
      r: Number(m[1]),
      g: Number(m[2]),
      b: Number(m[3]),
      a: m[4] !== undefined ? Number(m[4]) : 1,
    };
  }
  return null;
}

function toHex({ r, g, b }: Rgba): string {
  const h = (v: number) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

function toRgbaString({ r, g, b, a }: Rgba): string {
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${Number(a.toFixed(3))})`;
}

/** Mix a colour toward black (amount > 0) or white (amount < 0). Returns hex. */
export function shadeColor(color: string, amount: number): string {
  const p = parseColor(color);
  if (!p) return color;
  const target = amount >= 0 ? 0 : 255;
  const t = Math.abs(amount);
  return toHex({
    r: p.r + (target - p.r) * t,
    g: p.g + (target - p.g) * t,
    b: p.b + (target - p.b) * t,
    a: 1,
  });
}

/** Colour with an explicit alpha, as an rgba() string. */
export function withAlpha(color: string, alpha: number): string {
  const p = parseColor(color);
  if (!p) return color;
  return toRgbaString({ ...p, a: alpha });
}

const adaptCache = new Map<string, string>();

/**
 * Adapt a module-supplied graph colour for the current theme.
 *
 * - Dark mode: returns the colour unchanged (dark visuals are untouched).
 * - Light mode: maps pastel hues to deep 600-weight equivalents. For
 *   translucent rgba() colours, `fill` pushes alpha into the 0.26–0.34 band
 *   (so planes / parallelograms don't wash out), while `stroke` raises
 *   alpha so faint lines stay visible.
 */
export function adaptGraphColor(
  color: string,
  isDark: boolean,
  role: ColorRole = 'stroke'
): string {
  if (isDark || !color) return color;
  const key = `${role}|${color}`;
  const cached = adaptCache.get(key);
  if (cached) return cached;

  let out = color;
  const p = parseColor(color);
  if (p) {
    const baseHex = toHex(p);
    const mapped = LIGHT_COLOR_MAP[baseHex];
    const rgb = mapped ? parseColor(mapped)! : p;
    let a = p.a;
    if (a < 1) {
      if (role === 'fill' && a < 0.4) {
        a = Math.min(LIGHT_PALETTE.fillOpacityMax, Math.max(LIGHT_PALETTE.fillOpacityMin, a * 1.6));
      } else if (role === 'stroke') {
        a = Math.max(a, Math.min(0.85, a * 1.6));
      }
    }
    out = a < 1 ? toRgbaString({ ...rgb, a }) : toHex(rgb);
  }
  adaptCache.set(key, out);
  return out;
}

/** Light-mode opacity for translucent planes / solids (identity in dark mode). */
export function adaptFillOpacity(opacity: number, isDark: boolean): number {
  if (isDark) return opacity;
  return Math.min(
    LIGHT_PALETTE.fillOpacityMax,
    Math.max(LIGHT_PALETTE.fillOpacityMin, opacity * 1.5)
  );
}

/** Crisp border colour for a plane / parallelogram drawn in `color`. */
export function planeBorderColor(color: string, isDark: boolean): string {
  if (isDark) return color;
  const adapted = adaptGraphColor(color, false);
  // Sky/blue planes get the canonical sky-700 outline; others are darkened.
  if (adapted === '#0284c7' || adapted === '#2563eb') return LIGHT_PALETTE.planeBorder;
  return shadeColor(adapted, 0.22);
}

/**
 * Inline style for a coloured floating label badge (3D `<Html>` labels).
 * Dark mode keeps the original look (text in the vector's colour). Light mode
 * renders a frosted tinted pill: pale tint background, tinted border and
 * dark, saturated text — e.g. sky → sky-50 / sky-300 / sky-700.
 */
export function tintedBadgeStyle(color: string, isDark: boolean): CSSProperties {
  if (isDark) return { color };
  const adapted = adaptGraphColor(color, false);
  return {
    color: shadeColor(adapted, 0.2),
    backgroundColor: withAlpha(shadeColor(adapted, -0.92), 0.95),
    borderColor: shadeColor(adapted, -0.55),
  };
}
