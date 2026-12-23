import { fall, pinned, type Fall } from "./fall";
import { drive, holeAt } from "./hole";
import { clamp, damp, mix, smooth, whileVisible } from "./util";

interface Word { text: string; w: number; x: number; y: number; order: number; turn: number; u: number; v: number }
/** `cool` and `hot` hold every word drawn once in each colour: moving a picture is far cheaper than moving type. */
interface Block { words: Word[]; size: number; weight: number; row: number; cool: HTMLCanvasElement; hot: HTMLCanvasElement }
interface Trace { base: { tokens: number; text: string }; ours: { tokens: number; text: string } }

const FACE = '"Archivo Variable", system-ui, sans-serif';
/** Scroll marks of the scene: the long text goes in, the hole shuts, the short one comes out. */
const IN = [0.06, 0.54] as const;
const OUT = [0.56, 0.8] as const;
const DONE = 0.82;

/** The real reasoning of the base model is swallowed word by word; the compressed one is thrown back out. */
export function startCot(section: HTMLElement): void {
  const pin = section.querySelector<HTMLElement>("[data-pin]")!;
  const canvas = section.querySelector<HTMLCanvasElement>("[data-ink]")!;
  const field = section.querySelector<HTMLElement>("[data-field]")!;
  const foot = section.querySelector<HTMLElement>("[data-foot]")!;
  const count = section.querySelector<HTMLElement>("[data-count]")!;
  const button = section.querySelector<HTMLButtonElement>("[data-compress]")!;
  const picks = [...section.querySelectorAll<HTMLButtonElement>("[data-pick]")];
  const traces = JSON.parse(section.querySelector("[data-traces]")!.textContent!) as Trace[];
  const context = canvas.getContext("2d");
  if (!context) return;
  const number = new Intl.NumberFormat(document.documentElement.lang);

  let chosen = 0;
  let base: Block | null = null;
  let ours: Block | null = null;
  let origin = { x: 0, y: 0 };
  let scale = 1;
  let shown = clamp(pinned(section), 0, 1);
  let dirty = true;
  let shut = false;
  let sink = { x: 0, y: 0 };

  /** Largest type that lets the whole text fit the box. */
  const set = (text: string, width: number, height: number, max: number, weight: number, leading: number): Block => {
    let seed = text.length;
    const random = () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };
    context.font = `${weight} 100px ${FACE}`;
    const parts = text.split(/\s+/).filter(Boolean).map((part) => ({ part, wide: context.measureText(part).width / 100 }));
    const space = context.measureText(" ").width / 100;
    const flow = (size: number, words?: Word[]) => {
      let x = 0;
      let row = 0;
      for (const { part, wide } of parts) {
        const w = wide * size;
        if (x > 0 && x + w > width) { x = 0; row += 1; }
        words?.push({ text: part, w, x: x + w / 2, y: (row + 0.5) * size * leading, order: 0, turn: 0.75 + random() * 0.9, u: 0, v: 0 });
        x += w + space * size;
      }
      return (row + 1) * size * leading;
    };
    let size = max;
    while (size > 6 && flow(size) > height) size -= 0.25;
    const words: Word[] = [];
    flow(size, words);
    // A short phone cannot hold the longest one at a legible size: end on an ellipsis, the full text sits below.
    const fits = words.findIndex((word) => word.y + 0.5 * size * leading > height + 1);
    if (fits > 0) {
      words.length = fits;
      const last = words[fits - 1]!;
      last.text = "…";
      last.x -= last.w / 2;
      last.w = context.measureText("…").width / 100 * size;
      last.x += last.w / 2;
    }
    words.forEach((word, i) => {
      // The side facing the hole goes first; a bit of chance keeps the edge ragged.
      word.order = max < 20 ? (1 - word.x / width) * 0.62 + random() * 0.38 : i / words.length;
    });
    const row = Math.ceil(size * 1.5 * scale);
    const wide = 2048;
    let u = 0;
    let v = 0;
    for (const word of words) {
      const w = Math.ceil(word.w * scale) + 6;
      if (u + w > wide) { u = 0; v += row; }
      word.u = u;
      word.v = v;
      u += w;
    }
    const sheet = (colour: string) => {
      const page = document.createElement("canvas");
      page.width = wide;
      page.height = v + row;
      const ink = page.getContext("2d")!;
      ink.font = `${weight} ${size * scale}px ${FACE}`;
      ink.textBaseline = "middle";
      ink.fillStyle = colour;
      for (const word of words) ink.fillText(word.text, word.u + 3, word.v + row / 2);
      return page;
    };
    return { words, size, weight, row, cool: sheet("rgb(243 231 216)"), hot: sheet("rgb(255 161 88)") };
  };

  const layout = () => {
    const outer = pin.getBoundingClientRect();
    const box = field.getBoundingClientRect();
    origin = { x: box.left - outer.left, y: box.top - outer.top };
    const trace = traces[chosen]!;
    const room = outer.bottom - foot.offsetHeight - parseFloat(getComputedStyle(pin).paddingBottom) - box.top - 24;
    scale = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(outer.width * scale);
    canvas.height = Math.round(outer.height * scale);
    base = set(trace.base.text, box.width, box.height, 18, 430, 1.42);
    ours = set(trace.ours.text, box.width, Math.min(box.height, Math.max(90, room)), outer.width < 900 ? 20 : 30, 520, 1.34);
    dirty = true;
  };

  const pointer = { x: -9999, y: -9999, lens: 0 };
  pin.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const box = pin.getBoundingClientRect();
    pointer.x = event.clientX - box.left;
    pointer.y = event.clientY - box.top;
    dirty = true;
  }, { passive: true });
  pin.addEventListener("pointerleave", () => { pointer.x = pointer.y = -9999; dirty = true; });

  const spot: Fall = { x: 0, y: 0, a: 1, b: 0, d: 1, size: 1 };
  const write = (block: Block, sinkX: number, sinkY: number, fallen: (word: Word) => number, swirl: number) => {
    context.font = `${block.weight} ${block.size}px ${FACE}`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    for (const word of block.words) {
      const e = fallen(word);
      if (e >= 0.985) continue;
      let x = origin.x + word.x;
      let y = origin.y + word.y;
      if (e <= 0) {
        // Resting words bend away from the pointer, like the light around it.
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const far = dx * dx + dy * dy;
        const push = far < 40000 ? 1500 / (far / 34 + 60) : 0;
        const long = Math.sqrt(far) || 1;
        x += (dx / long) * push;
        y += (dy / long) * push;
        const near = clamp(push / 16, 0, 1);
        context.setTransform(scale, 0, 0, scale, x * scale, y * scale);
        context.fillStyle = near > 0.05 ? `rgb(${243 + near * 12} ${231 - near * 60} ${216 - near * 110})` : "rgb(243 231 216)";
        context.fillText(word.text, 0, 0);
      } else {
        fall(x - sinkX, y - sinkY, e, swirl * word.turn, spot);
        const heat = clamp(e * 2.2, 0, 1);
        context.setTransform(spot.a * scale, spot.b * scale, spot.b * scale, spot.d * scale, (sinkX + spot.x) * scale, (sinkY + spot.y) * scale);
        const w = Math.ceil(word.w * scale) + 6;
        const fade = clamp((1 - e) * 5, 0, 1);
        const place = (sheet: HTMLCanvasElement) =>
          context.drawImage(sheet, word.u, word.v, w, block.row, -w / 2 / scale, -block.row / 2 / scale, w / scale, block.row / scale);
        context.globalAlpha = fade;
        if (heat < 1) place(block.cool);
        if (heat > 0) { context.globalAlpha = fade * heat; place(block.hot); }
        context.globalAlpha = 1;
      }
    }
  };

  const swaps = ["a", "b"].map((name) => button.querySelector(`.swap__${name}`)!);
  let told = "";
  const label = (p: number) => {
    const trace = traces[chosen]!;
    const t = smooth((p - IN[0]) / (OUT[1] - IN[0]));
    const total = Math.round(mix(trace.base.tokens, trace.ours.tokens, t));
    const news = [total, chosen, p > DONE, p > 0.5, p > (IN[1] + OUT[0]) / 2].join();
    if (news === told) return;
    told = news;
    count.textContent = number.format(total);
    section.dataset.state = p > (IN[1] + OUT[0]) / 2 ? "tight" : "loose";
    section.toggleAttribute("data-done", p > DONE);
    foot.inert = p <= DONE;
    swaps.forEach((swap, i) => swap.setAttribute("aria-hidden", String((i === 1) !== p > 0.5)));
  };

  /** One ride at a time; any input from the reader, or a jump elsewhere, ends it. */
  let ride: AbortController | null = null;
  const goTo = (p: number) => {
    ride?.abort();
    const own = ride = new AbortController();
    const { signal } = own;
    const top = section.getBoundingClientRect().top + scrollY;
    const from = scrollY;
    const to = top + p * (section.offsetHeight - innerHeight);
    const begin = performance.now();
    const time = 900 + Math.abs(to - from) * 1.1;
    for (const name of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(name, () => own.abort(), { passive: true, signal });
    const step = (now: number) => {
      if (signal.aborted) return;
      const t = clamp((now - begin) / time, 0, 1);
      scrollTo({ top: mix(from, to, t), behavior: "instant" });
      if (t < 1) requestAnimationFrame(step); else own.abort();
    };
    requestAnimationFrame(step);
  };
  button.addEventListener("click", () => goTo(pinned(section) > 0.5 ? 0.02 : 0.97));
  picks.forEach((pick, i) => pick.addEventListener("click", () => {
    chosen = i;
    picks.forEach((other, k) => other.setAttribute("aria-pressed", String(k === i)));
    document.querySelectorAll<HTMLElement>("[data-full]").forEach((full, k) => { full.hidden = k !== i; });
    layout();
    label(shown);
  }));

  new ResizeObserver(layout).observe(pin);
  void document.fonts.load(`430 16px ${FACE}`).then(layout);
  layout();
  label(shown);

  whileVisible(section, (dt) => {
    const target = clamp(pinned(section), 0, 1);
    const box = pin.getBoundingClientRect();
    const before = shown;
    shown = Math.abs(target - shown) < 0.0003 ? target : damp(shown, target, 12, dt);
    const eating = clamp((shown - IN[0]) / 0.08, 0, 1) * clamp((OUT[0] - shown) / 0.05, 0, 1);
    drive.cot = eating * 0.95 + (shown > OUT[0] ? clamp((OUT[1] - shown) / 0.1, 0, 1) * 0.5 : 0);
    if (shown !== before) { label(shown); dirty = true; }
    if (!shut && shown > OUT[0]) dispatchEvent(new CustomEvent("hole:drop", { detail: 3.2 }));
    if (Math.floor(shown * 22) !== Math.floor(before * 22) && eating > 0) dispatchEvent(new CustomEvent("hole:drop", { detail: 1.2 }));
    shut = shown > OUT[0];
    const sinkX = holeAt.x - box.left;
    const sinkY = holeAt.y - box.top;
    // The camera still moves a little after the scroll stops, and so must the words on their way in.
    if (shown > IN[0] && shown < DONE && Math.abs(sinkX - sink.x) + Math.abs(sinkY - sink.y) > 0.2) dirty = true;
    if (!dirty) return;
    dirty = false;
    sink = { x: sinkX, y: sinkY };
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    const span = IN[1] - IN[0];
    if (base && shown < IN[1]) write(base, sinkX, sinkY, (word) => (shown - IN[0] - word.order * span * 0.68) / (span * 0.32), -1.7);
    if (ours && shown > OUT[0]) write(ours, sinkX, sinkY, (word) => (1 - clamp((shown - OUT[0] - word.order * 0.11) / 0.12, 0, 1)) ** 1.8, -1.4);
  }, () => { drive.cot = 0; ride?.abort(); });
}
