import type { Photo } from "@/data/photos";

export type PlacedPhoto = {
  photo: Photo;
  index: number;
  /** Fractions of the wall width. */
  left: number;
  top: number;
  width: number;
  height: number;
  imageHeight: number;
};

export type PhotoLayout = {
  tiles: PlacedPhoto[];
  /** Wall height as a fraction of its width. */
  height: number;
};

/** Original gutter, as a fraction of the wall width. */
const GAP = 0.018;

export type LayoutOptions = {
  /** Horizontal and base vertical gutter, as a fraction of the wall width. */
  gap?: number;
  /** Caption row reserved under every photo, as a fraction of the wall width. */
  caption?: number;
};

function hash(src: string, index: number): number {
  let h = 2166136261 ^ (index + 1);
  for (let i = 0; i < src.length; i++) {
    h ^= src.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function round(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function desiredSpan(photo: Photo, columns: number, seed: number): number {
  if (columns < 2 || photo.size === "sm") return 1;
  if (photo.size === "lg") return 2;
  const landscape = photo.width > photo.height;
  if (!landscape) return 1;
  if (columns >= 3 && seed % 4 === 0) return 2;
  if (columns === 2 && seed % 5 === 0) return 2;
  return 1;
}

function shortestColumn(heights: number[]): number {
  let col = 0;
  for (let i = 1; i < heights.length; i++) {
    if (heights[i] < heights[col]) col = i;
  }
  return col;
}

function spanTop(heights: number[], col: number, span: number): { top: number; uneven: number } {
  let top = 0;
  let low = Number.POSITIVE_INFINITY;
  for (let i = 0; i < span; i++) {
    top = Math.max(top, heights[col + i]);
    low = Math.min(low, heights[col + i]);
  }
  return { top, uneven: top - low };
}

function bestSpan(heights: number[], span: number): { col: number; uneven: number } {
  let col = 0;
  let bestScore = Number.POSITIVE_INFINITY;
  let uneven = 0;
  for (let c = 0; c <= heights.length - span; c++) {
    const slot = spanTop(heights, c, span);
    const score = slot.top + slot.uneven * 3;
    if (score < bestScore) {
      bestScore = score;
      col = c;
      uneven = slot.uneven;
    }
  }
  return { col, uneven };
}

type Item = { photo: Photo; index: number };

/**
 * Packs photos into a masonry collage. Placement is a pure function of the
 * photo list and column count, so the server and client render the same wall.
 */
export function layoutPhotos(
  photos: readonly Photo[],
  columns: number,
  options: LayoutOptions = {},
): PhotoLayout {
  const gap = options.gap ?? GAP;
  const caption = options.caption ?? 0;
  const colWidth = (1 - gap * (columns - 1)) / columns;
  const heights = Array.from({ length: columns }, () => 0);
  const tiles: PlacedPhoto[] = [];

  function place(item: Item, span: number, col: number) {
    const { photo, index } = item;
    const seed = hash(photo.src, index);
    const top = spanTop(heights, col, span).top;
    const boundLeft = col * (colWidth + gap);
    const boundWidth = span * colWidth + (span - 1) * gap;
    let left = boundLeft;
    let width = boundWidth;

    if (span === 1 && (photo.size === "sm" || seed % 8 === 0)) {
      const scale = photo.size === "sm" ? 0.8 : 0.9;
      const spare = boundWidth * (1 - scale);
      const align = (seed % 3) / 2;
      width = boundWidth * scale;
      left = boundLeft + spare * align;
    } else if (span === 1) {
      const nudge = ((seed % 5) - 2) * colWidth * 0.02;
      if (nudge > 0) {
        left = boundLeft + nudge;
        width = boundWidth - nudge;
      } else {
        left = boundLeft;
        width = boundWidth + nudge;
      }
    }

    const imageHeight = width * (photo.height / photo.width);
    const tileHeight = imageHeight + caption;
    const bottomGap = gap * (0.62 + (seed % 4) * 0.16);

    for (let i = 0; i < span; i++) {
      heights[col + i] = top + tileHeight + bottomGap;
    }

    tiles.push({
      photo,
      index,
      left: round(left),
      top: round(top),
      width: round(width),
      height: round(tileHeight),
      imageHeight: round(imageHeight),
    });
  }

  if (columns < 3) {
    photos.forEach((photo, index) => {
      const seed = hash(photo.src, index);
      let span = desiredSpan(photo, columns, seed);
      let col = span === 1 ? shortestColumn(heights) : 0;

      if (span > 1) {
        const slot = bestSpan(heights, span);
        if (photo.size !== "lg" && slot.uneven > colWidth * 0.5) {
          span = 1;
          col = shortestColumn(heights);
        } else {
          col = slot.col;
        }
      }

      place({ photo, index }, span, col);
    });
  } else {
    const queue: Item[] = photos.map((photo, index) => ({ photo, index }));
    let guard = 0;
    while (queue.length > 0 && guard < photos.length * 4) {
      guard += 1;
      const item = queue[0];
      const seed = hash(item.photo.src, item.index);
      let span = desiredSpan(item.photo, columns, seed);

      if (span > 1) {
        const slot = bestSpan(heights, span);
        if (slot.uneven > gap * 1.25) {
          const filler = queue.findIndex((candidate, index) => {
            if (index === 0) return false;
            const fillerSeed = hash(candidate.photo.src, candidate.index);
            return desiredSpan(candidate.photo, columns, fillerSeed) === 1;
          });
          if (filler > 0) {
            const [next] = queue.splice(filler, 1);
            place(next, 1, shortestColumn(heights));
            continue;
          }
          span = 1;
        }
      }

      queue.shift();
      const col = span === 1 ? shortestColumn(heights) : bestSpan(heights, span).col;
      place(item, span, col);
    }
  }

  return {
    tiles,
    height: round(Math.max(0, ...heights)),
  };
}
