import { fall, pinned, type Fall } from "./fall";
import { drive, holeAt } from "./hole";
import { clamp, damp, whileVisible } from "./util";

/** Scrolling out of the hero drops the headline into the black hole, nearest letters first. */
export function startPlunge(hero: HTMLElement): void {
  const pin = hero.querySelector<HTMLElement>("[data-pin]")!;
  const side = hero.querySelector<HTMLElement>("[data-side]")!;
  const letters = [...hero.querySelectorAll<HTMLElement>("[data-wdth]")];
  const spot: Fall = { x: 0, y: 0, a: 1, b: 0, d: 1, size: 1 };
  let shown = 0;
  let resting = true;
  let dropped = 0;
  whileVisible(hero, (dt) => {
    const target = clamp(pinned(hero), 0, 1);
    shown = Math.abs(target - shown) < 0.0004 ? target : damp(shown, target, 11, dt);
    drive.zoom = Math.sin(Math.PI * shown) * 0.24;
    drive.plunge = Math.sin(Math.PI * clamp(shown * 1.1, 0, 1)) * 0.8;
    if (shown === 0 && resting) return;
    resting = shown === 0;
    const gone = clamp(shown / 0.14, 0, 1);
    side.style.opacity = String(1 - gone);
    side.style.translate = `0 ${gone * 2}rem`;
    side.inert = gone > 0.9;
    const frame = pin.getBoundingClientRect();
    // offsetLeft ignores transforms, so the resting place stays right while a letter is falling.
    const homes = letters.map((letter) => ({
      x: frame.left + letter.offsetLeft + letter.offsetWidth / 2 - holeAt.x,
      y: frame.top + letter.offsetTop + letter.offsetHeight / 2 - holeAt.y,
    }));
    const reach = Math.max(...homes.map((home) => Math.hypot(home.x, home.y)));
    let inside = 0;
    letters.forEach((letter, i) => {
      const home = homes[i]!;
      const order = Math.hypot(home.x, home.y) / reach;
      const e = clamp((shown - 0.04 - order * 0.42) / 0.46, 0, 1);
      if (e > 0.96) inside += 1;
      if (e === 0) { letter.style.transform = letter.style.color = letter.style.opacity = ""; return; }
      fall(home.x, home.y, e, -1.9, spot);
      letter.style.transform = `matrix(${spot.a}, ${spot.b}, ${spot.b}, ${spot.d}, ${spot.x - home.x}, ${spot.y - home.y})`;
      letter.style.color = `color-mix(in oklab, var(--bone), #ff9c50 ${Math.round(clamp(e * 1.7, 0, 1) * 100)}%)`;
      letter.style.opacity = String(clamp((1 - e) * 6, 0, 1));
    });
    if (inside > dropped && inside % 3 === 1) dispatchEvent(new CustomEvent("hole:drop", { detail: 1.3 }));
    dropped = inside;
  }, () => { drive.zoom = drive.plunge = 0; shown = clamp(pinned(hero), 0, 1); });
}
