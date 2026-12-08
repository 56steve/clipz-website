"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { createFooterRenderer, FooterRenderer } from "@/lib/footerGl";

const WORD = "CLIPZ";
const MAX_PIXEL_RATIO = 1.5;
/** Time used for the single still frame when motion is turned off. */
const STILL_TIME = 12;
/** Smoothing time of the smoke following the cursor, in seconds. */
const FOLLOW_SECONDS = 0.09;
/** How far ahead of the viewport the effect starts loading. */
const PRELOAD_MARGIN = "600px 0px";

interface FooterElements {
  root: HTMLElement;
  canvas: HTMLCanvasElement;
  slot: HTMLElement;
}

/** Draws the letters in red and a soft copy in green for the glass bevel. */
function drawMask(
  width: number,
  height: number,
  fontFamily: string
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Footer: could not draw the wordmark.");

  const font = (size: number): string => `600 ${size}px ${fontFamily}`;
  ctx.font = font(100);
  const probe = ctx.measureText(WORD);
  const probeHeight =
    probe.actualBoundingBoxAscent + probe.actualBoundingBoxDescent;
  const size =
    100 * Math.min((width * 0.99) / probe.width, (height * 0.96) / probeHeight);

  ctx.font = font(size);
  const metrics = ctx.measureText(WORD);
  const x = (width - metrics.width) / 2;
  const y =
    (height +
      metrics.actualBoundingBoxAscent -
      metrics.actualBoundingBoxDescent) /
    2;

  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = "lighter";

  ctx.fillStyle = "#f00";
  ctx.fillText(WORD, x, y);

  // Blur through a shadow, which every browser supports: the text itself is
  // drawn off canvas and only its shadow lands on it.
  ctx.shadowColor = "#0f0";
  ctx.shadowBlur = size * 0.05;
  ctx.shadowOffsetX = width * 2;
  ctx.fillStyle = "#0f0";
  ctx.fillText(WORD, x - width * 2, y);

  return canvas;
}

/** Runs the effect on a mounted footer and returns its cleanup. */
function startFooter(
  { root, canvas, slot }: FooterElements,
  create: typeof createFooterRenderer,
  setLive: (live: boolean) => void
): () => void {
  let renderer: FooterRenderer | null;
  try {
    renderer = create(canvas);
  } catch (error) {
    console.error(error);
    return () => {};
  }
  if (!renderer) return () => {};
  const gl = renderer;

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const target = { x: 0, y: 0 };
  const smooth = { x: 0, y: 0 };
  const from = { x: 0, y: 0 };
  let strength = 0;
  /** False until the cursor enters, so smoke never sweeps in from afar. */
  let tracking = false;
  let time = STILL_TIME;
  let last = 0;
  let frame: number | null = null;
  let visible = false;
  let ready = false;
  let disposed = false;

  const paint = (delta = 0): void =>
    gl.render({ time, delta, from, to: smooth, strength });

  const layout = (): void => {
    const box = root.getBoundingClientRect();
    const word = slot.getBoundingClientRect();
    if (!box.width || !box.height || !word.width) return;

    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    gl.resize(Math.round(box.width * ratio), Math.round(box.height * ratio));
    gl.setWordmark(
      drawMask(
        Math.round(word.width * ratio),
        Math.round(word.height * ratio),
        getComputedStyle(slot).fontFamily
      ),
      {
        x: (word.left - box.left) / box.width,
        y: (box.bottom - word.bottom) / box.height,
        width: word.width / box.width,
        height: word.height / box.height,
      }
    );
    ready = true;
    setLive(true);
    paint();
  };

  const tick = (now: number): void => {
    const delta = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += delta;

    from.x = smooth.x;
    from.y = smooth.y;
    const follow = 1 - Math.exp(-delta / FOLLOW_SECONDS);
    smooth.x += (target.x - smooth.x) * follow;
    smooth.y += (target.y - smooth.y) * follow;

    // Speed sets how much smoke appears, so it swells and thins smoothly.
    const aspect = root.clientWidth / Math.max(1, root.clientHeight);
    const speed =
      Math.hypot((smooth.x - from.x) * aspect, smooth.y - from.y) /
      Math.max(delta, 0.001);
    const wanted = Math.min(1, Math.max(0, (speed - 0.04) / 0.8));
    strength += (wanted - strength) * (1 - Math.exp(-delta / 0.08));
    if (ready) paint(delta);
    frame = requestAnimationFrame(tick);
  };

  const sync = (): void => {
    const run = visible && !still;
    if (run && frame === null) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!run && frame !== null) {
      cancelAnimationFrame(frame);
      frame = null;
    }
  };

  const onPointerMove = (event: PointerEvent): void => {
    const box = root.getBoundingClientRect();
    target.x = (event.clientX - box.left) / box.width;
    target.y = (box.bottom - event.clientY) / box.height;
    if (!tracking) {
      tracking = true;
      smooth.x = target.x;
      smooth.y = target.y;
    }
  };

  const onPointerLeave = (): void => {
    tracking = false;
  };

  const onContextLost = (): void => {
    ready = false;
    setLive(false);
  };

  const resizeObserver = new ResizeObserver(() => {
    if (ready) layout();
  });
  const viewObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });

  // The letters must be drawn with the site font, so wait for it.
  const family = getComputedStyle(slot).fontFamily;
  void document.fonts
    .load(`600 100px ${family}`, WORD)
    .catch(() => [])
    .then(() => {
      if (disposed) return;
      layout();
      resizeObserver.observe(root);
      viewObserver.observe(root);
    });

  root.addEventListener("pointermove", onPointerMove, { passive: true });
  root.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("webglcontextlost", onContextLost);

  return () => {
    disposed = true;
    if (frame !== null) cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    viewObserver.disconnect();
    root.removeEventListener("pointermove", onPointerMove);
    root.removeEventListener("pointerleave", onPointerLeave);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    gl.dispose();
  };
}

/**
 * Footer shell: paints the smoke and glass wordmark behind its content. The
 * plain text wordmark stays visible wherever WebGL2 is not available.
 */
export function FooterStage({
  children,
  legal,
}: {
  children: ReactNode;
  legal: ReactNode;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const slot = slotRef.current;
    if (!root || !canvas || !slot) return;

    let stop: (() => void) | undefined;
    let cancelled = false;

    // The renderer is only downloaded and set up once the footer is close, so
    // it costs nothing while the top of the page is loading.
    const nearby = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        nearby.disconnect();
        import("@/lib/footerGl")
          .then(({ createFooterRenderer }) => {
            if (cancelled) return;
            stop = startFooter(
              { root, canvas, slot },
              createFooterRenderer,
              setLive
            );
          })
          .catch((error: unknown) => console.error(error));
      },
      { rootMargin: PRELOAD_MARGIN }
    );
    nearby.observe(root);

    return () => {
      cancelled = true;
      nearby.disconnect();
      stop?.();
    };
  }, []);

  return (
    <footer
      ref={rootRef}
      className="relative isolate flex flex-col overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`absolute inset-0 -z-10 h-full w-full transition-opacity duration-700 ${
          live ? "opacity-100" : "opacity-0"
        }`}
      />
      {children}
      <div
        ref={slotRef}
        aria-hidden="true"
        className="mx-auto mt-16 flex aspect-[4/1] sm:mt-28 w-[calc(100%-2rem)] max-w-[90rem] select-none items-center justify-center font-sans"
      >
        <span
          className={`text-[clamp(4rem,23vw,21rem)] font-semibold leading-none text-white/15 ${
            live ? "invisible" : ""
          }`}
        >
          {WORD}
        </span>
      </div>
      {legal}
    </footer>
  );
}
