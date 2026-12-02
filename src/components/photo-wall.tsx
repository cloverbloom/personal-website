"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";

import type { Photo } from "@/data/photos";
import { columnStacks } from "@/lib/photo-layout";

const walls = [
  { columns: 1, className: "lg:hidden", sizes: "(min-width: 1024px) 1px, 100vw" },
  { columns: 3, className: "hidden lg:block", sizes: "(min-width: 1024px) 30vw, 1px" },
] as const;

export function PhotoWall({ photos }: { photos: readonly Photo[] }) {
  const [active, setActive] = useState<Photo | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const columns = useMemo(
    () => walls.map((wall) => ({ ...wall, stacks: columnStacks(photos, wall.columns) })),
    [photos],
  );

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

  return (
    <>
      {columns.map((wall) => (
        <div key={wall.columns} className={wall.className}>
          <div className="flex items-start gap-3">
            {wall.stacks.map((stack, index) => (
              <div key={index} className="flex min-w-0 flex-1 flex-col gap-3">
                {stack.map((photo) => (
                  <PhotoTile
                    key={photo.src}
                    photo={photo}
                    sizes={wall.sizes}
                    onOpen={setActive}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}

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
            <div className="relative h-[82vh] w-[90vw]" onClick={(event) => event.stopPropagation()}>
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
  photo,
  sizes,
  onOpen,
}: {
  photo: Photo;
  sizes: string;
  onOpen: (photo: Photo) => void;
}) {
  return (
    <figure>
      <button
        type="button"
        className="group relative block w-full cursor-zoom-in overflow-hidden rounded-sm border-0 bg-transparent p-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2154D6]"
        style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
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
