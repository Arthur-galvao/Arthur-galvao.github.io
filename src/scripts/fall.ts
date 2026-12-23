import { clamp } from "./util";

export interface Fall { x: number; y: number; a: number; b: number; d: number; size: number }

/**
 * One body on its way into the hole. `x`, `y` is where it rests, measured from the hole, and `e` is how far
 * it has fallen (0 rest, 1 gone). It spirals in and gets stretched along its own path, thinner as it goes.
 * The result is a symmetric 2x2 matrix (a b / b d) plus the new offset from the hole.
 */
export function fall(x: number, y: number, e: number, swirl: number, out: Fall): Fall {
  const t = clamp(e, 0, 1);
  const left = 1 - t * t * (1.6 - 0.6 * t);
  const turn = swirl * t * t;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  out.x = (x * cos - y * sin) * left;
  out.y = (x * sin + y * cos) * left;
  // Direction of travel: inwards, leaning into the turn.
  const heading = Math.atan2(-out.y, -out.x) - Math.sign(swirl) * 0.45 * (1 - t);
  const size = Math.pow(left, 0.62);
  const pull = Math.sin(Math.PI * Math.min(1, t * 1.08)) ** 1.3;
  const long = size * (1 + 2.4 * pull);
  const thin = size * (1 - 0.62 * pull);
  const c = Math.cos(heading);
  const s = Math.sin(heading);
  out.a = c * c * long + s * s * thin;
  out.b = c * s * (long - thin);
  out.d = s * s * long + c * c * thin;
  out.size = size;
  return out;
}

/** How far a pinned section has been scrolled: 0 when it sticks, 1 when it lets go. Not clamped. */
export const pinned = (section: HTMLElement): number => {
  const box = section.getBoundingClientRect();
  return -box.top / Math.max(1, box.height - innerHeight);
};
