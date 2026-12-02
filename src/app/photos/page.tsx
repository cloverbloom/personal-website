import type { Metadata } from "next";
import Image from "next/image";

import { PageSection } from "@/components/page-section";
import { photos, type Photo } from "@/data/photos";

export const metadata: Metadata = {
  title: "photos",
  description: "Photos Garrett Nelson has taken.",
};

export default function PhotosPage() {
  return (
    <PageSection title="photos" fullWidth={photos.length > 0}>
      {photos.length === 0 ? <p>nothing here yet.</p> : <PhotoGrid photos={photos} />}
    </PageSection>
  );
}

function PhotoGrid({ photos }: { photos: readonly Photo[] }) {
  return (
    <ul className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
      {photos.map((photo) => (
        <li key={photo.src}>
          <figure className="space-y-2">
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg">
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
            {photo.caption || photo.date ? (
              <figcaption className="text-muted-foreground">
                {photo.caption}
                {photo.caption && photo.date ? " " : null}
                {photo.date ? `(${photo.date})` : null}
              </figcaption>
            ) : null}
          </figure>
        </li>
      ))}
    </ul>
  );
}
