export const TAU = Math.PI * 2;
export const TS = 48;
export const MW = 30;
export const MH = 22;
export const WORLD_W = MW * TS;
export const WORLD_H = MH * TS;

export const clamp = (v        , a        , b        )         => (v < a ? a : v > b ? b : v);
export const lerp = (a        , b        , t        )         => a + (b - a) * t;
export const rnd = (a        , b        )         => a + Math.random() * (b - a);
export const dist2 = (ax        , ay        , bx        , by        )         => {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
};

export function lerpAng(a        , b        , t        )         {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return a + d * t;
}

export function roman(n        )         {
  const t                     = [
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let s = '';
  for (const [v, r] of t) {
    while (n >= v) {
      s += r;
      n -= v;
    }
  }
  return s || 'I';
}

export function sRand(i        , j        )         {
  let n = i * 374761393 + j * 668265263;
  n = (n ^ (n >> 13)) * 1274126177;
  return (((n ^ (n >> 16)) >>> 0) % 1000) / 1000;
}
