import React, { useMemo, useRef, useState, useEffect, useCallback } from 'react';
import { Canvas, useThree, ThreeEvent } from '@react-three/fiber';
import { OrbitControls, Line, Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  Vec3,
  add3,
  sub3,
  scale3,
  norm3,
  normalize3,
  projOntoVec3,
  fmtNum,
} from '../math/linalg';
import { MathTex } from './MathTex';
import {
  getGraphPalette,
  adaptGraphColor,
  adaptFillOpacity,
  planeBorderColor,
  tintedBadgeStyle,
} from '../utils/graphTheme';

/**
 * Compact badge sizing shared by every floating 3D label (subspaces, planes,
 * vectors, points, axes) — the eigenspace-label size: small enough not to
 * crowd the scene, large enough for subscripts and math symbols.
 */
const BADGE_BASE =
  'pointer-events-none select-none whitespace-nowrap rounded-md border shadow-sm text-[11px] px-1.5 py-0.5 leading-tight font-semibold';

/** Coloured badge (colour applied inline via `tintedBadgeStyle`). */
function badgeClass(dark: boolean): string {
  return `${BADGE_BASE} ${dark ? 'bg-slate-950/85 border-slate-700/80' : ''}`;
}

/**
 * Converts standard mathematical coordinates (x1, x2, x3) with x3 pointing vertically UP
 * into Three.js right-handed world coordinates (X=x2, Y=x3, Z=x1).
 * Because (2,3,1) is an even permutation of (1,2,3), all lengths, angles, dot products,
 * and right-handed cross products are preserved identically.
 */
export function mathToThree(v: Vec3): [number, number, number] {
  return [v[1], v[2], v[0]];
}

/**
 * Inverse of mathToThree: converts Three.js coordinates (X, Y, Z) back to math (x1, x2, x3).
 */
export function threeToMath(v: [number, number, number]): Vec3 {
  return [v[2], v[0], v[1]];
}

export interface Vector3DSpec {
  from?: Vec3;
  to: Vec3;
  color: string;
  texLabel?: string;
  dashed?: boolean;
  radius?: number;
  opacity?: number;
  /** Optional direct 3D tip dragging callback */
  onDrag?: (nextPos: Vec3) => void;
  /** Coordinate snap step (default 0.5; Shift overrides to 0.1) */
  dragSnap?: number;
  /** Coordinate clamping bound [-dragBounds, dragBounds] (default 4) */
  dragBounds?: number;
}

export interface Line3DSpec {
  dir: Vec3;
  through?: Vec3;
  span?: number;
  color: string;
  dashed?: boolean;
  lineWidth?: number;
  texLabel?: string;
}

export interface Plane3DSpec {
  u: Vec3;
  v: Vec3;
  origin?: Vec3;
  size?: number;
  color: string;
  opacity?: number;
  texLabel?: string;
}

export interface RightAngle3DSpec {
  vertex: Vec3;
  dirA: Vec3;
  dirB: Vec3;
  size?: number;
  color?: string;
}

export interface Point3DSpec {
  pos: Vec3;
  color: string;
  radius?: number;
  texLabel?: string;
}

export interface Segment3DSpec {
  from: Vec3;
  to: Vec3;
  color: string;
  dashed?: boolean;
  lineWidth?: number;
}

export interface Parallelepiped3DSpec {
  a1: Vec3;
  a2: Vec3;
  a3: Vec3;
  color: string;
  opacity?: number;
  edgeColor?: string;
}

export interface Sphere3DSpec {
  center: Vec3;
  radius: number;
  color: string;
  opacity?: number;
  texLabel?: string;
}

export interface Scene3DProps {
  dark?: boolean;
  height?: number;
  axisLength?: number;
  cameraPosition?: [number, number, number];
  vectors?: Vector3DSpec[];
  lines?: Line3DSpec[];
  planes?: Plane3DSpec[];
  spheres?: Sphere3DSpec[];
  rightAngles?: RightAngle3DSpec[];
  points?: Point3DSpec[];
  segments?: Segment3DSpec[];
  parallelepiped?: Parallelepiped3DSpec;
  className?: string;
}

interface DraggableVectorTip3DProps {
  tipMath: Vec3;
  color: string;
  dark: boolean;
  snap?: number;
  bounds?: number;
  onDrag: (nextPos: Vec3) => void;
  onDragStateChange: (dragging: boolean) => void;
}

const DraggableVectorTip3D: React.FC<DraggableVectorTip3DProps> = ({
  tipMath,
  color,
  dark,
  snap = 0.5,
  bounds = 4,
  onDrag,
  onDragStateChange,
}) => {
  const { camera, gl } = useThree();
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);

  const onDragRef = useRef(onDrag);
  onDragRef.current = onDrag;
  const onDragStateRef = useRef(onDragStateChange);
  onDragStateRef.current = onDragStateChange;

  const dragPlaneRef = useRef(new THREE.Plane());
  const raycasterRef = useRef(new THREE.Raycaster());
  const ndcRef = useRef(new THREE.Vector2());
  const hitPointRef = useRef(new THREE.Vector3());
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      if (cleanupRef.current) {
        cleanupRef.current();
        cleanupRef.current = null;
      }
      document.body.style.cursor = '';
    };
  }, []);

  const tipThree = mathToThree(tipMath);

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();

    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    const anchor = new THREE.Vector3(...tipThree);
    dragPlaneRef.current.setFromNormalAndCoplanarPoint(camDir, anchor);

    setDragging(true);
    onDragStateRef.current(true);
    document.body.style.cursor = 'grabbing';

    const handleMove = (ev: PointerEvent) => {
      const rect = gl.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      ndcRef.current.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      ndcRef.current.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;

      raycasterRef.current.setFromCamera(ndcRef.current, camera);
      const hit = raycasterRef.current.ray.intersectPlane(
        dragPlaneRef.current,
        hitPointRef.current
      );
      if (!hit) return;

      const mathRaw = threeToMath([hit.x, hit.y, hit.z]);
      const activeSnap = ev.shiftKey ? 0.1 : snap;
      const snapped: Vec3 = [0, 1, 2].map((i) => {
        const clamped = Math.max(-bounds, Math.min(bounds, mathRaw[i]));
        const val =
          activeSnap > 0 ? Math.round(clamped / activeSnap) * activeSnap : clamped;
        return Math.round(val * 1000) / 1000;
      }) as Vec3;

      onDragRef.current(snapped);
    };

    const stopDrag = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', stopDrag);
      window.removeEventListener('pointercancel', stopDrag);
      window.removeEventListener('blur', stopDrag);
      cleanupRef.current = null;
      setDragging(false);
      onDragStateRef.current(false);
      document.body.style.cursor = '';
    };

    cleanupRef.current = stopDrag;
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);
    window.addEventListener('blur', stopDrag);
  };

  const scaleFactor = dragging ? 1.35 : hovered ? 1.25 : 1;

  return (
    <group position={tipThree}>
      {/* Generous invisible hit sphere (radius = 0.35) */}
      <mesh
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          if (!dragging) document.body.style.cursor = 'grab';
        }}
        onPointerOut={() => {
          setHovered(false);
          if (!dragging) document.body.style.cursor = '';
        }}
        onPointerDown={handlePointerDown}
      >
        <sphereGeometry args={[0.35, 16, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Soft glowing translucent outer halo */}
      <mesh scale={scaleFactor}>
        <sphereGeometry args={[0.21, 18, 18]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={dragging ? 0.35 : hovered ? 0.28 : 0.15}
          depthWrite={false}
        />
      </mesh>

      {/* Visible inner handle sphere (radius = 0.14) */}
      <mesh scale={scaleFactor}>
        <sphereGeometry args={[0.14, 20, 20]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={dragging ? 0.65 : hovered ? 0.45 : 0.2}
          roughness={0.25}
        />
      </mesh>

      {/* Live coordinate badge while dragging */}
      {dragging && (
        <Html position={[0, 0.42, 0]} center distanceFactor={9} zIndexRange={[20, 0]}>
          <div
            className={`pointer-events-none select-none whitespace-nowrap rounded-md px-1.5 py-0.5 leading-tight font-mono text-[11px] font-bold shadow-md border ${
              dark
                ? 'bg-slate-950/95 border-slate-700'
                : 'bg-white/95 border-slate-300'
            }`}
            style={{ color }}
          >
            ({fmtNum(tipMath[0], 1)}, {fmtNum(tipMath[1], 1)}, {fmtNum(tipMath[2], 1)})
          </div>
        </Html>
      )}
    </group>
  );
};

const Arrow3D: React.FC<{
  spec: Vector3DSpec;
  dark: boolean;
  onDragStateChange: (dragging: boolean) => void;
}> = ({ spec, dark, onDragStateChange }) => {
  const from = spec.from ?? [0, 0, 0];
  const diff = sub3(spec.to, from);
  const length = norm3(diff);

  const geometryData = useMemo(() => {
    if (length < 1e-4) return null;
    const start = new THREE.Vector3(...mathToThree(from));
    const end = new THREE.Vector3(...mathToThree(spec.to));
    const dir = end.clone().sub(start).normalize();

    const headLength = Math.min(0.32, Math.max(0.16, length * 0.22));
    const headRadius = headLength * 0.36;
    const shaftLength = Math.max(0.001, length - headLength);
    const shaftRadius = spec.radius ?? 0.036;

    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir
    );

    const shaftMid = start
      .clone()
      .addScaledVector(dir, shaftLength * 0.5);
    const headMid = start
      .clone()
      .addScaledVector(dir, shaftLength + headLength * 0.5);
    const labelPos = end.clone().addScaledVector(dir, spec.onDrag ? 0.34 : 0.24);

    return {
      start,
      shaftEnd: start.clone().addScaledVector(dir, shaftLength),
      shaftLength,
      shaftRadius,
      headLength,
      headRadius,
      quat,
      shaftMid,
      headMid,
      labelPos,
    };
  }, [from, spec.to, length, spec.radius, spec.onDrag]);

  const opacity = spec.opacity ?? 1;
  const color = adaptGraphColor(spec.color, dark);

  return (
    <group>
      {geometryData && (
        <>
          {spec.dashed ? (
            <Line
              points={[
                [geometryData.start.x, geometryData.start.y, geometryData.start.z],
                [
                  geometryData.shaftEnd.x,
                  geometryData.shaftEnd.y,
                  geometryData.shaftEnd.z,
                ],
              ]}
              color={color}
              lineWidth={dark ? 2.5 : 3.2}
              dashed
              dashSize={0.16}
              gapSize={0.1}
            />
          ) : (
            <mesh
              position={geometryData.shaftMid}
              quaternion={geometryData.quat}
            >
              <cylinderGeometry
                args={[
                  geometryData.shaftRadius,
                  geometryData.shaftRadius,
                  geometryData.shaftLength,
                  16,
                ]}
              />
              <meshStandardMaterial
                color={color}
                transparent={opacity < 1}
                opacity={opacity}
                roughness={0.35}
              />
            </mesh>
          )}

          <mesh position={geometryData.headMid} quaternion={geometryData.quat}>
            <coneGeometry
              args={[geometryData.headRadius, geometryData.headLength, 20]}
            />
            <meshStandardMaterial
              color={color}
              transparent={opacity < 1}
              opacity={opacity}
              roughness={0.3}
            />
          </mesh>

          {spec.texLabel && (
            <Html
              position={geometryData.labelPos}
              center
              distanceFactor={9}
              zIndexRange={[10, 0]}
            >
              <div
                className={badgeClass(dark)}
                style={tintedBadgeStyle(spec.color, dark)}
              >
                <MathTex tex={spec.texLabel} />
              </div>
            </Html>
          )}
        </>
      )}

      {spec.onDrag && (
        <DraggableVectorTip3D
          tipMath={spec.to}
          color={color}
          dark={dark}
          snap={spec.dragSnap}
          bounds={spec.dragBounds}
          onDrag={spec.onDrag}
          onDragStateChange={onDragStateChange}
        />
      )}
    </group>
  );
};

const SubspacePlane3D: React.FC<{ spec: Plane3DSpec; dark: boolean }> = ({
  spec,
  dark,
}) => {
  const origin = spec.origin ?? [0, 0, 0];
  const size = spec.size ?? 3.4;
  const rawOpacity = spec.opacity ?? 0.24;
  // Light mode: richer fill (0.26–0.34) + crisp dark wireframe outline
  const opacity = adaptFillOpacity(rawOpacity, dark);
  const color = adaptGraphColor(spec.color, dark);
  const borderColor = planeBorderColor(spec.color, dark);

  const planeData = useMemo(() => {
    const u1 = normalize3(spec.u);
    const vOrth = sub3(spec.v, projOntoVec3(spec.v, u1));
    const u2 = normalize3(vOrth);
    if (norm3(u1) < 1e-5 || norm3(u2) < 1e-5) return null;

    const pt = (s: number, t: number) =>
      mathToThree(add3(origin, add3(scale3(u1, s), scale3(u2, t))));

    const c0 = pt(-size, -size);
    const c1 = pt(size, -size);
    const c2 = pt(size, size);
    const c3 = pt(-size, size);

    const geom = new THREE.BufferGeometry();
    const vertices = new Float32Array([
      ...c0,
      ...c1,
      ...c2,
      ...c0,
      ...c2,
      ...c3,
    ]);
    geom.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    geom.computeVertexNormals();

    // Subtle internal grid lines on the plane
    const gridLines: Array<[[number, number, number], [number, number, number]]> =
      [];
    const step = 1;
    for (let k = -Math.floor(size); k <= Math.floor(size); k += step) {
      gridLines.push([pt(k, -size), pt(k, size)]);
      gridLines.push([pt(-size, k), pt(size, k)]);
    }

    const border: Array<[number, number, number]> = [c0, c1, c2, c3, c0];
    const labelPos = pt(size * 0.78, size * 0.78);

    return { geom, gridLines, border, labelPos };
  }, [spec.u, spec.v, origin, size]);

  if (!planeData) return null;

  return (
    <group>
      <mesh geometry={planeData.geom}>
        <meshStandardMaterial
          color={color}
          transparent
          opacity={opacity}
          side={THREE.DoubleSide}
          depthWrite={false}
          roughness={0.5}
        />
      </mesh>

      {planeData.gridLines.map((seg, i) => (
        <Line
          key={i}
          points={seg}
          color={dark ? color : borderColor}
          lineWidth={1}
          transparent
          opacity={dark ? opacity * 1.4 : 0.32}
        />
      ))}

      <Line
        points={planeData.border}
        color={borderColor}
        lineWidth={dark ? 1.8 : 2.6}
        transparent
        opacity={dark ? Math.min(0.85, opacity * 2.4) : 0.95}
      />

      {spec.texLabel && (
        <Html
          position={planeData.labelPos}
          center
          distanceFactor={10}
          zIndexRange={[10, 0]}
        >
          <div
            className={badgeClass(dark)}
            style={tintedBadgeStyle(spec.color, dark)}
          >
            <MathTex tex={spec.texLabel} />
          </div>
        </Html>
      )}
    </group>
  );
};

const RightAngleMarker3D: React.FC<{ spec: RightAngle3DSpec; dark: boolean }> = ({
  spec,
  dark,
}) => {
  const size = spec.size ?? 0.34;
  const color = adaptGraphColor(spec.color ?? '#fbbf24', dark);

  const markerData = useMemo(() => {
    if (norm3(spec.dirA) < 1e-3 || norm3(spec.dirB) < 1e-3) return null;
    const a = normalize3(spec.dirA);
    const b = normalize3(spec.dirB);

    const p0 = mathToThree(spec.vertex);
    const pA = mathToThree(add3(spec.vertex, scale3(a, size)));
    const pAB = mathToThree(
      add3(spec.vertex, add3(scale3(a, size), scale3(b, size)))
    );
    const pB = mathToThree(add3(spec.vertex, scale3(b, size)));

    const geom = new THREE.BufferGeometry();
    const vertices = new Float32Array([
      ...p0,
      ...pA,
      ...pAB,
      ...p0,
      ...pAB,
      ...pB,
    ]);
    geom.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    geom.computeVertexNormals();

    return {
      outline: [pA, pAB, pB] as Array<[number, number, number]>,
      geom,
    };
  }, [spec.vertex, spec.dirA, spec.dirB, size]);

  if (!markerData) return null;

  return (
    <group>
      <mesh geometry={markerData.geom}>
        <meshBasicMaterial
          color={color}
          transparent
          opacity={dark ? 0.28 : 0.34}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <Line points={markerData.outline} color={color} lineWidth={dark ? 2.2 : 2.6} />
    </group>
  );
};

const InfiniteLine3D: React.FC<{ spec: Line3DSpec; dark: boolean }> = ({
  spec,
  dark,
}) => {
  const span = spec.span ?? 4.2;
  const base = spec.through ?? [0, 0, 0];
  const u = normalize3(spec.dir);
  if (norm3(u) < 1e-5) return null;

  const p1 = mathToThree(sub3(base, scale3(u, span)));
  const p2 = mathToThree(add3(base, scale3(u, span)));
  const labelPos = mathToThree(add3(base, scale3(u, span * 0.82)));

  return (
    <group>
      <Line
        points={[p1, p2]}
        color={adaptGraphColor(spec.color, dark)}
        lineWidth={
          (spec.lineWidth ?? 2.6) +
          (dark ? 0 : spec.dashed ? getGraphPalette(false).dashedWidthBoost : 0.3)
        }
        dashed={spec.dashed}
        dashSize={0.18}
        gapSize={0.1}
      />
      {spec.texLabel && (
        <Html
          position={labelPos}
          center
          distanceFactor={10}
          zIndexRange={[10, 0]}
        >
          <div
            className={badgeClass(dark)}
            style={tintedBadgeStyle(spec.color, dark)}
          >
            <MathTex tex={spec.texLabel} />
          </div>
        </Html>
      )}
    </group>
  );
};

const CoordinateAxes3D: React.FC<{ axisLength: number; dark: boolean }> = ({
  axisLength,
  dark,
}) => {
  const palette = getGraphPalette(dark);
  // Dark mode keeps its original muted slate axes; light mode uses deep slate-800.
  const axisColor = dark ? '#64748b' : palette.axis;
  const axisWidth = palette.axisWidth3D;
  const labelClass = palette.neutralBadgeClass;

  /** Small cone arrowhead at the positive end of an axis (light mode only). */
  const axisArrow = (dir: Vec3) => {
    const pos = mathToThree(scale3(dir, axisLength));
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(...mathToThree(dir))
    );
    return (
      <mesh position={pos} quaternion={quat}>
        <coneGeometry args={[0.07, 0.24, 16]} />
        <meshBasicMaterial color={axisColor} />
      </mesh>
    );
  };

  // Ground grid on x1-x2 plane (Three.js X-Z plane, Y=0)
  const gridLines = useMemo(() => {
    const segs: Array<[[number, number, number], [number, number, number]]> = [];
    const r = Math.floor(axisLength);
    for (let i = -r; i <= r; i++) {
      if (i === 0) continue;
      segs.push([
        [i, 0, -r],
        [i, 0, r],
      ]);
      segs.push([
        [-r, 0, i],
        [r, 0, i],
      ]);
    }
    return segs;
  }, [axisLength]);

  return (
    <group>
      {gridLines.map((seg, idx) => (
        <Line
          key={idx}
          points={seg}
          color={palette.grid3D}
          lineWidth={1}
        />
      ))}

      {/* x1 axis */}
      <Line
        points={[mathToThree([-axisLength, 0, 0]), mathToThree([axisLength, 0, 0])]}
        color={axisColor}
        lineWidth={axisWidth}
      />
      {palette.axisArrows && axisArrow([1, 0, 0])}
      <Html position={mathToThree([axisLength + 0.3, 0, 0])} center distanceFactor={10}>
        <span className={`${BADGE_BASE} ${labelClass}`}>
          <MathTex tex="x_1" />
        </span>
      </Html>

      {/* x2 axis */}
      <Line
        points={[mathToThree([0, -axisLength, 0]), mathToThree([0, axisLength, 0])]}
        color={axisColor}
        lineWidth={axisWidth}
      />
      {palette.axisArrows && axisArrow([0, 1, 0])}
      <Html position={mathToThree([0, axisLength + 0.3, 0])} center distanceFactor={10}>
        <span className={`${BADGE_BASE} ${labelClass}`}>
          <MathTex tex="x_2" />
        </span>
      </Html>

      {/* x3 axis (vertical) */}
      <Line
        points={[mathToThree([0, 0, -axisLength]), mathToThree([0, 0, axisLength])]}
        color={axisColor}
        lineWidth={axisWidth}
      />
      {palette.axisArrows && axisArrow([0, 0, 1])}
      <Html position={mathToThree([0, 0, axisLength + 0.3])} center distanceFactor={10}>
        <span className={`${BADGE_BASE} ${labelClass}`}>
          <MathTex tex="x_3" />
        </span>
      </Html>
    </group>
  );
};

const PointMarker3D: React.FC<{ spec: Point3DSpec; dark: boolean }> = ({
  spec,
  dark,
}) => {
  const pos = mathToThree(spec.pos);
  const r = spec.radius ?? 0.09;
  const labelPos: [number, number, number] = [pos[0], pos[1] + r + 0.22, pos[2]];

  return (
    <group>
      <mesh position={pos}>
        <sphereGeometry args={[r, 20, 20]} />
        <meshStandardMaterial color={adaptGraphColor(spec.color, dark)} roughness={0.25} />
      </mesh>
      {spec.texLabel && (
        <Html position={labelPos} center distanceFactor={10} zIndexRange={[10, 0]}>
          <div
            className={badgeClass(dark)}
            style={tintedBadgeStyle(spec.color, dark)}
          >
            <MathTex tex={spec.texLabel} />
          </div>
        </Html>
      )}
    </group>
  );
};

const ParallelepipedMesh3D: React.FC<{ spec: Parallelepiped3DSpec; dark: boolean }> = ({
  spec,
  dark,
}) => {
  const { geom, edges } = useMemo(() => {
    const o: Vec3 = [0, 0, 0];
    const v1 = spec.a1;
    const v2 = spec.a2;
    const v3 = spec.a3;
    const v12 = add3(v1, v2);
    const v13 = add3(v1, v3);
    const v23 = add3(v2, v3);
    const v123 = add3(v12, v3);

    const p000 = mathToThree(o);
    const p100 = mathToThree(v1);
    const p010 = mathToThree(v2);
    const p001 = mathToThree(v3);
    const p110 = mathToThree(v12);
    const p101 = mathToThree(v13);
    const p011 = mathToThree(v23);
    const p111 = mathToThree(v123);

    // 6 faces (2 triangles each)
    const tris: Array<[number, number, number]> = [
      // Bottom (o, v1, v12, v2)
      p000, p100, p110, p000, p110, p010,
      // Top (v3, v13, v123, v23)
      p001, p101, p111, p001, p111, p011,
      // Front-1 (o, v1, v13, v3)
      p000, p100, p101, p000, p101, p001,
      // Back-1 (v2, v12, v123, v23)
      p010, p110, p111, p010, p111, p011,
      // Side-1 (o, v2, v23, v3)
      p000, p010, p011, p000, p011, p001,
      // Side-2 (v1, v12, v123, v13)
      p100, p110, p111, p100, p111, p101,
    ];

    const flat = new Float32Array(tris.length * 3);
    tris.forEach((pt, idx) => {
      flat[idx * 3] = pt[0];
      flat[idx * 3 + 1] = pt[1];
      flat[idx * 3 + 2] = pt[2];
    });

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(flat, 3));
    g.computeVertexNormals();

    const edgeList: Array<[[number, number, number], [number, number, number]]> = [
      [p000, p100],
      [p000, p010],
      [p000, p001],
      [p100, p110],
      [p100, p101],
      [p010, p110],
      [p010, p011],
      [p001, p101],
      [p001, p011],
      [p110, p111],
      [p101, p111],
      [p011, p111],
    ];

    return { geom: g, edges: edgeList };
  }, [spec.a1, spec.a2, spec.a3]);

  const opacity = adaptFillOpacity(spec.opacity ?? 0.22, dark);
  const color = adaptGraphColor(spec.color, dark);
  const edgeCol = spec.edgeColor
    ? adaptGraphColor(spec.edgeColor, dark)
    : planeBorderColor(spec.color, dark);

  return (
    <group>
      <mesh geometry={geom}>
        <meshStandardMaterial
          color={color}
          transparent
          opacity={opacity}
          side={THREE.DoubleSide}
          depthWrite={false}
          roughness={0.45}
        />
      </mesh>
      {edges.map((seg, i) => (
        <Line key={i} points={seg} color={edgeCol} lineWidth={dark ? 1.8 : 2.4} />
      ))}
    </group>
  );
};

const TranslucentSphere3D: React.FC<{ spec: Sphere3DSpec; dark: boolean }> = ({
  spec,
  dark,
}) => {
  const { equatorPts, meridianPts } = useMemo(() => {
    const eq: Array<[number, number, number]> = [];
    const mer: Array<[number, number, number]> = [];
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      eq.push([Math.cos(a) * spec.radius, 0, Math.sin(a) * spec.radius]);
      mer.push([Math.cos(a) * spec.radius, Math.sin(a) * spec.radius, 0]);
    }
    return { equatorPts: eq, meridianPts: mer };
  }, [spec.radius]);

  const fillColor = adaptGraphColor(spec.color, dark, 'fill');
  const ringColor = planeBorderColor(spec.color, dark);
  const opacity = adaptFillOpacity(spec.opacity ?? 0.18, dark);
  const centerPos = mathToThree(spec.center);

  return (
    <group position={centerPos}>
      <mesh>
        <sphereGeometry args={[spec.radius, 28, 28]} />
        <meshStandardMaterial
          color={fillColor}
          transparent
          opacity={opacity}
          depthWrite={false}
          side={THREE.DoubleSide}
          roughness={0.45}
        />
      </mesh>
      <Line points={equatorPts} color={ringColor} lineWidth={dark ? 1.4 : 1.9} />
      <Line points={meridianPts} color={ringColor} lineWidth={dark ? 1.4 : 1.9} />
      {spec.texLabel && (
        <Html
          position={[0, spec.radius + 0.28, 0]}
          center
          distanceFactor={10}
          zIndexRange={[10, 0]}
        >
          <div className={badgeClass(dark)} style={tintedBadgeStyle(spec.color, dark)}>
            <MathTex tex={spec.texLabel} />
          </div>
        </Html>
      )}
    </group>
  );
};

export const Scene3D: React.FC<Scene3DProps> = ({
  dark = true,
  height = 440,
  axisLength = 4,
  cameraPosition = [5.8, 4.4, 5.8],
  vectors = [],
  lines = [],
  planes = [],
  spheres = [],
  rightAngles = [],
  points = [],
  segments = [],
  parallelepiped,
  className = '',
}) => {
  const controlsRef = useRef<React.ElementRef<typeof OrbitControls>>(null);
  const [isDraggingTip, setIsDraggingTip] = useState(false);

  const handleDragStateChange = useCallback((dragging: boolean) => {
    if (controlsRef.current) {
      controlsRef.current.enabled = !dragging;
    }
    setIsDraggingTip(dragging);
  }, []);

  const hasDraggable = vectors.some((v) => Boolean(v.onDrag));
  const palette = getGraphPalette(dark);

  return (
    <div
      style={className.includes('h-[') ? undefined : { height: `${height}px` }}
      className={`relative w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 shadow-inner ${
        palette.backgroundClass
      } ${className}`}
    >
      <Canvas
        camera={{ position: cameraPosition, fov: 42, near: 0.1, far: 100 }}
        dpr={[1, 2]}
      >
        <ambientLight intensity={0.85} />
        <directionalLight position={[8, 12, 6]} intensity={0.95} />
        <directionalLight position={[-6, -4, -6]} intensity={0.35} />

        <CoordinateAxes3D axisLength={axisLength} dark={dark} />

        {parallelepiped && <ParallelepipedMesh3D spec={parallelepiped} dark={dark} />}

        {planes.map((pl, idx) => (
          <SubspacePlane3D key={idx} spec={pl} dark={dark} />
        ))}

        {spheres.map((sp, idx) => (
          <TranslucentSphere3D key={idx} spec={sp} dark={dark} />
        ))}

        {lines.map((ln, idx) => (
          <InfiniteLine3D key={idx} spec={ln} dark={dark} />
        ))}

        {segments.map((seg, idx) => (
          <Line
            key={idx}
            points={[mathToThree(seg.from), mathToThree(seg.to)]}
            color={adaptGraphColor(seg.color, dark)}
            lineWidth={
              (seg.lineWidth ?? 2) +
              (dark ? 0 : seg.dashed ? palette.dashedWidthBoost : 0.4)
            }
            dashed={seg.dashed}
            dashSize={0.16}
            gapSize={0.1}
          />
        ))}

        {rightAngles.map((ra, idx) => (
          <RightAngleMarker3D key={idx} spec={ra} dark={dark} />
        ))}

        {points.map((pt, idx) => (
          <PointMarker3D key={idx} spec={pt} dark={dark} />
        ))}

        {vectors.map((vec, idx) => (
          <Arrow3D
            key={idx}
            spec={vec}
            dark={dark}
            onDragStateChange={handleDragStateChange}
          />
        ))}

        <OrbitControls
          ref={controlsRef}
          enabled={!isDraggingTip}
          enablePan={false}
          minDistance={3}
          maxDistance={18}
          dampingFactor={0.08}
          enableDamping
        />
      </Canvas>

      <div className="pointer-events-none absolute bottom-2 left-2.5 rounded-md bg-slate-900/75 px-2.5 py-1 text-[11px] text-slate-200 backdrop-blur-xs">
        {hasDraggable
          ? 'Dragðu örvarodda með músinni · Skrunaðu til að þysja'
          : 'Dragðu til að snúa 3D rúminu · Skrunaðu til að þysja'}
      </div>
    </div>
  );
};

export default Scene3D;
