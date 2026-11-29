import type { Metadata } from "next";
import Link from "next/link";

import { LinkList } from "@/components/link-list";
import { PageSection } from "@/components/page-section";
import { videos, youtubeChannel } from "@/data/youtube";

export const metadata: Metadata = {
  title: "youtube",
  description: "Videos Garrett Nelson makes.",
};

export default function YouTubePage() {
  return (
    <PageSection title="youtube">
      <p>Videos I make.</p>

      <p>
        <Link href={youtubeChannel.href} target="_blank" rel="noopener noreferrer">
          {youtubeChannel.label}
        </Link>
      </p>

      <LinkList items={videos} />
    </PageSection>
  );
}
