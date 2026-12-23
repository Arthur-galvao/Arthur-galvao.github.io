import { startHeadline } from "./headline";
import { startHole } from "./hole";
import { startCot } from "./cot";
import { startOrbit } from "./orbit";
import { startPlunge } from "./plunge";
import { reducedMotion } from "./util";
import { startWater } from "./water";

const one = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector);

const hole = one<HTMLCanvasElement>("#hole");
const live = hole !== null && startHole(hole);
const heading = one("[data-headline]");
if (heading) startHeadline(heading);
/* The three scroll scenes. Without motion, or without the hole, the same content sits on the page as plain sections. */
const scenes = live && !reducedMotion();
if (!scenes) delete document.documentElement.dataset.motion;
const hero = one("[data-hero]");
if (hero && scenes) startPlunge(hero);
const cot = one("[data-cot]");
if (cot && scenes) startCot(cot);
const water = one("[data-water]");
if (water) startWater(water);

/* The lit part of the menu slides to whatever is hovered, then back to the section being read. */
const menu = one("[data-menu]");
if (menu) {
  const light = menu.querySelector<HTMLElement>("[data-light]")!;
  const links = [...menu.querySelectorAll<HTMLAnchorElement>("a[href^='#']")];
  let current: HTMLAnchorElement | null = null;
  const show = (link: HTMLElement | null) => {
    if (!link) { light.style.opacity = "0"; return; }
    const left = link.offsetLeft;
    const right = menu.clientWidth - left - link.offsetWidth;
    light.style.opacity = "1";
    light.style.clipPath = `inset(4px ${right}px 4px ${left}px round 99px)`;
  };
  menu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("pointerenter", () => show(link));
    link.addEventListener("focus", () => show(link));
  });
  menu.addEventListener("pointerleave", () => show(current));
  menu.addEventListener("focusout", () => show(current));
  addEventListener("resize", () => show(current));
  const sections = links.map((link) => document.querySelector<HTMLElement>(link.hash)!);
  const read = () => {
    const middle = innerHeight * 0.5;
    const index = sections.findLastIndex((section) => {
      const box = section.getBoundingClientRect();
      return box.top <= middle && box.bottom >= middle;
    });
    const next = links[index] ?? null;
    if (next === current) return;
    current?.removeAttribute("aria-current");
    next?.setAttribute("aria-current", "true");
    current = next;
    if (!menu.matches(":hover")) show(current);
  };
  addEventListener("scroll", read, { passive: true });
  read();
}

/* The project under the pointer, the keyboard or the middle of the screen takes the stage. */
const work = one("[data-work]");
if (work && scenes) startOrbit(work);
else if (work) {
  const rows = [...work.querySelectorAll<HTMLElement>("[data-project]")];
  const panels = [...work.querySelectorAll<HTMLElement>("[data-panel]")];
  let active = -1;
  const pick = (index: number) => {
    if (index === active || index < 0) return;
    const down = index > active;
    rows.forEach((row, i) => row.toggleAttribute("data-active", i === index));
    panels.forEach((panel, i) => {
      if (i === index) panel.dataset.from = down ? "below" : "above";
      panel.toggleAttribute("data-active", i === index);
    });
    active = index;
  };
  const nearest = () => {
    const middle = innerHeight * 0.5;
    let best = -1;
    let distance = Infinity;
    rows.forEach((row, i) => {
      const box = row.getBoundingClientRect();
      const away = Math.abs(box.top + box.height / 2 - middle);
      if (away < distance) { distance = away; best = i; }
    });
    return best;
  };
  rows.forEach((row, i) => {
    row.addEventListener("pointermove", (event) => { if (event.pointerType !== "touch") pick(i); }, { passive: true });
    row.addEventListener("focusin", () => pick(i));
  });
  addEventListener("scroll", () => pick(nearest()), { passive: true });
  pick(0);
}

/* The menu steps back while the camera flies past the hole. */
const dive = one(".dive");
if (dive) new IntersectionObserver(([entry]) => document.documentElement.toggleAttribute("data-dive", entry!.isIntersecting), { rootMargin: "-45% 0px" }).observe(dive);

document.querySelectorAll<HTMLAnchorElement>("[data-lang-switch]").forEach((link) =>
  link.addEventListener("click", () => sessionStorage.setItem("y", String(scrollY / document.body.scrollHeight))));
const kept = sessionStorage.getItem("y");
if (kept) {
  sessionStorage.removeItem("y");
  scrollTo({ top: Number(kept) * document.body.scrollHeight, behavior: "instant" });
}
