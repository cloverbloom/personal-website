export type Newsletter = {
  title: string;
  href: string;
  /** Shown after the title when set. */
  date?: string;
};

/** Sent newsletters to list on /newsletter. Leave this empty until there is a real link. */
export const newsletters: Newsletter[] = [];
