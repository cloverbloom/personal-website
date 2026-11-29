import type { Metadata } from "next";

import { LinkList } from "@/components/link-list";
import { PageSection } from "@/components/page-section";
import { checkIns } from "@/data/check-ins";

export const metadata: Metadata = {
  title: "Vault",
  description: "A personal archive of Garrett Nelson's check-ins.",
};

export default function VaultPage() {
  return (
    <PageSection title="VAULT">
      <p>A personal archive.</p>

      <p>Random video recordings from whenever I feel inspired.</p>

      <LinkList items={checkIns} />
    </PageSection>
  );
}
