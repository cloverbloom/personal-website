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

export const videos: Video[] = [
  {
    title: "July 12th, 2025 (10m)",
    href: "https://youtu.be/p44Wr8PBQps",
  },
  {
    title: "July 17th, 2025 (14m)",
    href: "https://youtu.be/FPJEPo5kgm0",
  },
  {
    title: "August 4th, 2025 (17m)",
    href: "https://youtu.be/p2ryzCTziZw",
  },
];
