import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ReleaseArt, type ReleaseArtKind } from "@/components/ReleaseArt";

export const metadata: Metadata = {
  title: "Changelog",
  alternates: { canonical: "/changelog" },
  description: "Release notes and version history for Clipz.",
};

interface Release {
  version: string;
  /** ISO date, used for the machine-readable <time> value. */
  isoDate: string;
  date: string;
  type: "Feature release" | "Improvements" | "First release";
  title: string;
  summary: string;
  art: { kind: ReleaseArtKind; headline: string; blurb: string };
  changes: string[];
}

/** Matches the published releases at github.com/56steve/clipz/releases. */
const RELEASES: Release[] = [
  {
    version: "v0.1.4",
    isoDate: "2026-09-23",
    date: "Sep 23, 2026",
    type: "Improvements",
    title: "A much faster start",
    summary: "Clipz now opens quickly, even with a large history behind it.",
    art: {
      kind: "speed",
      headline: "Opens in seconds",
      blurb: "Image clips load as small previews until you need the original.",
    },
    changes: [
      "Clipz no longer freezes at launch when your history is large.",
      "Text recognition runs one image at a time and waits until you open the drawer.",
      "The drawer no longer closes itself right after opening.",
    ],
  },
  {
    version: "v0.1.3",
    isoDate: "2026-09-16",
    date: "Sep 16, 2026",
    type: "Feature release",
    title: "Favorites and encrypted sensitive clips",
    summary: "Star what matters, and keep secrets encrypted on your computer.",
    art: {
      kind: "security",
      headline: "Secrets stay sealed",
      blurb: "DPAPI on Windows, AES-256-GCM on macOS.",
    },
    changes: [
      "Star a clip to keep it at the top of your history.",
      "Sensitive clips are now encrypted on disk.",
      "More kinds of API keys and private keys are recognized, and commit hashes are no longer masked.",
      "Pinning, deleting, reminders and paste counts now save correctly.",
      "The Pinned filter now shows your pinned clips.",
    ],
  },
  {
    version: "v0.1.2",
    isoDate: "2026-09-15",
    date: "Sep 15, 2026",
    type: "Feature release",
    title: "Copy text straight from images",
    summary: "Image clips show the text inside them, and the notch can be moved.",
    art: {
      kind: "ocr",
      headline: "Words out of pictures",
      blurb: "Recognized on your device, then copied with one click.",
    },
    changes: [
      "Image clips show the text recognized in them, with a button to copy it.",
      "Drag the notch to move it.",
      "Screenshots are no longer captured over and over.",
      "The notch is no longer cut off when it expands.",
    ],
  },
  {
    version: "v0.1.1",
    isoDate: "2026-08-29",
    date: "Aug 29, 2026",
    type: "First release",
    title: "Clipz arrives on Windows and macOS",
    summary: "A clipboard history that lives in a notch at the top of your screen.",
    art: {
      kind: "launch",
      headline: "Your clipboard, in the notch",
      blurb: "Free, open source and stored only on your computer.",
    },
    changes: [
      "A floating notch holding your clipboard history of text, links, code and images.",
      "Instant search and on-device text recognition.",
      "Reminders for clips you want to come back to.",
      "Keyboard shortcuts you can change.",
    ],
  },
];

export default function ChangelogPage() {
  return (
    <>
      <Navbar />
      <main className="container-page pb-20 pt-32 sm:pt-40">
        <header className="text-center">
          <h1 className="text-[clamp(2.5rem,7vw,3.75rem)] font-semibold tracking-[-0.03em] text-text">
            Changelog
          </h1>
          <p className="mt-3 text-base text-muted">
            The latest features and fixes in Clipz
          </p>
        </header>

        <div className="mx-auto mt-14 max-w-4xl">
          {RELEASES.map((release, index) => (
            <article
              key={release.version}
              id={release.version}
              className="grid scroll-mt-28 md:grid-cols-[11rem_1fr]"
            >
              <div className="pb-4 md:pb-0 md:pr-6">
                {/* Stays beside the release while its details scroll past. */}
                <div className="flex flex-wrap items-center gap-3 md:sticky md:top-28 md:flex-col md:items-start md:gap-2.5">
                  <span className="rounded-full border border-[var(--border-strong)] px-3 py-1 text-[0.75rem] font-medium text-text">
                    {release.type}
                  </span>
                  <time
                    dateTime={release.isoDate}
                    className="text-[0.8125rem] text-muted"
                  >
                    {release.date}
                  </time>
                  <span className="font-mono text-[0.8125rem] text-faint">
                    {release.version}
                    {index === 0 && (
                      <span className="ml-2 text-emerald">Latest</span>
                    )}
                  </span>
                </div>
              </div>

              <div className="pb-16 md:border-l md:border-[var(--border)] md:pl-8">
                <ReleaseArt {...release.art} />
                <h2 className="mt-6 text-balance text-[clamp(1.5rem,4vw,2rem)] font-semibold leading-[1.2] tracking-[-0.025em] text-text">
                  {release.title}
                </h2>
                <p className="mt-2 text-[1rem] leading-relaxed text-muted">
                  {release.summary}
                </p>
                <ul className="mt-4 list-disc space-y-1.5 pl-5 text-[0.875rem] leading-relaxed text-muted marker:text-faint">
                  {release.changes.map((change) => (
                    <li key={change}>{change}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
