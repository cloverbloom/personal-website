export type Photo = {
  /** Path in `public/`, such as `/photos/name.jpg`. */
  src: string;
  alt: string;
  /** Shown under the image when set. */
  caption?: string;
  /** Shown with the caption when set. */
  date?: string;
};

/** Photos to show on /photos. Leave this empty until there is a real image. */
export const photos: Photo[] = [];
