import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Mat2, Vec2, mulMat2Vec2, fmtNum } from '../math/linalg';
import { getGraphPalette, adaptGraphColor, shadeColor, withAlpha } from '../utils/graphTheme';

/** Compact badge metrics shared by all 2D graph labels (≈ text-[11px] px-1.5 py-0.5 leading-tight). */
const BADGE_FONT = '600 11px Inter, system-ui, sans-serif';
const BADGE_PAD_X = 6;
const BADGE_HEIGHT = 18;

export interface Vector2DSpec {
  from?: Vec2;
  to: Vec2;
  color: string;
  label?: string;
  dashed?: boolean;
  width?: number;
  glow?: boolean;
}

export interface Line2DSpec {
  /** Direction vector for a line through origin (or through `through`) */
  dir?: Vec2;
  through?: Vec2;
  /** [c0, c1] for y = c0 + c1 * x */
  slopeIntercept?: [number, number];
  color: string;
  dashed?: boolean;
  width?: number;
  glow?: boolean;
  label?: string;
}

export interface Segment2DSpec {
  from: Vec2;
  to: Vec2;
  color: string;
  dashed?: boolean;
  width?: number;
}

export interface Point2DSpec {
  pos: Vec2;
  color: string;
  label?: string;
  radius?: number;
  draggable?: boolean;
}

export interface BasisGrid2DSpec {
  b1: Vec2;
  b2: Vec2;
  color: string;
  lineWidth?: number;
  count?: number;
}

export interface Polygon2DSpec {
  vertices: Vec2[];
  fillColor?: string;
  strokeColor?: string;
  strokeWidth?: number;
  dashed?: boolean;
}

export interface Polyline2DSpec {
  points: Vec2[];
  color: string;
  width?: number;
  dashed?: boolean;
}

export interface DraggableHandle2D {
  id: string;
  position: [number, number];
  color: string;
  label?: string;
  snap?: number; // default 0.25 or 0.5
  constrainRadius?: number; // optional: e.g., unit circle for Module 4 eigenvector hunter
  onDrag: (nextPos: [number, number]) => void;
}

export interface Plane2DProps {
  /** Coordinate half-span [-range, range] on both axes */
  range?: number;
  height?: number;
  dark?: boolean;
  faintStandardGrid?: boolean;
  showUnitCircle?: boolean;
  transformedUnitCircle?: Mat2;
  customGrids?: BasisGrid2DSpec[];
  polygons?: Polygon2DSpec[];
  polylines?: Polyline2DSpec[];
  axisLabels?: [string, string];
  vectors?: Vector2DSpec[];
  lines?: Line2DSpec[];
  segments?: Segment2DSpec[];
  points?: Point2DSpec[];
  draggableHandles?: DraggableHandle2D[];
  snapStep?: number | null;
  helperHint?: string;
  onPointDrag?: (index: number, newPos: Vec2) => void;
  onCanvasAngleClick?: (angleDeg: number) => void;
  className?: string;
}

export const Plane2D: React.FC<Plane2DProps> = ({
  range = 5,
  height = 420,
  dark = true,
  faintStandardGrid = false,
  showUnitCircle = false,
  transformedUnitCircle,
  customGrids = [],
  polygons = [],
  polylines = [],
  axisLabels = ['x', 'y'],
  vectors = [],
  lines = [],
  segments = [],
  points = [],
  draggableHandles = [],
  snapStep = null,
  helperHint,
  onPointDrag,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<{ width: number; height: number }>({
    width: 520,
    height,
  });
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [dragHandleId, setDragHandleId] = useState<string | null>(null);
  const [hoverHandleId, setHoverHandleId] = useState<string | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(260, Math.floor(entry.contentRect.width));
        const h =
          entry.contentRect.height > 120
            ? Math.floor(entry.contentRect.height)
            : height;
        setSize({ width: w, height: h });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [height]);

  const getScale = useCallback(() => {
    const minDim = Math.min(size.width, size.height);
    return (minDim * 0.44) / range;
  }, [size, range]);

  const worldToScreen = useCallback(
    (p: Vec2): Vec2 => {
      const s = getScale();
      const cx = size.width / 2;
      const cy = size.height / 2;
      return [cx + p[0] * s, cy - p[1] * s];
    },
    [size, getScale]
  );

  const screenToWorld = useCallback(
    (sx: number, sy: number): Vec2 => {
      const s = getScale();
      const cx = size.width / 2;
      const cy = size.height / 2;
      let wx = (sx - cx) / s;
      let wy = (cy - sy) / s;
      wx = Math.max(-range, Math.min(range, wx));
      wy = Math.max(-range, Math.min(range, wy));
      if (snapStep && snapStep > 0) {
        wx = Math.round(wx / snapStep) * snapStep;
        wy = Math.round(wy / snapStep) * snapStep;
      } else {
        wx = Math.round(wx * 100) / 100;
        wy = Math.round(wy * 100) / 100;
      }
      return [wx, wy];
    },
    [size, getScale, range, snapStep]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size.width * dpr;
    canvas.height = size.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = size.width;
    const h = size.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = getScale();
    const pal = getGraphPalette(dark);
    const ac = (c: string, role: 'stroke' | 'fill' = 'stroke') =>
      adaptGraphColor(c, dark, role);

    /** Fill text with a background-coloured halo in light mode so grid lines never cut through it. */
    const haloText = (text: string, x: number, y: number) => {
      if (pal.textHalo) {
        ctx.save();
        ctx.strokeStyle = pal.textHalo;
        ctx.lineWidth = 3.5;
        ctx.lineJoin = 'round';
        ctx.setLineDash([]);
        ctx.shadowBlur = 0;
        ctx.strokeText(text, x, y);
        ctx.restore();
      }
      ctx.fillText(text, x, y);
    };

    /**
     * Compact graph badge — the canvas twin of the 3D `<Html>` badges
     * (`text-[11px] px-1.5 py-0.5 leading-tight font-semibold`, rounded pill).
     * `align: 'center'` centres the badge on (x, y); `'left'` starts it at x.
     */
    const drawBadge = (
      text: string,
      x: number,
      y: number,
      color: string,
      align: 'center' | 'left' = 'center',
      textColor?: string
    ) => {
      ctx.save();
      ctx.shadowBlur = 0;
      ctx.setLineDash([]);
      ctx.font = BADGE_FONT;
      const tw = ctx.measureText(text).width;
      const bw = tw + BADGE_PAD_X * 2;
      const bh = BADGE_HEIGHT;
      let bx = align === 'center' ? x - bw / 2 : x;
      let by = y - bh / 2;
      // Keep badges inside the canvas
      bx = Math.min(w - bw - 2, Math.max(2, bx));
      by = Math.min(h - bh - 2, Math.max(2, by));

      ctx.fillStyle = pal.labelPillFill;
      ctx.strokeStyle = dark ? 'rgba(51, 65, 85, 0.8)' : withAlpha(color, 0.45);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = textColor ?? (dark ? color : shadeColor(color, 0.15));
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + BADGE_PAD_X, by + bh / 2 + 0.5);
      ctx.restore();
    };

    // Background
    ctx.fillStyle = pal.background;
    ctx.fillRect(0, 0, w, h);

    // Subtle radial vignette in dark mode
    if (dark) {
      const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(w, h) * 0.65);
      grad.addColorStop(0, 'rgba(30, 41, 59, 0.28)');
      grad.addColorStop(1, 'rgba(9, 13, 22, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    const maxTicksX = Math.ceil(w / (2 * scale));
    const maxTicksY = Math.ceil(h / (2 * scale));

    // Minor half-grid lines
    if (scale >= 36 && !faintStandardGrid) {
      ctx.strokeStyle = pal.gridMinor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = -maxTicksX * 2; i <= maxTicksX * 2; i++) {
        if (i % 2 === 0) continue;
        const x = cx + (i * 0.5) * scale;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let j = -maxTicksY * 2; j <= maxTicksY * 2; j++) {
        if (j % 2 === 0) continue;
        const y = cy - (j * 0.5) * scale;
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
    }

    // Major integer grid lines
    ctx.strokeStyle = faintStandardGrid ? pal.gridMajorFaint : pal.gridMajor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = -maxTicksX; i <= maxTicksX; i++) {
      if (i === 0) continue;
      const x = cx + i * scale;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let j = -maxTicksY; j <= maxTicksY; j++) {
      if (j === 0) continue;
      const y = cy - j * scale;
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Custom / Skewed / Transformed Basis Grids
    for (const cg of customGrids) {
      const n = cg.count ?? 10;
      ctx.save();
      ctx.strokeStyle = ac(cg.color);
      ctx.lineWidth = dark ? cg.lineWidth ?? 1 : Math.max(1.2, cg.lineWidth ?? 1);
      ctx.beginPath();
      for (let k = -n; k <= n; k++) {
        // Line k * b1 + t * b2 for t in [-n, n]
        const p1: Vec2 = [
          k * cg.b1[0] - n * cg.b2[0],
          k * cg.b1[1] - n * cg.b2[1],
        ];
        const p2: Vec2 = [
          k * cg.b1[0] + n * cg.b2[0],
          k * cg.b1[1] + n * cg.b2[1],
        ];
        const [sx1, sy1] = worldToScreen(p1);
        const [sx2, sy2] = worldToScreen(p2);
        ctx.moveTo(sx1, sy1);
        ctx.lineTo(sx2, sy2);

        // Line t * b1 + k * b2 for t in [-n, n]
        const q1: Vec2 = [
          -n * cg.b1[0] + k * cg.b2[0],
          -n * cg.b1[1] + k * cg.b2[1],
        ];
        const q2: Vec2 = [
          n * cg.b1[0] + k * cg.b2[0],
          n * cg.b1[1] + k * cg.b2[1],
        ];
        const [qx1, qy1] = worldToScreen(q1);
        const [qx2, qy2] = worldToScreen(q2);
        ctx.moveTo(qx1, qy1);
        ctx.lineTo(qx2, qy2);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Main Axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = pal.axisWidth2D;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, h);
    ctx.stroke();

    // Crisp arrowheads on the positive axis ends (light mode)
    if (pal.axisArrows) {
      ctx.fillStyle = pal.axis;
      ctx.beginPath();
      ctx.moveTo(w - 1, cy);
      ctx.lineTo(w - 11, cy - 5);
      ctx.lineTo(w - 11, cy + 5);
      ctx.closePath();
      ctx.moveTo(cx, 1);
      ctx.lineTo(cx - 5, 11);
      ctx.lineTo(cx + 5, 11);
      ctx.closePath();
      ctx.fill();
    }

    // Tick numbers (label every 2nd/5th integer when the grid gets dense)
    const tickStep = scale >= 22 ? 1 : scale >= 11 ? 2 : 5;
    ctx.fillStyle = pal.tickLabel;
    ctx.font = dark ? '11px Inter, system-ui, sans-serif' : '500 11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = -Math.ceil(range); i <= Math.ceil(range); i++) {
      if (i === 0 || i % tickStep !== 0) continue;
      const x = cx + i * scale;
      if (x > 16 && x < w - 16) {
        haloText(i.toString(), x, cy + 5);
      }
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let j = -Math.ceil(range); j <= Math.ceil(range); j++) {
      if (j === 0 || j % tickStep !== 0) continue;
      const y = cy - j * scale;
      if (y > 16 && y < h - 16) {
        haloText(j.toString(), cx - 6, y);
      }
    }

    // Axis labels
    ctx.font = 'italic 600 12px Inter, system-ui, sans-serif';
    ctx.fillStyle = pal.axisLabel;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    haloText(axisLabels[0], w - 10, cy - 6);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    haloText(axisLabels[1], cx + 8, 8);

    // Unit Circle
    if (showUnitCircle) {
      ctx.save();
      ctx.strokeStyle = pal.unitCircle;
      ctx.lineWidth = dark ? 1.5 : 1.8;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(cx, cy, scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Transformed Unit Circle { A*x : ||x|| = 1 }
    if (transformedUnitCircle) {
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(245, 158, 11, 0.28)' : 'rgba(217, 119, 6, 0.6)';
      ctx.lineWidth = dark ? 1.5 : 1.8;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      const steps = 96;
      for (let k = 0; k <= steps; k++) {
        const ang = (k / steps) * Math.PI * 2;
        const img = mulMat2Vec2(transformedUnitCircle, [Math.cos(ang), Math.sin(ang)]);
        const [sx, sy] = worldToScreen(img);
        if (k === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Polygons (e.g. unit square / parallelogram / asymmetric letter J)
    for (const poly of polygons) {
      if (poly.vertices.length < 2) continue;
      ctx.save();
      ctx.beginPath();
      poly.vertices.forEach((v, idx) => {
        const [sx, sy] = worldToScreen(v);
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.closePath();

      if (poly.fillColor) {
        ctx.fillStyle = ac(poly.fillColor, 'fill');
        ctx.fill();
      }
      if (poly.strokeColor) {
        // Light mode: deeper outline so parallelogram / J boundaries are unmistakable
        ctx.strokeStyle = dark ? poly.strokeColor : shadeColor(ac(poly.strokeColor), 0.12);
        ctx.lineWidth = dark ? poly.strokeWidth ?? 2 : Math.max(2.2, poly.strokeWidth ?? 2);
        if (poly.dashed) ctx.setLineDash([5, 4]);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Infinite Lines
    for (const ln of lines) {
      ctx.save();
      const lnColor = ac(ln.color);
      if (ln.glow) {
        ctx.shadowColor = lnColor;
        ctx.shadowBlur = pal.glowBlur;
      }
      ctx.strokeStyle = lnColor;
      ctx.lineWidth = (ln.width ?? 2) + (ln.dashed ? pal.dashedWidthBoost : 0);
      if (ln.dashed) ctx.setLineDash([6, 5]);

      if (ln.slopeIntercept) {
        const [c0, c1] = ln.slopeIntercept;
        const xMin = -maxTicksX - 2;
        const xMax = maxTicksX + 2;
        const [sx1, sy1] = worldToScreen([xMin, c0 + c1 * xMin]);
        const [sx2, sy2] = worldToScreen([xMax, c0 + c1 * xMax]);
        ctx.beginPath();
        ctx.moveTo(sx1, sy1);
        ctx.lineTo(sx2, sy2);
        ctx.stroke();
      } else if (ln.dir) {
        const [dx, dy] = ln.dir;
        const len = Math.hypot(dx, dy);
        if (len > 1e-6) {
          const ux = dx / len;
          const uy = dy / len;
          const base = ln.through ?? [0, 0];
          const span = Math.max(maxTicksX, maxTicksY) * 2.2;
          const [sx1, sy1] = worldToScreen([base[0] - ux * span, base[1] - uy * span]);
          const [sx2, sy2] = worldToScreen([base[0] + ux * span, base[1] + uy * span]);
          ctx.beginPath();
          ctx.moveTo(sx1, sy1);
          ctx.lineTo(sx2, sy2);
          ctx.stroke();

          if (ln.label) {
            const labelPos = worldToScreen([
              base[0] + ux * (range * 0.72),
              base[1] + uy * (range * 0.72),
            ]);
            drawBadge(ln.label, labelPos[0] + 8, labelPos[1] - 8, lnColor, 'left');
          }
        }
      }
      ctx.restore();
    }

    // Polylines (e.g. polynomial curves, spirals, angle arcs)
    for (const pl of polylines) {
      if (pl.points.length < 2) continue;
      ctx.save();
      ctx.strokeStyle = ac(pl.color, 'stroke');
      ctx.lineWidth = (pl.width ?? 2.2) + (pl.dashed ? pal.dashedWidthBoost : 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (pl.dashed) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      pl.points.forEach((pt, idx) => {
        const [sx, sy] = worldToScreen(pt);
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();
      ctx.restore();
    }

    // Segments (e.g. least-squares residuals)
    for (const seg of segments) {
      ctx.save();
      ctx.strokeStyle = ac(seg.color);
      ctx.lineWidth = (seg.width ?? 1.8) + (dark ? 0 : seg.dashed ? pal.dashedWidthBoost : 0.4);
      if (seg.dashed) ctx.setLineDash([4, 4]);
      const [sx1, sy1] = worldToScreen(seg.from);
      const [sx2, sy2] = worldToScreen(seg.to);
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx2, sy2);
      ctx.stroke();
      ctx.restore();
    }

    // Vector Arrows
    for (const vec of vectors) {
      const from = vec.from ?? [0, 0];
      const [x1, y1] = worldToScreen(from);
      const [x2, y2] = worldToScreen(vec.to);
      const dx = x2 - x1;
      const dy = y2 - y1;
      const pixelLen = Math.hypot(dx, dy);
      const vecColor = ac(vec.color);

      ctx.save();
      if (vec.glow) {
        ctx.shadowColor = vecColor;
        ctx.shadowBlur = dark ? 12 : pal.glowBlur;
      }

      if (pixelLen < 3) {
        // Draw dot at origin if zero vector
        ctx.fillStyle = vecColor;
        ctx.beginPath();
        ctx.arc(x2, y2, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const angle = Math.atan2(dy, dx);
        const headLen = Math.min(13, Math.max(8, pixelLen * 0.28));
        const shaftEndX = x2 - Math.cos(angle) * (headLen * 0.75);
        const shaftEndY = y2 - Math.sin(angle) * (headLen * 0.75);

        ctx.strokeStyle = vecColor;
        ctx.lineWidth = Math.max(pal.minVectorWidth2D, vec.width ?? 2.6);
        ctx.lineCap = 'round';
        if (vec.dashed) ctx.setLineDash([5, 4]);

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(shaftEndX, shaftEndY);
        ctx.stroke();

        // Arrowhead
        ctx.setLineDash([]);
        ctx.fillStyle = vecColor;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(
          x2 - headLen * Math.cos(angle - Math.PI / 6.5),
          y2 - headLen * Math.sin(angle - Math.PI / 6.5)
        );
        ctx.lineTo(
          x2 - headLen * Math.cos(angle + Math.PI / 6.5),
          y2 - headLen * Math.sin(angle + Math.PI / 6.5)
        );
        ctx.closePath();
        ctx.fill();
      }

      if (vec.label) {
        const ux = pixelLen > 3 ? dx / pixelLen : 0.7;
        const uy = pixelLen > 3 ? dy / pixelLen : -0.7;
        drawBadge(vec.label, x2 + ux * 15, y2 + uy * 15, vecColor);
      }

      ctx.restore();
    }

    // Points (interactive / static)
    points.forEach((pt, idx) => {
      const [sx, sy] = worldToScreen(pt.pos);
      const r = (pt.radius ?? 6.5) + (dragIdx === idx || hoverIdx === idx ? 2.5 : 0);

      ctx.save();
      if (pt.draggable) {
        ctx.beginPath();
        ctx.arc(sx, sy, r + 5, 0, Math.PI * 2);
        ctx.fillStyle =
          dragIdx === idx || hoverIdx === idx
            ? 'rgba(99, 102, 241, 0.28)'
            : 'rgba(99, 102, 241, 0.12)';
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fillStyle = ac(pt.color);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = dark ? '#0f172a' : '#ffffff';
      ctx.stroke();

      if (pt.label) {
        drawBadge(pt.label, sx + r + 5, sy - 4 - BADGE_HEIGHT / 2, ac(pt.color), 'left', pal.pointLabel);
      }
      ctx.restore();
    });

    // Draggable 2D Handles (halo rings + active floating coordinate pill)
    draggableHandles.forEach((handle) => {
      const [sx, sy] = worldToScreen(handle.position);
      const isDragging = dragHandleId === handle.id;
      const isHovered = hoverHandleId === handle.id;
      const haloR = isDragging ? 17 : isHovered ? 15 : 12;
      const coreR = isDragging ? 6.5 : isHovered ? 5.5 : 4.5;
      const handleColor = ac(handle.color);

      ctx.save();
      // Subtle translucent halo ring
      ctx.beginPath();
      ctx.arc(sx, sy, haloR, 0, Math.PI * 2);
      ctx.fillStyle = handleColor;
      ctx.globalAlpha = isDragging ? 0.3 : isHovered ? 0.22 : 0.14;
      ctx.fill();

      ctx.globalAlpha = isDragging || isHovered ? 0.95 : 0.6;
      ctx.strokeStyle = handleColor;
      ctx.lineWidth = isDragging ? 2 : 1.5;
      ctx.stroke();

      // Inner handle dot
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(sx, sy, coreR, 0, Math.PI * 2);
      ctx.fillStyle = handleColor;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = dark ? '#090d16' : '#ffffff';
      ctx.stroke();

      if (handle.label && !isDragging) {
        drawBadge(handle.label, sx + haloR + 3, sy - 3 - BADGE_HEIGHT / 2, handleColor, 'left', pal.pointLabel);
      }

      // Floating coordinate pill while dragging
      if (isDragging) {
        const pillText = `(${fmtNum(handle.position[0], 2)}, ${fmtNum(
          handle.position[1],
          2
        )})`;
        ctx.font = '700 11px JetBrains Mono, ui-monospace, monospace';
        const m = ctx.measureText(pillText);
        const padX = BADGE_PAD_X;
        const boxW = m.width + padX * 2;
        const boxH = BADGE_HEIGHT + 2;
        const bx = Math.min(w - boxW - 8, Math.max(8, sx - boxW / 2));
        const by = Math.max(8, sy - haloR - boxH - 8);

        ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.94)' : 'rgba(255, 255, 255, 0.96)';
        ctx.strokeStyle = handleColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(bx, by, boxW, boxH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = dark ? handleColor : shadeColor(handleColor, 0.15);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pillText, bx + boxW / 2, by + boxH / 2);
      }

      ctx.restore();
    });
  }, [
    size,
    range,
    dark,
    faintStandardGrid,
    showUnitCircle,
    transformedUnitCircle,
    customGrids,
    polygons,
    polylines,
    axisLabels,
    vectors,
    lines,
    segments,
    points,
    draggableHandles,
    dragIdx,
    hoverIdx,
    dragHandleId,
    hoverHandleId,
    getScale,
    worldToScreen,
  ]);

  const findDraggableHandleAt = (sx: number, sy: number): string | null => {
    let bestId: string | null = null;
    let bestDist = 18; // 18px hit radius
    for (const h of draggableHandles) {
      const [px, py] = worldToScreen(h.position);
      const d = Math.hypot(sx - px, sy - py);
      if (d <= bestDist) {
        bestDist = d;
        bestId = h.id;
      }
    }
    return bestId;
  };

  const findDraggablePointAt = (sx: number, sy: number): number | null => {
    let bestIdx: number | null = null;
    let bestDist = 18;
    points.forEach((pt, idx) => {
      if (!pt.draggable) return;
      const [px, py] = worldToScreen(pt.pos);
      const d = Math.hypot(sx - px, sy - py);
      if (d <= bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    return bestIdx;
  };

  const screenToHandleWorld = (
    sx: number,
    sy: number,
    handle: DraggableHandle2D,
    fineMode: boolean
  ): Vec2 => {
    const s = getScale();
    const cx = size.width / 2;
    const cy = size.height / 2;
    let wx = (sx - cx) / s;
    let wy = (cy - sy) / s;

    if (handle.constrainRadius && handle.constrainRadius > 0) {
      const r = handle.constrainRadius;
      let deg = (Math.atan2(wy, wx) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      const degStep = fineMode ? 0.5 : 1;
      deg = Math.round(deg / degStep) * degStep;
      const rad = (deg * Math.PI) / 180;
      return [r * Math.cos(rad), r * Math.sin(rad)];
    }

    wx = Math.max(-range, Math.min(range, wx));
    wy = Math.max(-range, Math.min(range, wy));

    const step = fineMode ? 0.05 : handle.snap ?? 0.25;
    if (step > 0) {
      wx = Math.round(wx / step) * step;
      wy = Math.round(wy / step) * step;
    }
    return [Math.round(wx * 1000) / 1000, Math.round(wy * 1000) / 1000];
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    // 1. Check DraggableHandle2D first
    if (draggableHandles.length > 0) {
      const hitHandle = findDraggableHandleAt(sx, sy);
      if (hitHandle !== null) {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragHandleId(hitHandle);
        return;
      }
    }

    // 2. Fallback to draggable points
    if (onPointDrag) {
      const hit = findDraggablePointAt(sx, sy);
      if (hit !== null) {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragIdx(hit);
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    if (dragHandleId !== null) {
      const handle = draggableHandles.find((h) => h.id === dragHandleId);
      if (handle) {
        const nextPos = screenToHandleWorld(sx, sy, handle, e.shiftKey);
        handle.onDrag(nextPos);
      }
      return;
    }

    if (dragIdx !== null && onPointDrag) {
      const worldPos = screenToWorld(sx, sy);
      onPointDrag(dragIdx, worldPos);
      return;
    }

    // Hover hit-test
    const hHit =
      draggableHandles.length > 0 ? findDraggableHandleAt(sx, sy) : null;
    setHoverHandleId(hHit);
    if (hHit === null && onPointDrag) {
      setHoverIdx(findDraggablePointAt(sx, sy));
    } else {
      setHoverIdx(null);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragHandleId !== null || dragIdx !== null) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if not captured
      }
      setDragHandleId(null);
      setDragIdx(null);
    }
  };

  const isAnyDragging = dragHandleId !== null || dragIdx !== null;
  const isAnyHovering = hoverHandleId !== null || hoverIdx !== null;
  const hasInteractiveHandles =
    draggableHandles.length > 0 || points.some((p) => p.draggable);

  const cursorClass = isAnyDragging
    ? 'cursor-grabbing'
    : isAnyHovering
    ? 'cursor-grab'
    : 'cursor-default';

  return (
    <div
      ref={containerRef}
      style={className.includes('h-[') ? undefined : { height: `${height}px` }}
      className={`relative w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 shadow-inner ${className}`}
    >
      <canvas
        ref={canvasRef}
        style={{ width: `${size.width}px`, height: `${size.height}px` }}
        className={`block touch-none select-none ${cursorClass}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />

      {hasInteractiveHandles && (
        <div className="pointer-events-none absolute bottom-2 left-2.5 rounded-md bg-slate-900/75 px-2.5 py-1 text-[11px] text-slate-200 backdrop-blur-xs">
          {helperHint ?? 'Dragðu örvarodda með músinni · Shift fyrir fínstillingu'}
        </div>
      )}
    </div>
  );
};

export default Plane2D;
