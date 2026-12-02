import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Script from 'next/script';
import { Analytics } from '@vercel/analytics/next';
import { STORE_URL, GITHUB_URL, SITE_URL, APP_VERSION } from "@/lib/links";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  variable: "--font-mono-jb",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const SITE_TITLE = "Clipz — Clipboard Manager for Windows & macOS";
// Kept under ~160 characters so Google shows it in full.
const SITE_DESCRIPTION =
  "Free clipboard manager for Windows with instant search, on-device OCR, reminders and encryption. A notch-style clipboard history that stays 100% on your PC.";
const SOCIAL_DESCRIPTION =
  "A floating notch clipboard manager for Windows and macOS with real-time capture, instant search, timed clip reminders, and encrypted sensitive data.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: "/",
  },
  title: {
    default: SITE_TITLE,
    template: "%s | Clipz",
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "clipboard manager",
    "Windows clipboard manager",
    "macOS clipboard manager",
    "Windows 11 clipboard",
    "Dynamic Island for Windows",
    "clipboard history",
    "clipboard OCR",
    "Tauri clipboard app",
    "Rust clipboard manager",
    "Ditto alternative",
    "clipboard reminders",
    "productivity tools",
    "Clipz Microsoft Store",
    "clipboard manager Microsoft Store",
    "clipboard history Windows 10",
    "free clipboard manager",
    "copy paste manager",
    "paste history",
  ],
  authors: [{ name: "Clipz", url: SITE_URL }],
  applicationName: "Clipz",
  category: "technology",
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  verification: {
    // Paste the token from Google Search Console / Bing Webmaster Tools here.
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION }
      : undefined,
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    title: SITE_TITLE,
    description: SOCIAL_DESCRIPTION,
    siteName: "Clipz",
    locale: "en_US",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "Clipz clipboard manager showing searchable clipboard history in a floating notch",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SOCIAL_DESCRIPTION,
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#161618",
  colorScheme: "dark",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "Clipz",
      url: SITE_URL,
      logo: `${SITE_URL}/app-icon.png`,
      sameAs: [GITHUB_URL, STORE_URL],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "Clipz",
      description: SITE_DESCRIPTION,
      publisher: { "@id": `${SITE_URL}/#organization` },
      inLanguage: "en",
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#software`,
      name: "Clipz",
      url: SITE_URL,
      image: `${SITE_URL}/og.png`,
      screenshot: `${SITE_URL}/screenshots/drawer.png`,
      operatingSystem: "Windows 10, Windows 11, macOS",
      applicationCategory: "UtilitiesApplication",
      description: SITE_DESCRIPTION,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      featureList: [
        "Dynamic Island floating notch interface",
        "On-device OCR image-to-text extraction",
        "Sub-millisecond SQLite FTS5 search",
        "Timed clip reminders",
        "Smart categories and favorites",
        "Local encryption for sensitive clips (DPAPI on Windows, AES-256-GCM on macOS)",
        "Zero telemetry & 100% local-first",
      ],
      downloadUrl: STORE_URL,
      installUrl: STORE_URL,
      sameAs: [STORE_URL, GITHUB_URL],
      softwareVersion: APP_VERSION,
      license: "https://opensource.org/licenses/MIT",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-full">
        {children}
        <Script
          src="https://cdn.oyechats.com/oyechats-widget.js"
          data-bot-key="bot-d364c0690e73"
          strategy="lazyOnload"
        />
        <Script
          src="https://get.microsoft.com/badge/ms-store-badge.bundled.js"
          type="module"
          strategy="afterInteractive"
        />
        <Analytics />
      </body>
    </html>
  );
}
