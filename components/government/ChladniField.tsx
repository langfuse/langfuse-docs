"use client";

import { useEffect, useRef, type RefObject } from "react";
import { cn } from "@/lib/utils";

/*
 * Chladni plate particle field for the /government hero.
 *
 * Sand on a vibrating plate collects on the lines that do not move. With u
 * and v measured from the middle of the hero, the plate vibrates as
 *
 *   L(u, v) = (cos(πn u) cos(πm v) - cos(πm u) cos(πn v)) / 2
 *
 * and every grain is pushed by -L ∇L, so it slides into the nearest line
 * where L = 0. Both terms are even in u and v, so the figure is mirror
 * symmetric across both centre lines. The pointer sets n and m, so the figure
 * reshapes as the mouse moves, and grains swirl around the pointer and its
 * three mirror images. Without a pointer, n and m drift slowly.
 *
 * Self-contained: raw WebGL 1, no libraries, no network requests, no audio or
 * microphone access. Everything is computed in the page from the constants
 * below.
 */

// Particle counts by layout width.
const PARTICLES_WIDE = 32000;
const PARTICLES_NARROW = 12000;
const NARROW_WIDTH = 640;

// Physics, in plate units (the plate is 1 unit tall) per 60 Hz frame.
const PULL = 2.4e-5; // strength of the pull towards the still lines
const FRICTION = 0.88; // share of speed kept each frame
const MAX_SPEED = 0.006;
const JITTER = 1.6e-3; // random kick, scaled by how hard the plate shakes there
const RESEED_SHARE = 0.005; // share of grains scattered every RESEED_SECONDS
const RESEED_SECONDS = 0.5;

// Pointer swirl, in plate units.
const SWIRL_RADIUS = 0.18;
const SWIRL_STRENGTH = 9e-4; // tangential push per frame at the pointer
// How fast n and m follow the pointer: share of the gap closed per frame.
const MODE_FOLLOW = 0.04;

// Drawing.
const POINT_SIZE = 1.6; // CSS px
const POINT_ALPHA = 0.5;
// Frames simulated before the first draw, and for reduced motion.
const WARMUP_FRAMES = 140;

/*
 * Mode numbers. n and m must stay apart: at n = m the two terms cancel and
 * the plate stops moving everywhere, so m is n plus a gap.
 */
const N_MIN = 3;
const N_RANGE = 4;
const GAP_MIN = 1.3;
const GAP_RANGE = 3;

/** Idle drift at time t (seconds). */
function idleModes(t: number) {
  const n = N_MIN + N_RANGE * (0.5 + 0.5 * Math.sin(t * 0.07));
  const gap = GAP_MIN + GAP_RANGE * (0.5 + 0.5 * Math.sin(t * 0.05 + 1.3));
  return { n, m: n + gap };
}

/** Pointer position across the hero (0..1 each way) to mode numbers. */
function pointerModes(px: number, py: number) {
  const n = N_MIN + N_RANGE * Math.min(1, Math.max(0, px));
  const gap = GAP_MIN + GAP_RANGE * Math.min(1, Math.max(0, py));
  return { n, m: n + gap };
}

const VERTEX_SHADER = `
attribute vec2 aPos;
uniform vec2 uPlate;   // plate width and height in plate units
uniform vec2 uModes;   // n, m
uniform float uSize;
varying float vNear;
const float PI = 3.14159265;
void main() {
  float n = uModes.x, m = uModes.y;
  vec2 c = aPos - uPlate * 0.5;
  float L = 0.5 * (cos(PI * n * c.x) * cos(PI * m * c.y)
                 - cos(PI * m * c.x) * cos(PI * n * c.y));
  // Grains on a still line draw stronger than grains still travelling.
  vNear = 1.0 - smoothstep(0.0, 0.35, abs(L));
  vec2 clip = aPos / uPlate * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  gl_PointSize = uSize;
}
`;

const FRAGMENT_SHADER = `
precision mediump float;
uniform vec4 uColor;
varying float vNear;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = dot(p, p);
  if (d > 1.0) discard;
  float soft = 1.0 - smoothstep(0.35, 1.0, d);
  float a = uColor.a * soft * (0.25 + 0.75 * vNear);
  gl_FragColor = vec4(uColor.rgb * a, a);
}
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext) {
  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

/** "rgb(34, 34, 32)" from getComputedStyle, as 0..1 channels. */
function parseRgb(value: string): [number, number, number] {
  const match = value.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/);
  if (!match) return [0.13, 0.13, 0.125];
  return [
    Number(match[1]) / 255,
    Number(match[2]) / 255,
    Number(match[3]) / 255,
  ];
}

/**
 * Fills its positioned parent and follows the pointer inside
 * `pointerScopeRef` (default: the parent).
 */
export function ChladniField({
  className,
  pointerScopeRef,
}: {
  className?: string;
  pointerScopeRef?: RefObject<HTMLElement | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
    });
    // Without WebGL the hero shows its plain background.
    if (!gl) return;
    const program = createProgram(gl);
    if (!program) return;

    const aPos = gl.getAttribLocation(program, "aPos");
    const uPlate = gl.getUniformLocation(program, "uPlate");
    const uModes = gl.getUniformLocation(program, "uModes");
    const uSize = gl.getUniformLocation(program, "uSize");
    const uColor = gl.getUniformLocation(program, "uColor");
    const buffer = gl.createBuffer();

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let plateW = 1; // plate is 1 unit tall, so cells stay square
    let count = 0;
    let pos = new Float32Array(0);
    let vel = new Float32Array(0);
    let color: [number, number, number] = [0.13, 0.13, 0.125];
    let t = 0;
    let reseedClock = 0;
    const current = idleModes(0);

    // Pointer: `u`, `v` in plate units from the middle, `px`, `py` as shares
    // of the hero's width and height. `on` eases in and out.
    const pointer = { u: 0, v: 0, px: 0.5, py: 0.5, on: 0, target: 0 };

    const scatter = (i: number) => {
      pos[2 * i] = Math.random() * plateW;
      pos[2 * i + 1] = Math.random();
      vel[2 * i] = 0;
      vel[2 * i + 1] = 0;
    };

    const allocate = () => {
      const next =
        window.innerWidth < NARROW_WIDTH ? PARTICLES_NARROW : PARTICLES_WIDE;
      if (next === count) {
        // Keep grains in place; only pull them back onto a resized plate.
        for (let i = 0; i < count; i++) {
          if (pos[2 * i] > plateW) pos[2 * i] = Math.random() * plateW;
        }
        return;
      }
      count = next;
      pos = new Float32Array(count * 2);
      vel = new Float32Array(count * 2);
      for (let i = 0; i < count; i++) scatter(i);
    };

    const step = (dt: number) => {
      t += dt / 60;
      pointer.on += (pointer.target - pointer.on) * Math.min(1, 0.08 * dt);
      const goal =
        pointer.target > 0
          ? pointerModes(pointer.px, pointer.py)
          : idleModes(t);
      const follow = 1 - Math.pow(1 - MODE_FOLLOW, dt);
      current.n += (goal.n - current.n) * follow;
      current.m += (goal.m - current.m) * follow;

      const pn = Math.PI * current.n;
      const pm = Math.PI * current.m;
      const halfW = plateW / 2;
      const swirl = pointer.on > 0.01;
      // The swirl centre folded into the first quadrant.
      const su = Math.abs(pointer.u);
      const sv = Math.abs(pointer.v);
      const r2 = SWIRL_RADIUS * SWIRL_RADIUS;
      const keep = Math.pow(FRICTION, dt);

      for (let i = 0; i < count; i++) {
        const ix = 2 * i;
        const x = pos[ix];
        const y = pos[ix + 1];
        const u = x - halfW;
        const v = y - 0.5;
        const cnu = Math.cos(pn * u);
        const snu = Math.sin(pn * u);
        const cmu = Math.cos(pm * u);
        const smu = Math.sin(pm * u);
        const cnv = Math.cos(pn * v);
        const snv = Math.sin(pn * v);
        const cmv = Math.cos(pm * v);
        const smv = Math.sin(pm * v);

        const L = 0.5 * (cnu * cmv - cmu * cnv);
        const dLdu = 0.5 * (-pn * snu * cmv + pm * smu * cnv);
        const dLdv = 0.5 * (-pm * cnu * smv + pn * cmu * snv);

        let vx = vel[ix] * keep - L * dLdu * PULL * dt;
        let vy = vel[ix + 1] * keep - L * dLdv * PULL * dt;

        // Grains bounce off the parts of the plate that shake hardest.
        const kick = Math.abs(L) * JITTER * dt;
        vx += (Math.random() - 0.5) * kick;
        vy += (Math.random() - 0.5) * kick;

        if (swirl) {
          // Swirl in the folded quadrant, then unfold, so the pointer and
          // its three mirror images turn grains the same way.
          const fu = Math.abs(u);
          const fv = Math.abs(v);
          const du = fu - su;
          const dv = fv - sv;
          const d2 = du * du + dv * dv;
          if (d2 < r2) {
            const d = Math.sqrt(d2) || 1;
            const f = (1 - d2 / r2) * SWIRL_STRENGTH * pointer.on * dt;
            const tu = (-dv / d) * f;
            const tv = (du / d) * f;
            vx += u < 0 ? -tu : tu;
            vy += v < 0 ? -tv : tv;
          }
        }

        const speed2 = vx * vx + vy * vy;
        if (speed2 > MAX_SPEED * MAX_SPEED) {
          const s = MAX_SPEED / Math.sqrt(speed2);
          vx *= s;
          vy *= s;
        }

        let nx = x + vx * dt;
        let ny = y + vy * dt;
        // Grains bounce off the edges of the plate, which keeps it symmetric.
        if (nx < 0) {
          nx = -nx;
          vx = -vx;
        } else if (nx > plateW) {
          nx = 2 * plateW - nx;
          vx = -vx;
        }
        if (ny < 0) {
          ny = -ny;
          vy = -vy;
        } else if (ny > 1) {
          ny = 2 - ny;
          vy = -vy;
        }

        pos[ix] = nx;
        pos[ix + 1] = ny;
        vel[ix] = vx;
        vel[ix + 1] = vy;
      }

      // Scatter a few grains so the lines never run out.
      reseedClock += dt / 60;
      if (reseedClock >= RESEED_SECONDS) {
        reseedClock = 0;
        const k = Math.ceil(count * RESEED_SHARE);
        for (let j = 0; j < k; j++) scatter((Math.random() * count) | 0);
      }
    };

    const readColor = () => {
      color = parseRgb(getComputedStyle(canvas).color);
    };

    const draw = () => {
      if (!width || !height) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(uPlate, plateW, 1);
      gl.uniform2f(uModes, current.n, current.m);
      gl.uniform1f(uSize, POINT_SIZE * dpr);
      gl.uniform4f(uColor, color[0], color[1], color[2], POINT_ALPHA);
      gl.drawArrays(gl.POINTS, 0, count);
    };

    const settle = () => {
      for (let i = 0; i < WARMUP_FRAMES; i++) step(1);
    };

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const first = count === 0;
      plateW = width / height;
      allocate();
      if (first) settle();
      readColor();
      draw();
    };

    let raf = 0;
    let lastFrame = 0;
    let colorsReadAt = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      // Steps scale with elapsed time, so the motion is the same at any refresh rate.
      const dt = lastFrame ? Math.min(3, (now - lastFrame) / (1000 / 60)) : 1;
      lastFrame = now;
      if (now - colorsReadAt > 1000) {
        colorsReadAt = now;
        readColor();
      }
      step(dt);
      draw();
    };

    // Runs only while the hero is on screen and the tab is visible.
    let onScreen = false;
    const syncLoop = () => {
      const run = onScreen && !document.hidden && !reduceMotion;
      if (run && !raf) {
        raf = requestAnimationFrame(frame);
      } else if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
        lastFrame = 0;
      }
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const intersectionObserver = new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      syncLoop();
    });
    intersectionObserver.observe(canvas);
    document.addEventListener("visibilitychange", syncLoop);
    const themeObserver = new MutationObserver(() => {
      readColor();
      draw();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    // Touch devices and reduced motion get the drifting field without the pointer.
    const scope = pointerScopeRef?.current ?? canvas.parentElement;
    const canHover = window.matchMedia("(hover: hover)").matches;
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch" || !height) return;
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      pointer.px = x / width;
      pointer.py = y / height;
      pointer.u = x / height - plateW / 2;
      pointer.v = y / height - 0.5;
      pointer.target = 1;
    };
    const onPointerLeave = () => {
      pointer.target = 0;
    };
    if (scope && canHover && !reduceMotion) {
      scope.addEventListener("pointermove", onPointerMove);
      scope.addEventListener("pointerleave", onPointerLeave);
    }

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", syncLoop);
      scope?.removeEventListener("pointermove", onPointerMove);
      scope?.removeEventListener("pointerleave", onPointerLeave);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, [pointerScopeRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 block h-full w-full text-text-primary",
        className,
      )}
    />
  );
}
