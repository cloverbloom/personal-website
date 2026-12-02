import type { Metadata } from "next";
import { IBM_Plex_Mono } from "next/font/google";

import { PageSection } from "@/components/page-section";
import { PhotoWall } from "@/components/photo-wall";
import { photos } from "@/data/photos";

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-ibm-plex-mono",
});

export const metadata: Metadata = {
  title: "photos",
  description: "Photos Garrett Nelson has taken.",
};

export default function PhotosPage() {
  return (
    <PageSection title="photos" fullWidth={photos.length > 0}>
      {photos.length === 0 ? (
        <p>nothing here yet.</p>
      ) : (
        <div className={ibmPlexMono.variable}>
          <PhotoWall photos={photos} />
        </div>
      )}
    </PageSection>
  );
}
