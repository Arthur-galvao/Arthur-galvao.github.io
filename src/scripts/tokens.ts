import { holeAt } from "./hole";
import { clamp, damp, reducedMotion, whileVisible } from "./util";

const TOTAL = 240;
const KEPT = 100;

interface Token {
  w: number; keep: boolean; order: number;
  x: number; y: number; vx: number; vy: number;
  homeX: number; homeY: number; tightX: number; tightY: number;
  state: "home" | "falling" | "gone"; delay: number; heat: number; size: number;
}

/** 240 marks stand for the base model's tokens. Compressing drops 140 of them into the black hole. */
export function startTokens(section: HTMLElement): void {
  const canvas = section.querySelector<HTMLCanvasElement>("canvas")!;
  const field = section.querySelector<HTMLElement>("[data-field]")!;
  const button = section.querySelector<HTMLButtonElement>("[data-compress]")!;
  const context = canvas.getContext("2d");
  if (!context) return;
  const calm = reducedMotion();

  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const tokens: Token[] = Array.from({ length: TOTAL }, (_, i) => ({
    w: 0.35 + random() ** 1.6, keep: Math.floor((i * KEPT) / TOTAL) !== Math.floor(((i - 1) * KEPT) / TOTAL),
    order: random(), x: 0, y: 0, vx: 0, vy: 0, homeX: 0, homeY: 0, tightX: 0, tightY: 0,
    state: "home", delay: 0, heat: 0, size: 1,
  }));
  let compressed = false;
  let unit = 40;
  let thick = 9;
  let scale = 1;
  let placed = false;
  let touched = false;

  const layout = () => {
    const outer = section.getBoundingClientRect();
    const box = field.getBoundingClientRect();
    scale = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(outer.width * scale);
    canvas.height = Math.round(outer.height * scale);
    const left = box.left - outer.left;
    const top = box.top - outer.top;
    const flow = (list: Token[], room: number, put: (token: Token, x: number, y: number) => void, write: boolean) => {
      let x = 0;
      let row = 0;
      const gap = thick * 0.75;
      for (const token of list) {
        const w = token.w * unit;
        if (x + w > room) { x = 0; row += 1; }
        if (write) put(token, left + x + w / 2, top + (row + 0.5) * thick * 1.95);
        x += w + gap;
      }
      return (row + 1) * thick * 1.95;
    };
    // Grow the marks until the full set fills the field.
    for (thick = 5; thick < 22; thick += 0.5) {
      unit = thick * 4.6;
      if (flow(tokens, box.width, () => {}, false) > box.height) break;
    }
    thick -= 0.5;
    unit = thick * 4.6;
    flow(tokens, box.width, (token, x, y) => { token.homeX = x; token.homeY = y; }, true);
    flow(tokens.filter((token) => token.keep), box.width * (outer.width < 900 ? 1 : 0.8), (token, x, y) => { token.tightX = x; token.tightY = y; }, true);
    if (!placed || calm) for (const token of tokens) snap(token);
    placed = true;
    if (calm) paint();
  };
  const snap = (token: Token) => {
    token.x = compressed && token.keep ? token.tightX : token.homeX;
    token.y = compressed && token.keep ? token.tightY : token.homeY;
    token.vx = token.vy = 0;
    token.state = compressed && !token.keep ? "gone" : "home";
    token.size = 1;
  };

  const paint = () => {
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.lineCap = "round";
    for (const token of tokens) {
      if (token.state === "gone") continue;
      const speed = Math.hypot(token.vx, token.vy);
      const half = Math.max(0.1, (token.w * unit - thick) / 2);
      const turn = token.state === "falling" ? clamp(speed / 500, 0, 1) : 0;
      // A falling mark turns towards its own motion, like something being stretched.
      const angle = turn * Math.atan2(token.vy, token.vx);
      const reach = half * (1 + turn * 0.8) * token.size;
      context.lineWidth = thick * (0.15 + 0.85 * token.size);
      const dx = Math.cos(angle) * reach;
      const dy = Math.sin(angle) * reach;
      const heat = token.heat;
      context.strokeStyle = `rgb(${243 - heat * 2} ${231 - heat * 92} ${216 - heat * 150} / ${(0.86 - heat * 0.1) * Math.min(1, token.size * 1.4)})`;
      context.beginPath();
      context.moveTo(token.x - dx, token.y - dy);
      context.lineTo(token.x + dx, token.y + dy);
      context.stroke();
    }
  };

  const set = (next: boolean) => {
    if (next === compressed) return;
    compressed = next;
    for (const name of ["a", "b"]) button.querySelector(`.swap__${name}`)!.setAttribute("aria-hidden", String((name === "b") !== next));
    section.dataset.state = next ? "tight" : "loose";
    const box = section.getBoundingClientRect();
    for (const token of tokens) {
      if (calm) { snap(token); continue; }
      if (token.keep) { token.delay = next ? 0.35 + token.order * 0.4 : token.order * 0.2; continue; }
      token.delay = token.order * 0.85;
      if (!next && token.state !== "home") {
        token.state = "gone";
        token.x = holeAt.x - box.left;
        token.y = holeAt.y - box.top;
      }
    }
    if (calm) paint();
  };
  button.addEventListener("click", () => { touched = true; set(!compressed); });

  const pointer = { x: -9999, y: -9999 };
  section.addEventListener("pointermove", (event) => {
    const box = section.getBoundingClientRect();
    pointer.x = event.clientX - box.left;
    pointer.y = event.clientY - box.top;
  }, { passive: true });
  section.addEventListener("pointerleave", () => { pointer.x = pointer.y = -9999; });

  new ResizeObserver(layout).observe(section);
  layout();
  if (calm) return;

  new IntersectionObserver(([entry], observer) => {
    if (!entry!.isIntersecting) return;
    observer.disconnect();
    setTimeout(() => { if (!touched) set(true); }, 900);
  }, { threshold: 0.75 }).observe(field);

  let swallowed = 0;
  whileVisible(section, (dt) => {
    const box = section.getBoundingClientRect();
    const sinkX = holeAt.x - box.left;
    const sinkY = holeAt.y - box.top;
    const reach = thick * 7;
    for (const token of tokens) {
      if (token.delay > 0) token.delay -= dt;
      const ready = token.delay <= 0;
      if (!token.keep && compressed && ready && token.state === "home") token.state = "falling";
      if (!token.keep && !compressed && ready && token.state !== "home") {
        const angle = token.order * 40;
        token.state = "home";
        token.vx = Math.cos(angle) * 900;
        token.vy = Math.sin(angle) * 900;
      }
      if (token.state === "gone") continue;
      if (token.state === "falling") {
        const dx = sinkX - token.x;
        const dy = sinkY - token.y;
        const far = Math.hypot(dx, dy) || 1;
        const pull = 2100 + 260000 / far;
        // The sideways push fades near the hole; a constant one would leave marks in orbit forever.
        const swirl = pull * 0.5 * Math.min(1, far / 520);
        token.vx += ((dx / far) * pull - (dy / far) * swirl) * dt;
        token.vy += ((dy / far) * pull + (dx / far) * swirl) * dt;
        token.size = Math.min(token.size, clamp((far - 20) / 260, 0, 1));
        const drag = Math.exp(-2.4 * dt);
        token.vx *= drag;
        token.vy *= drag;
        token.heat = damp(token.heat, 1, 5, dt);
        if (far < Math.max(26, Math.hypot(token.vx, token.vy) * dt * 1.5)) {
          token.state = "gone";
          swallowed += 1;
          if (swallowed % 28 === 1) dispatchEvent(new CustomEvent("hole:drop", { detail: 1.6 }));
        }
      } else {
        token.size = damp(token.size, 1, 6, dt);
        const tight = compressed && token.keep && ready;
        const held = token.keep && !ready;
        const toX = held ? token.x : tight ? token.tightX : token.homeX;
        const toY = held ? token.y : tight ? token.tightY : token.homeY;
        const dx = token.x - pointer.x;
        const dy = token.y - pointer.y;
        const near = Math.hypot(dx, dy) || 1;
        const push = near < reach ? (1 - near / reach) * 5200 : 0;
        token.vx += ((toX - token.x) * 130 + (dx / near) * push) * dt;
        token.vy += ((toY - token.y) * 130 + (dy / near) * push) * dt;
        const drag = Math.exp(-17 * dt);
        token.vx *= drag;
        token.vy *= drag;
        token.heat = damp(token.heat, clamp(push / 5200, 0, 1), 6, dt);
      }
      token.x += token.vx * dt;
      token.y += token.vy * dt;
    }
    paint();
  });
}
