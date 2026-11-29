import type { Metadata } from "next";
import Image from "next/image";

import personalSignature from "@/assets/images/signature.webp";
import { HomepagePhoto } from "@/components/homepage-photo";
import { PageSection } from "@/components/page-section";

export const metadata: Metadata = {
  title: { absolute: "Garrett Nelson" },
  description: "Welcome!",
};

export default function HomePage() {
  return (
    <PageSection title="GARRETT NELSON">
      <p>Still loading the life story...</p>

      <HomepagePhoto />

      <p>Cheers,</p>

      <Image
        src={personalSignature}
        alt="Signature"
        className="w-1/5 mx-auto rounded-lg object-cover"
        style={{ height: "auto" }}
      />
    </PageSection>
  );
}
