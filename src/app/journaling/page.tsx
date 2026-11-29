import type { Metadata } from "next";

import { PageSection } from "@/components/page-section";

export const metadata: Metadata = {
  title: "Journaling",
  description: "Garrett Nelson's journaling system.",
};

export default function JournalingPage() {
  return (
    <PageSection title="MY JOURNALING SYSTEM">
      <p>
        Journaling is one of the most rewarding things anyone can do. I update this page with my
        current system only to help other people get started.
      </p>
      <p>Overtime, you will develop your own methods & ideas which will serve you on your own journey.</p>
      <p>Loading motivation...</p>
    </PageSection>
  );
}
