import type { Metadata } from "next";

import { LinkList } from "@/components/link-list";
import { PageSection } from "@/components/page-section";
import { SubscribeForm } from "@/components/subscribe-form";
import { emails } from "@/data/emails";

export const metadata: Metadata = {
  title: "Emails",
  description: "Emails Garrett Nelson sends.",
};

export default function EmailsPage() {
  return (
    <PageSection title="EMAILS">
      <p>This is where my emails live.</p>

      <p>I send emails when I have big updates. You can sign up here.</p>

      <SubscribeForm />

      <LinkList items={emails} />
    </PageSection>
  );
}
