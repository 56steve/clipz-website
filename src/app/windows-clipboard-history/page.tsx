import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { StoreBadge } from "@/components/StoreBadge";
import { SITE_URL, STORE_URL } from "@/lib/links";

const PATH = "/windows-clipboard-history";
const TITLE = "Windows Clipboard History: How to Turn On Win+V";
const DESCRIPTION =
  "How to turn on and use clipboard history in Windows 10 and 11 with Win+V, its limits, and a faster alternative with search, OCR and encryption.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: {
    type: "article",
    url: `${SITE_URL}${PATH}`,
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Clipz clipboard manager" }],
  },
};

const articleJsonLd = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: TITLE,
  description: DESCRIPTION,
  image: `${SITE_URL}/og.png`,
  mainEntityOfPage: `${SITE_URL}${PATH}`,
  author: { "@type": "Organization", name: "Clipz", url: SITE_URL },
  publisher: { "@type": "Organization", name: "Clipz", logo: { "@type": "ImageObject", url: `${SITE_URL}/app-icon.png` } },
  datePublished: "2026-12-03",
  dateModified: "2026-12-03",
};

const h2 = "mt-12 text-2xl font-semibold tracking-tight text-text";
const p = "mt-4 leading-[1.7] text-muted";

export default function WindowsClipboardHistoryPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <Navbar />
      <main className="container-page pb-24 pt-36 sm:pt-44">
        <article className="mx-auto max-w-3xl">
          <h1 className="text-4xl font-semibold tracking-tight text-text sm:text-5xl">
            Windows clipboard history: how to turn it on and use it
          </h1>
          <p className="mt-5 text-lg leading-[1.6] text-muted">
            Windows 10 and Windows 11 can remember what you copy, so you can paste something from a
            few minutes ago instead of copying it again. Here is how to switch it on, what it can
            and cannot do, and what to use if you need more.
          </p>

          <h2 className={h2}>How to turn on clipboard history</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-6 leading-[1.7] text-muted">
            <li>
              Press <kbd className="rounded border border-white/15 px-1.5 text-text">Win</kbd> +{" "}
              <kbd className="rounded border border-white/15 px-1.5 text-text">V</kbd>.
            </li>
            <li>If clipboard history is off, click <strong className="text-text">Turn on</strong>.</li>
            <li>
              Or open <strong className="text-text">Settings &rarr; System &rarr; Clipboard</strong>{" "}
              and switch <strong className="text-text">Clipboard history</strong> on.
            </li>
          </ol>
          <p className={p}>
            From then on, press Win + V to open the list and click any item to paste it. On Windows
            10 this needs version 1809 or later.
          </p>

          <h2 className={h2}>Limits of Windows clipboard history</h2>
          <ul className="mt-4 list-disc space-y-2 pl-6 leading-[1.7] text-muted">
            <li>It keeps only the 25 most recent items. Older ones are dropped.</li>
            <li>Items that are not pinned are cleared when you restart your PC.</li>
            <li>Each item can be text, HTML or an image under 4 MB.</li>
            <li>It is a short popup list: there is no way to search a long history by keyword.</li>
            <li>
              Passwords copied from a password manager can sit in the list like any other item.
            </li>
          </ul>

          <h2 className={h2}>A faster alternative: Clipz</h2>
          <p className={p}>
            <Link href="/" className="text-text underline underline-offset-4">
              Clipz
            </Link>{" "}
            is a free, open-source clipboard manager for Windows that lives in a small notch at the
            top of your screen. It records everything you copy and lets you find it again with
            instant full-text search.
          </p>
          <ul className="mt-4 list-disc space-y-2 pl-6 leading-[1.7] text-muted">
            <li>Search your entire clipboard history in milliseconds.</li>
            <li>Automatic categories for text, code, links, images and sensitive items.</li>
            <li>On-device OCR to pull text out of copied screenshots.</li>
            <li>Sensitive clips are masked and encrypted with Windows DPAPI.</li>
            <li>Timed reminders on clips you need to come back to.</li>
            <li>100% local: no account, no cloud, no telemetry.</li>
          </ul>
          <p className={p}>
            Looking for a lighter option than a full desktop clipboard suite? Read the{" "}
            <Link href="/#faq" className="text-text underline underline-offset-4">
              FAQ
            </Link>{" "}
            for how Clipz compares with Win+V and Ditto.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <StoreBadge />
            <a
              href={STORE_URL}
              target="_blank"
              rel="noreferrer"
              className="text-sm text-muted underline underline-offset-4 hover:text-text"
            >
              Get Clipz on the Microsoft Store
            </a>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
