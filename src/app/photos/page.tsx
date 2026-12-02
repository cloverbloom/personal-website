import type { Metadata } from "next";

import { PageSection } from "@/components/page-section";
import { PhotoWall } from "@/components/photo-wall";
import { photos } from "@/data/photos";

export const metadata: Metadata = {
  title: "photos",
  description: "Photos Garrett Nelson has taken.",
};

export default function PhotosPage() {
  return (
    <PageSection title="photos" fullWidth={photos.length > 0}>
      {photos.length === 0 ? <p>nothing here yet.</p> : <PhotoWall photos={photos} />}
    </PageSection>
  );
}
