import type { Metadata } from "next";
import { IBM_Plex_Mono } from "next/font/google";

import { PageSection } from "@/components/page-section";
import { VaultMemory } from "@/components/vault-memory";
import { checkIns } from "@/data/check-ins";
import { buildVaultMemory } from "@/lib/vault-memory";

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "vault",
  description: "A personal archive of Garrett Nelson's check-ins.",
};

export default function VaultPage() {
  return (
    <PageSection title="vault" fullWidth>
      <VaultMemory memory={buildVaultMemory(checkIns)} fontVariable={ibmPlexMono.variable} />
    </PageSection>
  );
}
