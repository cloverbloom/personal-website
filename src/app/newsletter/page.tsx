import type { Metadata } from "next";

import { LinkList } from "@/components/link-list";
import { PageSection } from "@/components/page-section";
import { newsletters } from "@/data/newsletter";

export const metadata: Metadata = {
  title: "newsletter",
  description: "Emails Garrett Nelson has sent.",
};

export default function NewsletterPage() {
  return (
    <PageSection title="newsletter">
      <p>Emails I have sent.</p>

      {newsletters.length === 0 ? <p>nothing here yet.</p> : <LinkList items={newsletters} />}
    </PageSection>
  );
}
