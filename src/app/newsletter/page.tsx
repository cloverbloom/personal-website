import type { Metadata } from "next";

import { LinkList } from "@/components/link-list";
import { PageSection } from "@/components/page-section";
import { SubscribeForm } from "@/components/subscribe-form";
import { newsletters } from "@/data/newsletter";

export const metadata: Metadata = {
  title: "newsletter",
  description: "Garrett Nelson's newsletter.",
};

export default function NewsletterPage() {
  return (
    <PageSection title="newsletter">
      <p>This is where my newsletter lives.</p>

      <p>I send emails when I have big updates. You can sign up here.</p>

      <SubscribeForm />

      <LinkList items={newsletters} />
    </PageSection>
  );
}
