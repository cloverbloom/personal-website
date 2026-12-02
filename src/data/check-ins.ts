export type CheckIn = {
  title: string;
  href: string;
  /** Calendar date, `YYYY-MM-DD`. Encoded as the vault memory address. */
  date?: string;
  /** Runtime label, such as `"10m"`. Encoded as one byte of minutes. */
  duration?: string;
};

export const checkIns: CheckIn[] = [
  {
    title: "check-in: july 12th, 2025",
    href: "https://youtu.be/p44Wr8PBQps",
    date: "2025-07-12",
    duration: "10m",
  },
  {
    title: "check-in: july 17th, 2025",
    href: "https://youtu.be/FPJEPo5kgm0",
    date: "2025-07-17",
    duration: "14m",
  },
  {
    title: "check-in: august 4th, 2025",
    href: "https://youtu.be/p2ryzCTziZw",
    date: "2025-08-04",
    duration: "17m",
  },
];
