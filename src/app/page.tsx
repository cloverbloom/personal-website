import type { Metadata } from "next";
import Image from "next/image";

import personalSignature from "@/assets/images/signature.webp";
import { HomepagePhoto } from "@/components/homepage-photo";
import { NowPlaying } from "@/components/now-playing";
import { PageSection } from "@/components/page-section";
import { SubscribeForm } from "@/components/subscribe-form";

export const metadata: Metadata = {
  title: { absolute: "garrett nelson" },
  description: "Welcome!",
};

export default function HomePage() {
  return (
    <PageSection title="garrett nelson">
      <p>Still loading the life story...</p>

      <NowPlaying />

      <p>I send emails when I have big updates. You can sign up here.</p>

      <SubscribeForm />

      <HomepagePhoto />

      <p>Cheers,</p>

      <Image
        src={personalSignature}
        alt="Signature"
        className="w-1/5 rounded-lg object-cover"
        style={{ height: "auto" }}
      />
    </PageSection>
  );
}
