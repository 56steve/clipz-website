import { FAQS } from "@/lib/faq";

/** Server-rendered, JS-free accordion so every answer is in the HTML for crawlers. */
export function FAQ() {
  return (
    <section
      id="faq"
      className="section-pad border-t border-[var(--border)]"
      aria-labelledby="faq-heading"
    >
      <div className="container-page">
        <h2
          id="faq-heading"
          className="mb-8 text-[clamp(1.5rem,5vw,2.25rem)] font-light leading-[1.25] tracking-[-0.02em] sm:mb-12"
        >
          Frequently asked questions
        </h2>

        <div className="mx-auto max-w-3xl divide-y divide-[var(--border)] border-y border-[var(--border)]">
          {FAQS.map(({ q, a }) => (
            <details key={q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[1.0625rem] font-medium marker:hidden [&::-webkit-details-marker]:hidden">
                <h3 className="text-[1.0625rem] font-medium">{q}</h3>
                <span
                  aria-hidden
                  className="text-muted transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 max-w-2xl text-[1rem] leading-[1.6] text-muted">
                {a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
