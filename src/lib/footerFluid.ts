/**
 * Small GPU fluid simulation for the footer. The cursor pushes a velocity field
 * that carries the smoke itself, so the black and white swirl like liquid and
 * then settle back into their slow drift.
 */

import { createTexture, link } from "./glUtils";

/** Height of the velocity grid in cells; the width follows the aspect ratio. */
const GRID_HEIGHT = 128;
const PRESSURE_ITERATIONS = 20;
/** How quickly the liquid slows down, per second. */
const VELOCITY_DAMPING = 0.7;
/** How quickly stirred smoke settles back into its drift, per second. */
const SETTLE_RATE = 0.75;
/** Strength of the small curls that keep the motion lively. */
const CURL = 14;
/** Radius of the cursor's push, as a share of the footer height. */
const BRUSH = 0.085;

export interface Stir {
  /** Seconds since the previous step. */
  delta: number;
  /** Cursor path this step, in 0..1 space with the origin bottom-left. */
  from: { x: number; y: number };
  to: { x: number; y: number };
  /** Extra white smoke added along the path, 0..1. */
  strength: number;
}

export interface Fluid {
  resize: (dyeWidth: number, dyeHeight: number, aspect: number) => void;
  step: (stir: Stir, ambient: WebGLTexture) => void;
  /** Smoke after stirring, or null before the first step. */
  texture: () => WebGLTexture | null;
  dispose: () => void;
}

const HEADER = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 color;
uniform vec2 uTexel;`;

const NEIGHBOURS = `
vec2 L = vUv - vec2(uTexel.x, 0.0);
vec2 R = vUv + vec2(uTexel.x, 0.0);
vec2 B = vUv - vec2(0.0, uTexel.y);
vec2 T = vUv + vec2(0.0, uTexel.y);`;

const BRUSH_SHAPE = `
uniform vec2 uFrom;
uniform vec2 uTo;
uniform float uAspect;
float brush() {
  vec2 scale = vec2(uAspect, 1.0);
  vec2 pa = (vUv - uFrom) * scale;
  vec2 ba = (uTo - uFrom) * scale;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.00001), 0.0, 1.0);
  vec2 d = pa - ba * h;
  return exp(-dot(d, d) / ${(BRUSH * BRUSH).toFixed(6)});
}`;

/** Velocity is stored in grid cells per second. */
const MOVE_VELOCITY = `${HEADER}
uniform sampler2D uVelocity;
uniform float uDelta;
uniform vec2 uPush;
uniform float uPushing;
${BRUSH_SHAPE}
void main() {
  vec2 from = vUv - uDelta * texture(uVelocity, vUv).xy * uTexel;
  vec2 velocity = texture(uVelocity, from).xy / (1.0 + ${VELOCITY_DAMPING.toFixed(2)} * uDelta);
  // Ease toward the cursor's own speed, so repeated passes never pile up.
  velocity += (uPush - velocity) * brush() * uPushing;
  color = vec4(velocity, 0.0, 1.0);
}`;

const CURL_PASS = `${HEADER}
uniform sampler2D uVelocity;
void main() {
  ${NEIGHBOURS}
  float curl = texture(uVelocity, R).y - texture(uVelocity, L).y
             - texture(uVelocity, T).x + texture(uVelocity, B).x;
  color = vec4(0.5 * curl, 0.0, 0.0, 1.0);
}`;

const VORTICITY = `${HEADER}
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float uDelta;
void main() {
  ${NEIGHBOURS}
  float centre = texture(uCurl, vUv).x;
  vec2 force = 0.5 * vec2(
    abs(texture(uCurl, T).x) - abs(texture(uCurl, B).x),
    abs(texture(uCurl, R).x) - abs(texture(uCurl, L).x)
  );
  force /= length(force) + 0.0001;
  force *= ${CURL.toFixed(1)} * centre * vec2(1.0, -1.0);
  vec2 velocity = texture(uVelocity, vUv).xy + force * uDelta;
  color = vec4(clamp(velocity, -1000.0, 1000.0), 0.0, 1.0);
}`;

const DIVERGENCE = `${HEADER}
uniform sampler2D uVelocity;
void main() {
  ${NEIGHBOURS}
  float div = texture(uVelocity, R).x - texture(uVelocity, L).x
            + texture(uVelocity, T).y - texture(uVelocity, B).y;
  color = vec4(0.5 * div, 0.0, 0.0, 1.0);
}`;

const PRESSURE = `${HEADER}
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
void main() {
  ${NEIGHBOURS}
  float sum = texture(uPressure, L).x + texture(uPressure, R).x
            + texture(uPressure, B).x + texture(uPressure, T).x;
  color = vec4((sum - texture(uDivergence, vUv).x) * 0.25, 0.0, 0.0, 1.0);
}`;

/** Removes the compressing part of the flow, which is what makes it swirl. */
const PROJECT = `${HEADER}
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
void main() {
  ${NEIGHBOURS}
  vec2 gradient = 0.5 * vec2(
    texture(uPressure, R).x - texture(uPressure, L).x,
    texture(uPressure, T).x - texture(uPressure, B).x
  );
  color = vec4(texture(uVelocity, vUv).xy - gradient, 0.0, 1.0);
}`;

const CARRY_SMOKE = `${HEADER}
uniform sampler2D uSmoke;
uniform sampler2D uVelocity;
uniform sampler2D uAmbient;
uniform vec2 uGridTexel;
uniform float uDelta;
uniform float uSettle;
uniform float uStrength;
${BRUSH_SHAPE}
void main() {
  vec2 from = vUv - uDelta * texture(uVelocity, vUv).xy * uGridTexel;
  float smoke = texture(uSmoke, from).r;
  smoke = mix(smoke, texture(uAmbient, vUv).r, uSettle);
  smoke += brush() * uStrength * uDelta * 0.4;
  color = vec4(clamp(smoke, 0.0, 1.0), 0.0, 0.0, 1.0);
}`;

interface Target {
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer;
}

interface Pair {
  read: Target;
  write: Target;
}

interface Pass {
  program: WebGLProgram;
  at: (name: string) => WebGLUniformLocation | null;
}

/** Returns null when the GPU cannot render to float textures. */
export function createFluid(gl: WebGL2RenderingContext): Fluid | null {
  if (!gl.getExtension("EXT_color_buffer_float")) return null;

  const pass = (source: string): Pass => {
    const program = link(gl, source);
    const cache = new Map<string, WebGLUniformLocation | null>();
    return {
      program,
      at: (name) => {
        if (!cache.has(name)) {
          cache.set(name, gl.getUniformLocation(program, name));
        }
        return cache.get(name) ?? null;
      },
    };
  };

  const passes = {
    move: pass(MOVE_VELOCITY),
    curl: pass(CURL_PASS),
    vorticity: pass(VORTICITY),
    divergence: pass(DIVERGENCE),
    pressure: pass(PRESSURE),
    project: pass(PROJECT),
    carry: pass(CARRY_SMOKE),
  };

  const target = (): Target => ({
    texture: createTexture(gl),
    framebuffer: gl.createFramebuffer(),
  });
  const pair = (): Pair => ({ read: target(), write: target() });
  const swap = (p: Pair): void => {
    [p.read, p.write] = [p.write, p.read];
  };

  const velocity = pair();
  const pressure = pair();
  const smoke = pair();
  const curl = target();
  const divergence = target();
  const all = (): Target[] => [
    velocity.read,
    velocity.write,
    pressure.read,
    pressure.write,
    smoke.read,
    smoke.write,
    curl,
    divergence,
  ];

  let grid = { width: 1, height: 1 };
  let dye = { width: 1, height: 1 };
  let aspect = 1;
  /** False until the smoke buffer has been filled with the drifting smoke. */
  let seeded = false;

  const allocate = (t: Target, width: number, height: number): void => {
    gl.bindTexture(gl.TEXTURE_2D, t.texture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA16F,
      width,
      height,
      0,
      gl.RGBA,
      gl.HALF_FLOAT,
      null
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.framebuffer);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      t.texture,
      0
    );
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  };

  const bind = (
    p: Pass,
    name: string,
    unit: number,
    texture: WebGLTexture
  ): void => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(p.at(name), unit);
  };

  const begin = (
    p: Pass,
    into: Target,
    size: { width: number; height: number }
  ): void => {
    gl.useProgram(p.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, into.framebuffer);
    gl.viewport(0, 0, size.width, size.height);
    gl.uniform2f(p.at("uTexel"), 1 / size.width, 1 / size.height);
  };

  const draw = (): void => gl.drawArrays(gl.TRIANGLES, 0, 3);

  return {
    resize(dyeWidth, dyeHeight, nextAspect) {
      aspect = nextAspect;
      dye = { width: dyeWidth, height: dyeHeight };
      grid = {
        width: Math.max(1, Math.round(GRID_HEIGHT * aspect)),
        height: GRID_HEIGHT,
      };
      for (const t of [
        velocity.read,
        velocity.write,
        pressure.read,
        pressure.write,
        curl,
        divergence,
      ]) {
        allocate(t, grid.width, grid.height);
      }
      allocate(smoke.read, dye.width, dye.height);
      allocate(smoke.write, dye.width, dye.height);
      seeded = false;
    },

    step({ delta, from, to, strength }, ambient) {
      const push = {
        x: ((to.x - from.x) * grid.width) / Math.max(delta, 0.001),
        y: ((to.y - from.y) * grid.height) / Math.max(delta, 0.001),
      };
      const pushing = Math.hypot(push.x, push.y) > 1 ? 1 : 0;

      begin(passes.move, velocity.write, grid);
      bind(passes.move, "uVelocity", 0, velocity.read.texture);
      gl.uniform1f(passes.move.at("uDelta"), delta);
      gl.uniform1f(passes.move.at("uAspect"), aspect);
      gl.uniform2f(passes.move.at("uFrom"), from.x, from.y);
      gl.uniform2f(passes.move.at("uTo"), to.x, to.y);
      gl.uniform2f(passes.move.at("uPush"), push.x, push.y);
      gl.uniform1f(passes.move.at("uPushing"), pushing);
      draw();
      swap(velocity);

      begin(passes.curl, curl, grid);
      bind(passes.curl, "uVelocity", 0, velocity.read.texture);
      draw();

      begin(passes.vorticity, velocity.write, grid);
      bind(passes.vorticity, "uVelocity", 0, velocity.read.texture);
      bind(passes.vorticity, "uCurl", 1, curl.texture);
      gl.uniform1f(passes.vorticity.at("uDelta"), delta);
      draw();
      swap(velocity);

      begin(passes.divergence, divergence, grid);
      bind(passes.divergence, "uVelocity", 0, velocity.read.texture);
      draw();

      for (let i = 0; i < PRESSURE_ITERATIONS; i += 1) {
        begin(passes.pressure, pressure.write, grid);
        bind(passes.pressure, "uPressure", 0, pressure.read.texture);
        bind(passes.pressure, "uDivergence", 1, divergence.texture);
        draw();
        swap(pressure);
      }

      begin(passes.project, velocity.write, grid);
      bind(passes.project, "uPressure", 0, pressure.read.texture);
      bind(passes.project, "uVelocity", 1, velocity.read.texture);
      draw();
      swap(velocity);

      begin(passes.carry, smoke.write, dye);
      bind(passes.carry, "uSmoke", 0, smoke.read.texture);
      bind(passes.carry, "uVelocity", 1, velocity.read.texture);
      bind(passes.carry, "uAmbient", 2, ambient);
      gl.uniform2f(
        passes.carry.at("uGridTexel"),
        1 / grid.width,
        1 / grid.height
      );
      gl.uniform1f(passes.carry.at("uDelta"), delta);
      gl.uniform1f(
        passes.carry.at("uSettle"),
        seeded ? 1 - Math.exp(-delta * SETTLE_RATE) : 1
      );
      gl.uniform1f(passes.carry.at("uStrength"), strength);
      gl.uniform1f(passes.carry.at("uAspect"), aspect);
      gl.uniform2f(passes.carry.at("uFrom"), from.x, from.y);
      gl.uniform2f(passes.carry.at("uTo"), to.x, to.y);
      draw();
      swap(smoke);
      seeded = true;
      gl.activeTexture(gl.TEXTURE0);
    },

    texture: () => (seeded ? smoke.read.texture : null),

    dispose() {
      for (const t of all()) {
        gl.deleteTexture(t.texture);
        gl.deleteFramebuffer(t.framebuffer);
      }
      for (const p of Object.values(passes)) gl.deleteProgram(p.program);
    },
  };
}
