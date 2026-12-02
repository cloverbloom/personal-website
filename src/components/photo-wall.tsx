"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";

import type { Photo } from "@/data/photos";
import { layoutPhotos, type PlacedPhoto } from "@/lib/photo-layout";

function tileSizes(
  layout: (typeof layouts)[number],
  tile: PlacedPhoto,
): string {
  if (layout.columns === 2) {
    return tile.width > 0.4 ? "(min-width: 1024px) 50vw, 100vw" : layout.sizes;
  }
  if (tile.width > 0.22) {
    return layout.columns === 6
      ? "(min-width: 1280px) 22vw, 1px"
      : "(min-width: 1280px) 1px, (min-width: 1024px) 28vw, 1px";
  }
  return layout.sizes;
}

/**
 * Desktop wall matches the vault memory listing, not the outer site container.
 * That panel is the content box minus the 300px inspector and the 24px gap.
 * Gap fractions keep the original ~0.018 gutter in pixels on that narrower wall.
 */
const layouts = [
  { columns: 2, className: "lg:hidden", sizes: "(min-width: 1024px) 1px, 50vw", gap: 0.018, caption: 0.05 },
  {
    columns: 5,
    className: "hidden lg:block xl:hidden w-[calc(100%-324px)]",
    sizes: "(min-width: 1280px) 1px, (min-width: 1024px) 16vw, 1px",
    gap: 0.0272,
    caption: 0.028,
  },
  {
    columns: 6,
    className: "hidden xl:block w-[calc(100%-324px)]",
    sizes: "(min-width: 1280px) 11vw, 1px",
    gap: 0.0245,
    caption: 0.022,
  },
] as const;

export function PhotoWall({ photos }: { photos: readonly Photo[] }) {
  const [active, setActive] = useState<Photo | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (active && !dialog.open) dialog.showModal();
    if (!active && dialog.open) dialog.close();
    document.body.style.overflow = active ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [active]);

  const walls = useMemo(
    () =>
      layouts.map((layout) => ({
        ...layout,
        placed: layoutPhotos(photos, layout.columns, { gap: layout.gap, caption: layout.caption }),
      })),
    [photos],
  );

  return (
    <>
      {walls.map((layout) => {
        const placed = layout.placed;
        return (
          <div key={layout.columns} className={layout.className}>
            <div className="relative w-full" style={{ aspectRatio: `1 / ${placed.height}` }}>
              {placed.tiles.map((tile) => (
                <PhotoTile
                  key={`${tile.photo.src}-${tile.index}`}
                  tile={tile}
                  wallHeight={placed.height}
                  sizes={tileSizes(layout, tile)}
                  onOpen={setActive}
                />
              ))}
            </div>
          </div>
        );
      })}

      <dialog
        ref={dialogRef}
        aria-label={active ? active.alt : "photo"}
        className="m-0 h-dvh max-h-none w-screen max-w-none items-center justify-center border-0 bg-white p-8 open:flex"
        onClose={() => setActive(null)}
        onClick={() => setActive(null)}
      >
        {active ? (
          <>
            <button
              type="button"
              className="absolute top-6 right-8 border-0 bg-transparent p-0 paragraph text-[#2154D6]"
              onClick={() => setActive(null)}
            >
              close
            </button>
            <div
              className="relative h-[82vh] w-[90vw]"
              onClick={(event) => event.stopPropagation()}
            >
              <Image
                src={active.src}
                alt={active.alt}
                fill
                sizes="90vw"
                className="object-contain"
                priority
              />
            </div>
          </>
        ) : null}
      </dialog>
    </>
  );
}

function PhotoTile({
  tile,
  wallHeight,
  sizes,
  onOpen,
}: {
  tile: PlacedPhoto;
  wallHeight: number;
  sizes: string;
  onOpen: (photo: Photo) => void;
}) {
  const { photo } = tile;
  const imageShare = tile.height === 0 ? 1 : tile.imageHeight / tile.height;
  const captionShare = 1 - imageShare;

  return (
    <figure
      className="absolute"
      style={{
        left: `${tile.left * 100}%`,
        top: `${(tile.top / wallHeight) * 100}%`,
        width: `${tile.width * 100}%`,
        height: `${(tile.height / wallHeight) * 100}%`,
      }}
    >
      <button
        type="button"
        className="group relative block w-full cursor-zoom-in overflow-hidden rounded-md border-0 bg-transparent p-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2154D6]"
        style={{ height: `${imageShare * 100}%` }}
        onClick={() => onOpen(photo)}
        aria-label={`enlarge ${photo.alt}`}
      >
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes={sizes}
          className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-[1.03]"
        />
      </button>
      <Caption photo={photo} share={captionShare} />
    </figure>
  );
}

const captionFont = {
  fontFamily: "var(--font-ibm-plex-mono), ui-monospace, monospace",
} as const;

function Caption({ photo, share }: { photo: Photo; share: number }) {
  const className = "flex items-end gap-3 overflow-hidden text-[11px] lowercase leading-4 text-neutral-800";

  if (photo.description) {
    return (
      <figcaption className={className} style={{ ...captionFont, height: `${share * 100}%` }}>
        <span className="truncate">{photo.description}</span>
      </figcaption>
    );
  }

  return (
    <figcaption className={`${className} justify-between`} style={{ ...captionFont, height: `${share * 100}%` }}>
      <span className="truncate">{photo.location}</span>
      <span className="shrink-0">{photo.date}</span>
    </figcaption>
  );
}
