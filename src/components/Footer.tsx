import Link from "next/link";
import { FooterStage } from "@/components/FooterStage";
import {
  APP_VERSION,
  BUG_REPORT_URL,
  FEEDBACK_PATH,
  GITHUB_URL,
  RELEASES_URL,
  STORE_URL,
} from "@/lib/links";

const COLS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Menu",
    links: [
      { label: "How it works", href: "/#how" },
      { label: "Security", href: "/#security" },
      { label: "Download", href: "/#download" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Send feedback", href: FEEDBACK_PATH },
      { label: "Rate Clipz", href: STORE_URL },
      { label: "Report a bug", href: BUG_REPORT_URL },
    ],
  },
  {
    title: "Source",
    links: [
      { label: "GitHub", href: GITHUB_URL },
      { label: "Releases", href: RELEASES_URL },
    ],
  },
];

const LINK_CLASS =
  "link-underline text-[1.0625rem] font-medium tracking-[-0.02em] text-white";

export function Footer() {
  return (
    <FooterStage
      legal={
        <div className="container-page flex flex-wrap items-center justify-center gap-x-3 gap-y-1 py-4 text-[0.8125rem] text-[#a2a2a2]">
          <span>&copy; {new Date().getFullYear()} Clipz &middot; MIT</span>
          <span>&middot;</span>
          <Link href="/changelog" className="link-underline hover:text-text">
            Changelog
          </Link>
          <span>&middot;</span>
          <Link href="/privacy" className="link-underline hover:text-text">
            Privacy Policy
          </Link>
          <span>&middot;</span>
          <Link
            href="/windows-clipboard-history"
            className="link-underline hover:text-text"
          >
            Windows clipboard history guide
          </Link>
          <span>&middot;</span>
          <span>v{APP_VERSION}</span>
        </div>
      }
    >
      <div className="container-page pt-24 sm:pt-32">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
          {COLS.map((c) => (
            <div key={c.title}>
              <h3 className="text-[0.8125rem] font-normal tracking-[-0.01em] text-[#a2a2a2]">
                {c.title}
              </h3>
              <ul className="mt-4 flex flex-col gap-1.5">
                {c.links.map((l) => (
                  <li key={l.label}>
                    {l.href.startsWith("/") ? (
                      <Link href={l.href} className={LINK_CLASS}>
                        {l.label}
                      </Link>
                    ) : (
                      <a
                        href={l.href}
                        target="_blank"
                        rel="noreferrer"
                        className={LINK_CLASS}
                      >
                        {l.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </FooterStage>
  );
}
