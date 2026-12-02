import type { Photo } from "@/data/photos";

/**
 * Splits photos into equal-width columns. Each photo keeps its natural aspect
 * ratio, and the shortest column receives the next photo.
 */
export function columnStacks(photos: readonly Photo[], columns: number): Photo[][] {
  const stacks = Array.from({ length: columns }, () => [] as Photo[]);
  const heights = Array.from({ length: columns }, () => 0);

  for (const photo of photos) {
    let col = 0;
    for (let i = 1; i < columns; i++) {
      if (heights[i] < heights[col]) col = i;
    }
    stacks[col].push(photo);
    heights[col] += photo.height / photo.width;
  }

  return stacks;
}
