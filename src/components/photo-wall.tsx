import Image from "next/image";

import type { Photo } from "@/data/photos";
import { columnStacks } from "@/lib/photo-layout";

const walls = [
  { columns: 1, className: "lg:hidden", sizes: "(min-width: 1024px) 1px, 100vw" },
  { columns: 3, className: "hidden lg:block", sizes: "(min-width: 1024px) 30vw, 1px" },
] as const;

export function PhotoWall({ photos }: { photos: readonly Photo[] }) {
  return (
    <>
      {walls.map((wall) => (
        <div key={wall.columns} className={wall.className}>
          <div className="flex items-start gap-3">
            {columnStacks(photos, wall.columns).map((stack, index) => (
              <div key={index} className="flex min-w-0 flex-1 flex-col gap-3">
                {stack.map((photo) => (
                  <PhotoTile key={photo.src} photo={photo} sizes={wall.sizes} />
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

function PhotoTile({ photo, sizes }: { photo: Photo; sizes: string }) {
  return (
    <figure>
      <div
        className="relative w-full overflow-hidden rounded-sm"
        style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
      >
        <Image src={photo.src} alt={photo.alt} fill sizes={sizes} className="object-cover" />
      </div>
      <Caption photo={photo} />
    </figure>
  );
}

const captionFont = {
  fontFamily: "var(--font-ibm-plex-mono), ui-monospace, monospace",
} as const;

function Caption({ photo }: { photo: Photo }) {
  const className = "mt-1 flex gap-3 overflow-hidden text-[11px] lowercase leading-4 text-neutral-800";

  if (photo.description) {
    return (
      <figcaption className={className} style={captionFont}>
        <span className="truncate">{photo.description}</span>
      </figcaption>
    );
  }

  return (
    <figcaption className={`${className} justify-between`} style={captionFont}>
      <span className="truncate">{photo.location}</span>
      <span className="shrink-0">{photo.date}</span>
    </figcaption>
  );
}
