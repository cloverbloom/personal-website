export type Video = {
  title: string;
  href: string;
  /** Shown after the title when set. */
  date?: string;
};

export const youtubeChannel = {
  label: "YouTube channel",
  href: "https://www.youtube.com/@garrettfnelson",
};

/** Regular videos only. Check-ins live in src/data/check-ins.ts. */
export const videos: Video[] = [];
