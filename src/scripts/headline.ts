import { damp, reducedMotion } from "./util";

const NARROW = 62;
const WIDE = 125;

/** Letters near the pointer get squeezed, and the rest of the line takes the room they gave up. */
export function startHeadline(heading: HTMLElement): void {
  if (reducedMotion()) return;
  const lines = [...heading.querySelectorAll<HTMLElement>("[data-line]")].map((line) =>
    [...line.querySelectorAll<HTMLElement>("[data-wdth]")].map((element, index) => ({
      element, index, home: Number(element.dataset.wdth), width: WIDE, shown: 0, x: 0, y: 0,
    })),
  );
  const letters = lines.flat();
  const measure = () => letters.forEach((letter) => {
    const box = letter.element.getBoundingClientRect();
    letter.x = box.left + box.width / 2;
    letter.y = box.top + scrollY + box.height / 2;
  });
  const pointer = { x: -9999, y: -9999 };
  let running = false;
  let previous = 0;
  const start = performance.now() + 250;

  const frame = (now: number) => {
    const dt = Math.min(now - previous, 50) / 1000;
    previous = now;
    let moving = now < start + 900;
    const reach = innerWidth * 0.13;
    for (const line of lines) {
      const pull = line.map((letter) => {
        const dx = letter.x - pointer.x;
        const dy = (letter.y - scrollY - pointer.y) * 0.8;
        return Math.exp(-(dx * dx + dy * dy) / (reach * reach));
      });
      const taken = line.reduce((sum, letter, i) => sum + (letter.home - NARROW) * pull[i]!, 0);
      const room = line.reduce((sum, letter, i) => sum + (WIDE - letter.home) * (1 - pull[i]!), 0) || 1;
      line.forEach((letter, i) => {
        const held = now < start + letter.index * 28;
        const target = held ? WIDE
          : letter.home - (letter.home - NARROW) * pull[i]!
            + (WIDE - letter.home) * (1 - pull[i]!) * Math.min(1, taken / room);
        letter.width = damp(letter.width, target, 9, dt);
        if (Math.abs(letter.width - target) > 0.08) moving = true;
        if (Math.abs(letter.shown - letter.width) > 0.05) {
          letter.shown = letter.width;
          letter.element.style.fontStretch = `${letter.width.toFixed(2)}%`;
        }
      });
    }
    if (moving) requestAnimationFrame(frame);
    else { running = false; }
  };
  const wake = () => {
    if (running) return;
    running = true;
    previous = performance.now();
    requestAnimationFrame(frame);
  };
  void document.fonts.ready.then(() => { wake(); setTimeout(measure, 1600); });
  measure();
  addEventListener("resize", measure);
  addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || scrollY > innerHeight) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    wake();
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { pointer.x = pointer.y = -9999; wake(); });
}
