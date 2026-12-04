import { useEffect, useRef, useState } from 'react';
import { Mat2, lerpMat2 } from '../math/linalg';

function matEq(a: Mat2, b: Mat2): boolean {
  return (
    a[0][0] === b[0][0] && a[0][1] === b[0][1] && a[1][0] === b[1][0] && a[1][1] === b[1][1]
  );
}

/**
 * Smoothly interpolates (entry-wise) from the currently displayed matrix to
 * `target` whenever the target changes. Returns the matrix to draw this frame.
 */
export function useAnimatedMat2(target: Mat2, durationMs = 550): Mat2 {
  const [current, setCurrent] = useState<Mat2>(target);
  const currentRef = useRef<Mat2>(target);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (matEq(currentRef.current, target)) return;
    const from = currentRef.current;
    const start = performance.now();
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const m = t >= 1 ? target : lerpMat2(from, target, eased);
      currentRef.current = m;
      setCurrent(m);
      rafRef.current = t < 1 ? requestAnimationFrame(tick) : null;
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target[0][0], target[0][1], target[1][0], target[1][1], durationMs]);

  return current;
}
