export type Email = {
  title: string;
  href: string;
  /** Shown after the title when set. */
  date?: string;
};

/** Sent emails to list on /emails. Leave this empty until there is a real link. */
export const emails: Email[] = [];
