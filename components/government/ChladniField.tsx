"use client";

import { useEffect, useRef, type RefObject } from "react";
import { cn } from "@/lib/utils";

/*
 * Chladni plate particle field for the /government hero.
 *
 * Sand on a vibrating plate collects on the lines that do not move. The plate
 * vibrates as
 *
 *   L(x, y) = a sin(πn x) sin(πm y) + b sin(πm x) sin(πn y)
 *
 * and every grain is pushed by -L ∇L, so it slides into the nearest line
 * where L = 0. n and m drift slowly, so the figure keeps morphing.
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
const MAX_SPEED = 0.004;
const JITTER = 1.6e-3; // random kick, scaled by how hard the plate shakes there
const RESEED_SHARE = 0.005; // share of grains scattered every RESEED_SECONDS
const RESEED_SECONDS = 0.5;

// Pointer swirl, in plate units.
const SWIRL_RADIUS = 0.16;
const SWIRL_STRENGTH = 2.2e-4;

// Drawing.
const POINT_SIZE = 1.6; // CSS px
const POINT_ALPHA = 0.5;
// Frames simulated before the first draw, and for reduced motion.
const WARMUP_FRAMES = 140;

/** Mode numbers and mix at time t (seconds): slow sine drift. */
function modes(t: number) {
  const n = 3.2 + 1.3 * Math.sin(t * 0.061);
  const m = 5.1 + 1.9 * Math.sin(t * 0.043 + 1.3);
  const mix = 0.5 + 0.32 * Math.sin(t * 0.029 + 0.4);
  return { n, m, a: mix, b: 1 - mix };
}

const VERTEX_SHADER = `
attribute vec2 aPos;
uniform vec2 uPlate;   // plate width and height in plate units
uniform vec4 uModes;   // n, m, a, b
uniform float uSize;
varying float vNear;
const float PI = 3.14159265;
void main() {
  float n = uModes.x, m = uModes.y;
  float L = uModes.z * sin(PI * n * aPos.x) * sin(PI * m * aPos.y)
          + uModes.w * sin(PI * m * aPos.x) * sin(PI * n * aPos.y);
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
 * Fills its positioned parent. Grains swirl around the pointer inside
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

    // Pointer in plate units; `on` eases in and out.
    const pointer = { x: 0, y: 0, on: 0, target: 0 };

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
      const { n, m, a, b } = modes(t);
      const pn = Math.PI * n;
      const pm = Math.PI * m;
      pointer.on += (pointer.target - pointer.on) * Math.min(1, 0.08 * dt);
      const swirl = pointer.on > 0.01;
      const r2 = SWIRL_RADIUS * SWIRL_RADIUS;
      const keep = Math.pow(FRICTION, dt);

      for (let i = 0; i < count; i++) {
        const ix = 2 * i;
        const x = pos[ix];
        const y = pos[ix + 1];
        const snx = Math.sin(pn * x);
        const cnx = Math.cos(pn * x);
        const smx = Math.sin(pm * x);
        const cmx = Math.cos(pm * x);
        const sny = Math.sin(pn * y);
        const cny = Math.cos(pn * y);
        const smy = Math.sin(pm * y);
        const cmy = Math.cos(pm * y);

        const L = a * snx * smy + b * smx * sny;
        const dLdx = a * pn * cnx * smy + b * pm * cmx * sny;
        const dLdy = a * pm * snx * cmy + b * pn * smx * cny;

        let vx = vel[ix] * keep - L * dLdx * PULL * dt;
        let vy = vel[ix + 1] * keep - L * dLdy * PULL * dt;

        // Grains bounce off the parts of the plate that shake hardest.
        const kick = Math.abs(L) * JITTER * dt;
        vx += (Math.random() - 0.5) * kick;
        vy += (Math.random() - 0.5) * kick;

        if (swirl) {
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < r2) {
            const f = (1 - d2 / r2) * SWIRL_STRENGTH * pointer.on * dt;
            vx += -dy * f * 40;
            vy += dx * f * 40;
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
        // Leaving one edge brings a grain back on the opposite edge.
        if (nx < 0) nx += plateW;
        else if (nx >= plateW) nx -= plateW;
        if (ny < 0) ny += 1;
        else if (ny >= 1) ny -= 1;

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
      const { n, m, a, b } = modes(t);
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
      gl.uniform4f(uModes, n, m, a, b);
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

    // Touch devices and reduced motion get the field without the swirl.
    const scope = pointerScopeRef?.current ?? canvas.parentElement;
    const canHover = window.matchMedia("(hover: hover)").matches;
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch" || !height) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = (event.clientX - rect.left) / height;
      pointer.y = (event.clientY - rect.top) / height;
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
