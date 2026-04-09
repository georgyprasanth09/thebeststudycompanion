/**
 * progress-color.ts
 *
 * Maps a completion percentage (0-100+) to a smooth, perceptually-uniform colour.
 */

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.min(Math.max(t, 0), 1);
}

function hslToHex(h: number, s: number, l: number): string {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);
  const f = (n: number) =>
    lNorm - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0");
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

const CONTROL_POINTS: [number, number, number, number][] = [
  [0, 0, 82, 48],
  [25, 22, 85, 50],
  [50, 46, 80, 52],
  [75, 112, 72, 44],
  [100, 148, 68, 40],
  [125, 162, 65, 38],
];

export function progressColor(percent: number): string {
  const p = Math.max(0, percent);

  let lower = CONTROL_POINTS[0];
  let upper = CONTROL_POINTS[CONTROL_POINTS.length - 1];

  for (let i = 0; i < CONTROL_POINTS.length - 1; i++) {
    if (p >= CONTROL_POINTS[i][0] && p <= CONTROL_POINTS[i + 1][0]) {
      lower = CONTROL_POINTS[i];
      upper = CONTROL_POINTS[i + 1];
      break;
    }
  }

  if (p > CONTROL_POINTS[CONTROL_POINTS.length - 1][0]) {
    lower = CONTROL_POINTS[CONTROL_POINTS.length - 2];
    upper = CONTROL_POINTS[CONTROL_POINTS.length - 1];
  }

  const t = lower[0] === upper[0] ? 1 : (p - lower[0]) / (upper[0] - lower[0]);
  const h = lerp(lower[1], upper[1], t);
  const s = lerp(lower[2], upper[2], t);
  const l = lerp(lower[3], upper[3], t);

  return hslToHex(h, s, l);
}
