import { BLOOM, COMPOSITE, TRACE, VERTEX } from "./hole-shaders";
import { clamp, damp, mix, reducedMotion, smooth } from "./util";

/** One camera pose. Sections with `data-hole` name the pose they want at their centre. */
interface Pose {
  x: number; y: number; inc: number; dist: number; roll: number; light: number;
}
const WIDE: Record<string, Pose> = {
  hero: { x: 0.34, y: 0.17, inc: 0.135, dist: 27, roll: -0.21, light: 1 },
  compress: { x: 0.6, y: 0.1, inc: 0.3, dist: 37, roll: -0.42, light: 0.8 },
  work: { x: 0.29, y: 0.13, inc: 0.4, dist: 46, roll: -0.16, light: 0.75 },
  off: { x: 0.1, y: 0.7, inc: 0.9, dist: 40, roll: -0.8, light: 0 },
  dive: { x: 0, y: 0, inc: 0.07, dist: 15.5, roll: 0.75, light: 1 },
  end: { x: 0.04, y: 0.25, inc: 0.09, dist: 27, roll: 0.12, light: 1 },
};
const TALL: Record<string, Pose> = {
  ...WIDE,
  hero: { x: 0.06, y: 0.42, inc: 0.17, dist: 27, roll: -0.35, light: 1 },
  compress: { x: 0.3, y: -0.5, inc: 0.3, dist: 36, roll: -0.42, light: 0.42 },
  work: { x: 0, y: 0.5, inc: 0.62, dist: 50, roll: -0.16, light: 0.8 },
  end: { x: 0, y: 0.42, inc: 0.1, dist: 27, roll: 0.2, light: 1 },
};
const KEYS = ["x", "y", "inc", "dist", "roll", "light"] as const;
/** Where the hole is on screen right now, so other scenes can fall into it. */
export const holeAt = { x: 0, y: 0, inc: 0.27, roll: -0.16, shadow: 80 };
/** What the scroll scenes ask of the hole: how hard it feeds in each one, and how close the camera leans in. */
export const drive = { plunge: 0, cot: 0, orbit: 0, zoom: 0 };
const INNER = 3;
const OUTER = 13;

/** Returns false when this browser cannot draw it and the still picture stays. */
export function startHole(canvas: HTMLCanvasElement): boolean {
  const context = canvas.getContext("webgl2", {
    alpha: false, antialias: false, depth: false, powerPreference: "high-performance",
    // Software rendering would crawl: those machines get the still instead.
    failIfMajorPerformanceCaveat: true,
  });
  if (!context || !context.getExtension("EXT_color_buffer_float")) {
    // The still picture has the hole here; falling marks need somewhere to go.
    holeAt.x = innerWidth * 0.85;
    holeAt.y = innerHeight * 0.4;
    return false;
  }
  canvas.addEventListener("webglcontextlost", () => { delete document.documentElement.dataset.live; });
  const gl = context;
  gl.getExtension("OES_texture_float_linear");
  const parallel = gl.getExtension("KHR_parallel_shader_compile");

  const build = (fragment: string) => {
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    const cache = new Map<string, WebGLUniformLocation | null>();
    return {
      program,
      at: (name: string) => {
        if (!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name));
        return cache.get(name)!;
      },
    };
  };
  const trace = build(TRACE);
  const bloom = build(BLOOM);
  const composite = build(COMPOSITE);
  const all = [trace, bloom, composite];

  const surface = () => ({ texture: gl.createTexture()!, frame: gl.createFramebuffer()!, w: 0, h: 0 });
  let scene = surface();
  let past = surface();
  let frames = 0;
  let motion = 0;
  const glow = surface();
  const fit = (target: typeof scene, w: number, h: number) => {
    if (target.w === w && target.h === h) return;
    frames = 0;
    target.w = w;
    target.h = h;
    gl.bindTexture(gl.TEXTURE_2D, target.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.LINEAR);
    for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
  };

  let quality = matchMedia("(pointer: coarse)").matches ? 0.6 : 0.8;
  let width = 0;
  let height = 0;
  let stops: { at: number; pose: Pose }[] = [];
  let dirty = true;
  const layout = () => {
    width = innerWidth;
    height = innerHeight;
    const poses = width / height < 0.85 ? TALL : WIDE;
    stops = [...document.querySelectorAll<HTMLElement>("[data-hole]")].map((section) => {
      const box = section.getBoundingClientRect();
      const top = box.top + scrollY;
      // Tall sections hold their pose from the first screen to the last one.
      return [
        { at: top + Math.min(box.height, height) / 2, pose: poses[section.dataset.hole!]! },
        { at: top + box.height - Math.min(box.height, height) / 2, pose: poses[section.dataset.hole!]! },
      ];
    }).flat();
    dirty = true;
  };
  const poseAt = (y: number): Pose => {
    const first = stops[0]!;
    if (y <= first.at) return first.pose;
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1]!;
      const b = stops[i]!;
      if (y <= b.at) {
        const t = smooth((y - a.at) / Math.max(1, b.at - a.at));
        return Object.fromEntries(KEYS.map((key) => [key, mix(a.pose[key], b.pose[key], t)])) as unknown as Pose;
      }
    }
    return stops.at(-1)!.pose;
  };

  const pointer = { x: 0, y: 0, tx: 0, ty: 0, lens: 0, inside: false };
  let holding = false;
  let feed = 0;
  let phase = 0.2;
  let spin = 0;
  let lastScroll = scrollY;
  let lastInput = 0;
  const rings: { r: number; power: number }[] = [];
  const awake = () => { lastInput = performance.now(); };
  const drop = (power: number) => {
    rings.unshift({ r: OUTER, power });
    rings.length = Math.min(rings.length, 4);
    awake();
  };
  const calm = reducedMotion();
  if (!calm) {
    addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      pointer.tx = event.clientX;
      pointer.ty = event.clientY;
      if (!pointer.inside) { pointer.x = pointer.tx; pointer.y = pointer.ty; }
      pointer.inside = true;
      awake();
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => { pointer.inside = false; });
    addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || (event.target as Element).closest("a,button,input,summary")) return;
      holding = event.pointerType !== "touch" || (event.target as Element).closest("[data-hole=hero],[data-hole=end]") !== null;
      if (holding) drop(0.5);
    });
    const release = () => {
      if (!holding) return;
      holding = false;
      if (feed > 0.35) drop(0.7 + feed * 1.1);
    };
    addEventListener("pointerup", release);
    addEventListener("pointercancel", release);
    addEventListener("hole:drop", (event) => drop((event as CustomEvent<number>).detail));
  }
  addEventListener("scroll", awake, { passive: true });
  addEventListener("resize", layout);
  new ResizeObserver(layout).observe(document.body);
  layout();

  const pose: Pose = { ...poseAt(scrollY + height / 2) };
  if (!calm) { pose.dist = 60; pose.light = 0; }
  const ringData = new Float32Array(8);

  const draw = (retrace = true) => {
    const w = Math.max(2, Math.round(Math.min(width, 1600) * quality));
    const h = Math.max(2, Math.round((w * height) / width));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (retrace) [scene, past] = [past, scene];
    fit(scene, w, h);
    fit(past, w, h);
    fit(glow, Math.max(1, w >> 2), Math.max(1, h >> 2));
    // Portrait screens would crop the disk, so the scene scales with whichever side is tighter.
    const span = Math.min(h, w * 0.95);
    holeAt.x = width / 2 + (pose.x * span * width) / w;
    holeAt.y = height / 2 - (pose.y * span * width) / w;
    holeAt.inc = pose.inc;
    holeAt.roll = pose.roll;
    holeAt.shadow = (2.6 / pose.dist) * 1.62 * span * (width / w);
    const pass = (program: typeof trace, frame: WebGLFramebuffer | null, pw: number, ph: number) => {
      gl.useProgram(program.program);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.viewport(0, 0, pw, ph);
      gl.uniform2f(program.at("uRes"), pw, ph);
    };
    const bind = (program: typeof trace, name: string, unit: number, texture: WebGLTexture) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(program.at(name), unit);
    };
    if (retrace) {
      pass(trace, scene.frame, w, h);
      bind(trace, "uPrev", 0, past.texture);
      gl.uniform2f(trace.at("uJitter"), ((frames * 0.7549) % 1) - 0.5, ((frames * 0.5698) % 1) - 0.5);
      gl.uniform1f(trace.at("uSeed"), (frames * 0.618) % 1);
      // Trust the past less while the camera or the lens moves, or it would smear.
      gl.uniform1f(trace.at("uBlend"), Math.max(1 / (frames + 1), calm ? 0 : mix(0.16, 0.8, motion)));
      frames += 1;
      gl.uniform1f(trace.at("uScale"), span);
      gl.uniform2f(trace.at("uCenter"), pose.x, pose.y);
      gl.uniform2f(trace.at("uPointer"), ((pointer.x / width - 0.5) * w) / span, ((0.5 - pointer.y / height) * h) / span);
      gl.uniform1f(trace.at("uLens"), pointer.lens);
      gl.uniform1f(trace.at("uPhase"), phase % 1);
      gl.uniform1f(trace.at("uInc"), pose.inc);
      gl.uniform1f(trace.at("uDist"), pose.dist);
      gl.uniform1f(trace.at("uRoll"), pose.roll);
      gl.uniform1f(trace.at("uFeed"), feed);
      ringData.fill(0);
      rings.forEach((ring, i) => { ringData[i * 2] = ring.r; ringData[i * 2 + 1] = ring.power; });
      gl.uniform2fv(trace.at("uRings"), ringData);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      pass(bloom, glow.frame, glow.w, glow.h);
      bind(bloom, "uTex", 0, scene.texture);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    pass(composite, null, w, h);
    bind(composite, "uTex", 0, scene.texture);
    bind(composite, "uBloom", 1, glow.texture);
    gl.uniform1f(composite.at("uExposure"), pose.light);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  let ready = false;
  let previous = performance.now();
  let slow = 0;
  let total = 0;
  let capped = false;
  let reducedFrom: { average: number; quality: number } | undefined;
  let count = 0;
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    if (!ready) {
      if (parallel && !all.every((p) => gl.getProgramParameter(p.program, parallel.COMPLETION_STATUS_KHR))) return;
      if (!all.every((p) => gl.getProgramParameter(p.program, gl.LINK_STATUS))) return;
      ready = true;
      previous = now;
      document.documentElement.dataset.live = "";
    }
    if (document.hidden || gl.isContextLost()) { previous = now; return; }
    const target = poseAt(scrollY + height / 2);
    const busy = now - lastInput < 1400 || holding || rings.length > 0 || Math.abs(pose.dist - target.dist) > 0.05;
    const gap = now - previous;
    if (calm ? !dirty && Math.abs(pose.light - (target.light < 1 ? target.light * 0.5 : 1)) < 0.002 : gap < (busy ? 15 : 31)) return;
    previous = now;
    const dt = Math.min(gap, 100) / 1000;
    if (calm) {
      // The still camera keeps the hero framing, so the disk sits closer to later copy: dim it more there.
      const light = target.light < 1 ? target.light * 0.5 : 1;
      Object.assign(pose, stops[0]!.pose, { light });
      if (dirty) {
        dirty = false;
        frames = 0;
        for (let i = 0; i < 12; i++) draw();
      } else draw(false);
      return;
    }
    const was = pose.x + pose.y + pose.roll + pose.inc + pose.dist * 0.05;
    // The disk turns with the page: scrolling down feeds it, scrolling up winds it back.
    const moved = scrollY - lastScroll;
    lastScroll = scrollY;
    spin = damp(spin, clamp(moved / Math.max(dt, 0.004), -6000, 6000), 6, dt);
    const lean = { ...target, dist: target.dist * (1 - drive.zoom), roll: target.roll + spin * 0.00004 };
    for (const key of KEYS) pose[key] = damp(pose[key], lean[key], key === "light" ? 7 : 5, dt);
    if (pose.light < 0.004 && target.light === 0) { if (canvas.style.visibility !== "hidden") canvas.style.visibility = "hidden"; return; }
    if (canvas.style.visibility) canvas.style.visibility = "";

    const travel = Math.abs(pose.x + pose.y + pose.roll + pose.inc + pose.dist * 0.05 - was) * 60
      + (pointer.inside ? Math.hypot(pointer.tx - pointer.x, pointer.ty - pointer.y) / 90 : 0);
    motion = Math.max(clamp(travel, 0, 1), motion * Math.exp(-9 * dt));
    pointer.x = damp(pointer.x, pointer.tx, 14, dt);
    pointer.y = damp(pointer.y, pointer.ty, 14, dt);
    pointer.lens = damp(pointer.lens, pointer.inside ? (holding ? 2.4 : 1) : 0, 6, dt);
    const hunger = Math.max(holding ? 1 : 0, drive.plunge, drive.cot, drive.orbit);
    feed = damp(feed, hunger, holding ? 1.6 : 3.2, dt);
    phase = (phase + dt * (0.035 + feed * 0.09 + spin * 0.00009) + 1) % 1;
    for (const ring of rings) ring.r -= dt * (5 + 42 / Math.max(ring.r, INNER));
    while (rings.length && rings.at(-1)!.r < INNER - 0.6) rings.pop();
    draw();

    // Drop resolution when this machine cannot keep up; never raise it again.
    if (busy) {
      count += 1;
      total += gap;
      if (gap > 30) slow += 1;
      if (count === 40) {
        const average = total / count;
        if (slow > 16 && !capped) {
          // A browser held at 30 fps gains nothing from fewer pixels, so give them back.
          if (reducedFrom && average > reducedFrom.average * 0.9) { quality = reducedFrom.quality; capped = true; }
          else { reducedFrom = { average, quality }; quality = clamp(quality * 0.75, 0.28, 1); }
        }
        count = slow = total = 0;
      }
    }
  };
  requestAnimationFrame(loop);
  return true;
}
