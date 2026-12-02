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

const GAP = 0.018;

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
  const landscape = photo.width >= photo.height;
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

/**
 * Packs photos into a masonry collage. Placement is a pure function of the
 * photo list and column count, so the server and client render the same wall.
 */
export function layoutPhotos(photos: readonly Photo[], columns: number): PhotoLayout {
  const colWidth = (1 - GAP * (columns - 1)) / columns;
  const heights = Array.from({ length: columns }, () => 0);
  const tiles: PlacedPhoto[] = [];

  photos.forEach((photo, index) => {
    const seed = hash(photo.src, index);
    let span = desiredSpan(photo, columns, seed);
    let col = span === 1 ? shortestColumn(heights) : 0;

    if (span > 1) {
      let bestCol = 0;
      let bestScore = Number.POSITIVE_INFINITY;
      let bestUneven = 0;
      for (let c = 0; c <= columns - span; c++) {
        const slot = spanTop(heights, c, span);
        const score = slot.top + slot.uneven * 3;
        if (score < bestScore) {
          bestScore = score;
          bestCol = c;
          bestUneven = slot.uneven;
        }
      }
      if (photo.size !== "lg" && bestUneven > colWidth * 0.5) {
        span = 1;
        col = shortestColumn(heights);
      } else {
        col = bestCol;
      }
    }

    const top = spanTop(heights, col, span).top;
    const boundLeft = col * (colWidth + GAP);
    const boundWidth = span * colWidth + (span - 1) * GAP;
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
    const captionHeight = photo.caption || photo.date ? 0.07 : 0;
    const tileHeight = imageHeight + captionHeight;
    const bottomGap = GAP * (0.62 + (seed % 4) * 0.16);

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
  });

  return {
    tiles,
    height: round(Math.max(0, ...heights)),
  };
}
