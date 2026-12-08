import Image from "next/image";
import type { ReactNode } from "react";

export type ReleaseArtKind = "speed" | "security" | "ocr" | "launch";

const BACKDROPS: Record<ReleaseArtKind, string> = {
  speed: "bg-[#e6e2ff]",
  security: "bg-[#ffe7c4]",
  ocr: "bg-[#dce9ff]",
  launch: "bg-[#d5f5e2]",
};

const CARD =
  "rounded-xl border border-black/10 bg-white px-4 py-3 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.25)]";
const CHIP =
  "rounded-full bg-[#161618] px-3 py-1 text-[0.75rem] font-medium text-white";

const VISUALS: Record<ReleaseArtKind, ReactNode> = {
  speed: (
    <>
      <div className={CARD}>
        <p className="text-[0.75rem] text-black/50">Launch before</p>
        <p className="text-xl font-semibold line-through decoration-black/30">
          30 s +
        </p>
      </div>
      <span className={CHIP}>539 MB history</span>
      <div className={CARD}>
        <p className="text-[0.75rem] text-black/50">Launch now</p>
        <p className="text-3xl font-semibold">2.5 s</p>
      </div>
    </>
  ),
  security: (
    <>
      <div className={`${CARD} w-full`}>
        <p className="text-[0.75rem] text-black/50">Sensitive clip</p>
        <p className="font-mono text-lg tracking-widest">••••••••••••</p>
      </div>
      <span className={CHIP}>Encrypted on disk</span>
      <div className={`${CARD} flex w-full items-center justify-between`}>
        <p className="text-sm font-medium">Meeting notes</p>
        <span aria-hidden className="text-lg text-[#e8930c]">
          ★
        </span>
      </div>
    </>
  ),
  ocr: (
    <>
      <div className={`${CARD} w-full`}>
        <p className="text-[0.75rem] text-black/50">Screenshot</p>
        <div className="mt-2 space-y-1.5" aria-hidden>
          <div className="h-2 w-4/5 rounded bg-black/10" />
          <div className="h-2 w-3/5 rounded bg-black/10" />
          <div className="h-2 w-2/3 rounded bg-black/10" />
        </div>
      </div>
      <span className={CHIP}>Text found</span>
      <div className={`${CARD} flex w-full items-center justify-between gap-3`}>
        <p className="text-sm font-medium">Invoice #2041</p>
        <span className="rounded-md bg-[#296ff0] px-2.5 py-1 text-[0.75rem] font-medium text-white">
          Copy
        </span>
      </div>
    </>
  ),
  launch: (
    <>
      <div className="flex items-center gap-2 rounded-full bg-[#161618] py-2 pl-3 pr-5 text-white shadow-[0_8px_24px_-12px_rgba(0,0,0,0.5)]">
        <span className="h-2 w-2 rounded-full bg-[#34d399]" />
        <span className="text-[0.75rem] font-semibold tracking-wide">CLIPZ</span>
      </div>
      <div className={`${CARD} w-full`}>
        <p className="text-sm font-medium">Text, links, code and images</p>
      </div>
      <div className="flex gap-2">
        <span className={CHIP}>Windows</span>
        <span className={CHIP}>macOS</span>
      </div>
    </>
  ),
};

/** Banner for one release: headline on the left, a small illustration on the right. */
export function ReleaseArt({
  kind,
  headline,
  blurb,
}: {
  kind: ReleaseArtKind;
  headline: string;
  blurb: string;
}) {
  return (
    <div
      aria-hidden
      className={`grid items-center gap-8 rounded-2xl p-6 text-[#161618] sm:grid-cols-[1.2fr_1fr] sm:p-9 ${BACKDROPS[kind]}`}
    >
      <div>
        <div className="flex items-center gap-2 text-[0.875rem] font-semibold">
          <Image
            src="/app-icon.png"
            alt=""
            width={22}
            height={22}
            className="rounded-md"
          />
          Clipz
        </div>
        <p className="mt-6 text-balance text-[1.75rem] font-semibold leading-[1.15] tracking-[-0.025em]">
          {headline}
        </p>
        <p className="mt-3 max-w-xs text-[0.875rem] leading-relaxed text-black/60">
          {blurb}
        </p>
      </div>
      <div className="mx-auto flex w-full max-w-[15rem] flex-col items-center gap-3">
        {VISUALS[kind]}
      </div>
    </div>
  );
}
