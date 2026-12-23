export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };
/** Frame-rate independent easing towards a target: same feel at 60 and 240 Hz. */
export const damp = (from: number, to: number, speed: number, dt: number) => mix(from, to, 1 - Math.exp(-speed * dt));
export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Runs `frame` on every animation frame, but only while `element` is on screen; `left` runs when it goes away. */
export function whileVisible(element: Element, frame: (dt: number, now: number) => void, left?: () => void): void {
  let id = 0;
  let previous = 0;
  const tick = (now: number) => {
    id = requestAnimationFrame(tick);
    const dt = Math.min(now - previous, 50) / 1000;
    if (dt < 0.007) return;
    previous = now;
    frame(dt, now);
  };
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(id);
    if (entry!.isIntersecting) { previous = performance.now(); id = requestAnimationFrame(tick); } else left?.();
  }).observe(element);
}
