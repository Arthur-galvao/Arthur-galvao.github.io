import { drive, holeAt } from "./hole";
import { clamp, damp, mix, smooth, whileVisible } from "./util";

/** Every project circles the black hole; scrolling turns the ring and brings the next one to the front. */
export function startOrbit(section: HTMLElement): void {
  const rows = [...section.querySelectorAll<HTMLElement>("[data-project]")];
  const tiles = [...section.querySelectorAll<HTMLElement>("[data-panel]")];
  const pin = section.querySelector<HTMLElement>("[data-pin]")!;
  const last = rows.length - 1;
  /** Scroll left after the last project, used to throw the ring into the hole. */
  const outro = () => innerHeight * 0.9;
  const travel = () => section.offsetHeight - innerHeight - outro();
  const goTo = (index: number, behavior: ScrollBehavior) =>
    scrollTo({ top: section.getBoundingClientRect().top + scrollY + (travel() * index) / last, behavior });

  tiles.forEach((tile, i) => tile.addEventListener("click", () => goTo(i, "smooth")));
  rows.forEach((row, i) => row.addEventListener("focusin", () => { if (!row.hasAttribute("data-active") || sink > 0.05 || near < 0.9) goTo(i, "instant"); }));

  let place = -1;
  let sink = 0;
  let near = 0;
  let active = -1;
  let still = "";
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  pin.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    pointer.tx = event.clientX / innerWidth - 0.5;
    pointer.ty = event.clientY / innerHeight - 0.5;
  }, { passive: true });

  whileVisible(section, (dt) => {
    const box = section.getBoundingClientRect();
    const raw = (-box.top / travel()) * last;
    // Each project rests at the front for a while before the ring moves on.
    const held = clamp(raw, 0, last);
    const step = Math.floor(held);
    const target = step + smooth((held - step - 0.2) / 0.6);
    place = damp(place, target, 9, dt);
    sink = damp(sink, clamp((-box.top - travel()) / outro(), 0, 1), 10, dt);
    near = damp(near, clamp(1 - box.top / innerHeight, 0, 1), 8, dt);
    pointer.x = damp(pointer.x, pointer.tx, 6, dt);
    pointer.y = damp(pointer.y, pointer.ty, 6, dt);
    drive.orbit = Math.sin(Math.PI * sink) * 0.95;

    const frame = pin.getBoundingClientRect();
    const narrow = innerWidth < 900;
    const live = document.documentElement.dataset.live !== undefined;
    const cx = (live ? holeAt.x : innerWidth * (narrow ? 0.5 : 0.68)) - frame.left;
    const cy = (live ? holeAt.y : innerHeight * (narrow ? 0.34 : 0.45)) - frame.top;
    const arrive = smooth(near);
    // Nothing moved by a visible amount: leave the page alone.
    const state = [place, sink, near, pointer.x, pointer.y, holeAt.inc, holeAt.roll].map((v) => v.toFixed(4)).join() + [cx, cy, innerWidth, innerHeight].map((v) => v.toFixed(1)).join();
    if (state === still) return;
    still = state;
    const gone = sink * sink * (3 - 2 * sink);
    const radius = Math.min(innerWidth * (narrow ? 0.38 : 0.25), innerHeight * 0.62) * mix(2.1, 1, arrive) * (1 - gone);
    const tilt = Math.sin(holeAt.inc + pointer.y * 0.16);
    const roll = -holeAt.roll * (narrow ? 0.35 : 1) + pointer.x * 0.08;
    const cos = Math.cos(roll);
    const sin = Math.sin(roll);
    const turn = (Math.PI * 2) / tiles.length;
    tiles.forEach((tile, i) => {
      const angle = (i - place) * turn + (1 - arrive) * 1.7 - gone * 4.5;
      const depth = Math.cos(angle);
      const zoom = 3 / (3 - depth);
      const flatX = Math.sin(angle) * radius * zoom;
      const flatY = tilt * depth * radius * zoom;
      let x = flatX * cos - flatY * sin;
      let y = flatX * sin + flatY * cos;
      // Behind the hole the picture is seen by bent light: pushed outwards and smeared around the shadow.
      let radial = 1;
      let along = 1;
      const far = Math.hypot(x, y) || 1;
      const strength = clamp(-depth, 0, 1) * (holeAt.shadow * 1.1) ** 2 * (1 - gone);
      if (strength > 0) {
        const root = Math.sqrt(far * far + 4 * strength);
        const seen = (far + root) / 2;
        radial = 0.5 * (1 + far / root);
        along = Math.min(2.4, seen / far);
        x *= seen / far;
        y *= seen / far;
      }
      const heading = Math.atan2(y, x);
      const c = Math.cos(heading);
      const s = Math.sin(heading);
      const front = clamp(depth, 0, 1) ** 5;
      const size = zoom * mix(narrow ? 0.34 : 0.385, narrow ? 0.62 : 0.655, front) * (1 - gone) ** 0.7;
      const a = (c * c * radial + s * s * along) * size;
      const b = c * s * (radial - along) * size;
      const d = (s * s * radial + c * c * along) * size;
      tile.style.transform = `translate(-50%, -50%) matrix(${a}, ${b}, ${b}, ${d}, ${cx + x}, ${cy + y}) perspective(900px) rotateY(${-Math.sin(angle) * 38}deg)`;
      tile.style.opacity = String(mix(0.34, 1, clamp((depth + 1) / 1.7, 0, 1)) * arrive * (1 - gone ** 2));
      tile.style.zIndex = String(Math.round(depth * 20) + 20);
    });
    rows.forEach((row, i) => {
      const away = i - place;
      const seen = clamp(1 - Math.abs(away) * 2.4, 0, 1) * (1 - clamp(sink * 3, 0, 1)) * arrive;
      row.style.opacity = String(seen);
      row.style.translate = `0 ${away * 5}rem`;
      row.style.pointerEvents = seen > 0.5 ? "" : "none";
    });
    const now = Math.round(place);
    if (now !== active) {
      active = now;
      rows.forEach((row, i) => row.toggleAttribute("data-active", i === now));
      tiles.forEach((tile, i) => tile.toggleAttribute("data-active", i === now));
      if (arrive > 0.5) dispatchEvent(new CustomEvent("hole:drop", { detail: 0.9 }));
    }
  }, () => { drive.orbit = 0; still = ""; });
}
