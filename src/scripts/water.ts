import { clamp, damp, reducedMotion, whileVisible } from "./util";

const COLS = 150;
const ROWS = 44;
/** Same colour as `--sea`. */
const SEA = "#06171b";

/** A sheet of water: a real wave equation, so the pointer leaves rings and wakes behind it. */
export function startWater(section: HTMLElement): void {
  const canvas = section.querySelector<HTMLCanvasElement>("canvas")!;
  const context = canvas.getContext("2d");
  if (!context) return;
  let height = new Float32Array(COLS * ROWS);
  let before = new Float32Array(COLS * ROWS);
  let w = 0;
  let h = 0;
  let scale = 1;
  const layout = () => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    scale = Math.min(devicePixelRatio, 1.5);
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
  };
  const depth = (row: number) => (row / (ROWS - 1)) ** 2.1;
  const rowY = (row: number) => h * (0.03 + depth(row) * 0.93);
  const spread = (row: number) => 1.02 + depth(row) * 0.9;

  const poke = (x: number, y: number, force: number, size: number) => {
    const t = clamp((y / h - 0.03) / 0.93, 0, 1) ** (1 / 2.1);
    const row = t * (ROWS - 1);
    const col = ((x / w - 0.5) / spread(row) + 0.5) * (COLS - 1);
    for (let j = Math.max(1, Math.floor(row - size)); j <= Math.min(ROWS - 2, row + size); j++) {
      for (let i = Math.max(1, Math.floor(col - size * 1.6)); i <= Math.min(COLS - 2, col + size * 1.6); i++) {
        const d = ((i - col) / 1.6) ** 2 + (j - row) ** 2;
        height[j * COLS + i]! += force * Math.exp((-d * 2.2) / size);
      }
    }
  };
  const step = () => {
    for (let j = 1; j < ROWS - 1; j++) {
      for (let i = 1; i < COLS - 1; i++) {
        const k = j * COLS + i;
        const around = (height[k - 1]! + height[k + 1]!) * 0.29 + (height[k - COLS]! + height[k + COLS]!) * 0.21;
        before[k] = (2 * around - before[k]!) * 0.988;
      }
    }
    [height, before] = [before, height];
  };
  const paint = (time: number) => {
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, w, h);
    for (let j = 0; j < ROWS; j++) {
      const near = depth(j);
      const base = rowY(j);
      const lift = 4 + near * 44;
      const wide = spread(j);
      const crest = new Path2D();
      let energy = 0;
      for (let i = 0; i < COLS; i++) {
        const u = i / (COLS - 1);
        const swell = Math.sin(u * 7 + j * 0.42 + time * 0.8) * 0.34 + Math.sin(u * 17 - j * 0.7 - time * 1.1) * 0.15;
        const wave = height[j * COLS + i]!;
        energy += Math.abs(wave);
        const x = w * (0.5 + (u - 0.5) * wide);
        const y = base - (swell + wave) * lift;
        if (i === 0) crest.moveTo(x, y);
        else crest.lineTo(x, y);
      }
      const glint = clamp((energy / COLS) * 5, 0, 1);
      context.strokeStyle = `rgb(${120 + glint * 120} ${196 + glint * 30} ${196 + glint * 10} / ${Math.min(1, 0.42 + near * 0.45 + glint * 0.35) * Math.min(1, (j + 1) / 9)})`;
      context.lineWidth = 0.9 + near * 1.6;
      // The water under a near crest hides the lines behind it.
      const under = new Path2D(crest);
      under.lineTo(w * (0.5 + 0.5 * wide), base + lift * 1.6);
      under.lineTo(w * (0.5 - 0.5 * wide), base + lift * 1.6);
      context.fillStyle = SEA;
      context.fill(under);
      context.stroke(crest);

    }
  };
  new ResizeObserver(() => { layout(); if (reducedMotion()) paint(0); }).observe(canvas);
  layout();
  if (reducedMotion()) { paint(0); return; }

  const pointer = { x: 0, y: 0, lx: 0, ly: 0, speed: 0, inside: false };
  section.addEventListener("pointermove", (event) => {
    const box = canvas.getBoundingClientRect();
    pointer.x = event.clientX - box.left;
    pointer.y = event.clientY - box.top;
    if (!pointer.inside) { pointer.lx = pointer.x; pointer.ly = pointer.y; }
    pointer.inside = true;
  }, { passive: true });
  section.addEventListener("pointerleave", () => { pointer.inside = false; });
  section.addEventListener("pointerdown", (event) => {
    if ((event.target as Element).closest("a,button")) return;
    const box = canvas.getBoundingClientRect();
    const y = event.clientY - box.top;
    if (y > 0) poke(event.clientX - box.left, y, -2.6, 3.4);
  });

  let owed = 0;
  let nextDrop = 1.2;
  whileVisible(canvas, (dt, now) => {
    if (pointer.inside && pointer.y > 0) {
      const travelled = Math.hypot(pointer.x - pointer.lx, pointer.y - pointer.ly);
      pointer.speed = damp(pointer.speed, travelled / Math.max(dt, 0.004), 12, dt);
      if (travelled > 1) poke(pointer.x, pointer.y, -clamp(pointer.speed / 3700, 0.05, 0.5), 1.8);
      pointer.lx = pointer.x;
      pointer.ly = pointer.y;
    }
    nextDrop -= dt;
    if (nextDrop < 0) {
      nextDrop = 2.2 + Math.random() * 2.5;
      poke(w * (0.15 + Math.random() * 0.7), h * (0.25 + Math.random() * 0.6), -1.1, 2.4);
    }
    owed = Math.min(owed + dt * 75, 5);
    while (owed >= 1) { step(); owed -= 1; }
    paint(now / 1000);
  });
}
