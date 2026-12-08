import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FeedbackSection } from "@/components/FeedbackSection";

export const metadata: Metadata = {
  title: "Send feedback",
  description:
    "Report a bug, suggest a feature or rate Clipz. Clipz is built in the open, and what you ask for shapes what comes next.",
  alternates: { canonical: "/feedback" },
};

export default function FeedbackPage() {
  return (
    <>
      <Navbar />
      <main className="container-page pb-12 pt-36 sm:pb-14 sm:pt-44">
        <FeedbackSection headingLevel="h1" />
      </main>
      <Footer />
    </>
  );
}
