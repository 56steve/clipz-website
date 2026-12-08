import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { HowItWorks } from "@/components/HowItWorks";
import { InteractiveDemo } from "@/components/InteractiveDemo";
import { SecuritySection } from "@/components/SecuritySection";
import { ShortcutSheet } from "@/components/ShortcutSheet";
import { FAQ } from "@/components/FAQ";
import { FinalCTA } from "@/components/FinalCTA";
import { FeedbackSection } from "@/components/FeedbackSection";
import { Footer } from "@/components/Footer";
import { FAQS } from "@/lib/faq";

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map(({ q, a }) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <Navbar />
      <main>
        <Hero />
        <HowItWorks />
        <InteractiveDemo />
        <SecuritySection />
        <ShortcutSheet />
        <FAQ />
        <FinalCTA />
        <section
          id="feedback"
          className="border-t border-[var(--border)] section-pad"
        >
          <div className="container-page">
            <FeedbackSection headingLevel="h2" />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
