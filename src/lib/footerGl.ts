/**
 * WebGL2 renderer for the footer: drifting smoke with a glass wordmark in front.
 * The drifting smoke is painted into a small texture, a fluid simulation lets
 * the cursor push it around, and the screen pass refracts it through the
 * letters.
 */

import { createFluid } from "./footerFluid";
import { createTexture, link } from "./glUtils";

export interface FooterFrame {
  /** Seconds of animation time. */
  time: number;
  /** Seconds since the previous frame; 0 repaints without advancing. */
  delta: number;
  /** Cursor path this frame, in 0..1 canvas space with the origin bottom-left. */
  from: { x: number; y: number };
  to: { x: number; y: number };
  /** How much smoke the cursor adds, 0 while it rests. */
  strength: number;
}

export interface WordmarkRect {
  /** 0..1 canvas space, origin bottom-left. */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FooterRenderer {
  resize: (width: number, height: number) => void;
  /** `mask` holds the letters in red and a blurred copy in green. */
  setWordmark: (mask: HTMLCanvasElement, rect: WordmarkRect) => void;
  render: (frame: FooterFrame) => void;
  dispose: () => void;
}

const SMOKE_SCALE = 0.35;

const NOISE = `
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    a *= 0.5;
  }
  return v;
}`;

const SMOKE = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 color;
uniform float uTime;
uniform float uAspect;
${NOISE}
void main() {
  vec2 p = vec2(vUv.x * uAspect, vUv.y * 1.35) * 2.3;

  float t = uTime * 0.045;
  vec2 q = vec2(fbm(p + t), fbm(p + vec2(5.2, 1.3) - t));
  vec2 r = vec2(
    fbm(p + 2.2 * q + vec2(1.7, 9.2) + t * 0.8),
    fbm(p + 2.2 * q + vec2(8.3, 2.8) - t * 0.6)
  );
  float field = fbm(p + 1.8 * r);

  float ribbon = pow(1.0 - clamp(abs(field - 0.47) * 5.0, 0.0, 1.0), 2.4);
  float haze = smoothstep(0.38, 0.75, r.x) * 0.22;
  float patches = smoothstep(0.22, 0.62, fbm(p * 0.7 - t * 0.7 + q));
  float low = mix(1.0, 0.4, smoothstep(0.45, 0.95, vUv.y));
  // Fades out at the very top so the footer joins the page without a seam.
  low *= 1.0 - smoothstep(0.86, 1.0, vUv.y);
  float density = (ribbon * patches * 1.35 + haze) * low;

  color = vec4(vec3(clamp(density, 0.0, 1.0)), 1.0);
}`;

const SCREEN = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 color;
uniform sampler2D uSmoke;
uniform sampler2D uMask;
uniform vec4 uRect;
uniform float uTime;
uniform float uAspect;
${NOISE}
const vec3 PAGE = vec3(0.086, 0.086, 0.094);
const vec3 INK = vec3(0.035, 0.035, 0.040);
const vec3 SMOKE_TINT = vec3(0.66, 0.69, 0.76);

/** Black and white smoke behind the glass. */
vec3 scene(vec2 uv) {
  float smoke = texture(uSmoke, uv).r;
  vec3 base = mix(PAGE, INK, smoothstep(0.0, 0.2, 1.0 - uv.y));
  // Dim above the wordmark, where the links sit, so they stay legible.
  float wordTop = uRect.y + uRect.w;
  float above = smoothstep(wordTop - 0.04, wordTop + 0.12, uv.y);
  // Applied here too: stirred smoke can reach the top edge and show a seam.
  float seam = 1.0 - smoothstep(0.82, 0.98, uv.y);
  return base + smoke * mix(1.0, 0.66, above) * seam * SMOKE_TINT;
}

void main() {
  vec3 result = scene(vUv);

  vec2 m = (vUv - uRect.xy) / uRect.zw;
  if (all(greaterThan(m, vec2(0.0))) && all(lessThan(m, vec2(1.0)))) {
    // Mask rows run top to bottom, canvas coordinates bottom to top.
    vec2 at = vec2(m.x, 1.0 - m.y);
    float inside = texture(uMask, at).r;
    if (inside > 0.001) {
      vec2 px = 1.6 / vec2(textureSize(uMask, 0));
      float height = texture(uMask, at).g;
      float gx = texture(uMask, at + vec2(px.x, 0.0)).g
               - texture(uMask, at - vec2(px.x, 0.0)).g;
      float gy = texture(uMask, at - vec2(0.0, px.y)).g
               - texture(uMask, at + vec2(0.0, px.y)).g;

      // Slow ripples across the surface make the reflections flow.
      vec2 flow = m * vec2(9.0, 2.4);
      vec2 ripple = vec2(
        fbm(flow + uTime * 0.16),
        fbm(flow + 7.3 - uTime * 0.13)
      ) - 0.47;

      vec2 slope = -vec2(gx, gy) * 5.0 + ripple * 0.85;
      float steep = clamp(length(slope), 0.0, 1.0);

      vec2 bend = slope * vec2(0.045 / uAspect, 0.075);
      // Sampling each channel slightly apart tints only the glass edges.
      vec3 through = vec3(
        scene(vUv + bend * 1.18).r,
        scene(vUv + bend).g,
        scene(vUv + bend * 0.82).b
      );

      float bands = fbm(slope * 2.4 + m * vec2(4.0, 1.2) + uTime * 0.07);
      float gloss = smoothstep(0.54, 0.74, bands) * smoothstep(0.18, 0.75, steep);
      float rim = 1.0 - smoothstep(0.45, 0.85, height);
      float side = clamp(slope.x * 1.4, -1.0, 1.0);
      vec3 fringe = side > 0.0
        ? vec3(0.95, 0.55, 0.25) * side
        : vec3(0.30, 0.60, 1.00) * -side;

      vec3 glass = through * 1.15 + 0.055
        + vec3(0.92, 0.95, 1.0) * gloss * 1.05
        + rim * (0.16 + fringe * 0.55);

      result = mix(result, glass, inside);
    }
  }

  // Fine grain stops the dark gradients from banding.
  result += (hash(vUv * 911.0 + fract(uTime)) - 0.5) / 160.0;
  color = vec4(result, 1.0);
}`;

/** Returns null when the browser has no WebGL2; throws if the shaders fail. */
export function createFooterRenderer(
  canvas: HTMLCanvasElement
): FooterRenderer | null {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return null;

  const smokeProgram = link(gl, SMOKE);
  const screenProgram = link(gl, SCREEN);
  const smokeTexture = createTexture(gl);
  const maskTexture = createTexture(gl);
  const framebuffer = gl.createFramebuffer();
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  // Without float textures the smoke still drifts; it just cannot be stirred.
  const fluid = createFluid(gl);

  const uniform = (program: WebGLProgram, name: string) =>
    gl.getUniformLocation(program, name);
  const smoke = {
    time: uniform(smokeProgram, "uTime"),
    aspect: uniform(smokeProgram, "uAspect"),
  };
  const screen = {
    time: uniform(screenProgram, "uTime"),
    aspect: uniform(screenProgram, "uAspect"),
    rect: uniform(screenProgram, "uRect"),
    smoke: uniform(screenProgram, "uSmoke"),
    mask: uniform(screenProgram, "uMask"),
  };

  let smokeSize = { width: 1, height: 1 };
  let rect: WordmarkRect = { x: 0, y: 0, width: 0, height: 0 };

  return {
    resize(width, height) {
      canvas.width = width;
      canvas.height = height;
      smokeSize = {
        width: Math.max(1, Math.round(width * SMOKE_SCALE)),
        height: Math.max(1, Math.round(height * SMOKE_SCALE)),
      };
      gl.bindTexture(gl.TEXTURE_2D, smokeTexture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        smokeSize.width,
        smokeSize.height,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null
      );
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        smokeTexture,
        0
      );

      fluid?.resize(smokeSize.width, smokeSize.height, width / height);
    },

    setWordmark(mask, nextRect) {
      rect = nextRect;
      gl.bindTexture(gl.TEXTURE_2D, maskTexture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        mask
      );
    },

    render({ time, delta, from, to, strength }) {
      const aspect = canvas.width / Math.max(1, canvas.height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.viewport(0, 0, smokeSize.width, smokeSize.height);
      gl.useProgram(smokeProgram);
      gl.uniform1f(smoke.time, time);
      gl.uniform1f(smoke.aspect, aspect);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (delta > 0) {
        fluid?.step({ delta, from, to, strength }, smokeTexture);
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(screenProgram);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fluid?.texture() ?? smokeTexture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, maskTexture);
      gl.uniform1i(screen.smoke, 0);
      gl.uniform1i(screen.mask, 1);
      gl.uniform4f(screen.rect, rect.x, rect.y, rect.width, rect.height);
      gl.uniform1f(screen.time, time);
      gl.uniform1f(screen.aspect, aspect);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
    },

    dispose() {
      gl.deleteTexture(smokeTexture);
      gl.deleteTexture(maskTexture);
      gl.deleteFramebuffer(framebuffer);
      gl.deleteVertexArray(vao);
      fluid?.dispose();
      gl.deleteProgram(smokeProgram);
      gl.deleteProgram(screenProgram);
    },
  };
}
