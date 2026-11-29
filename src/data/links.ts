export type SiteLink = {
  title: string;
  href: string;
  /** When set, the link opens in a new tab. */
  openInNewTab?: boolean;
  /** Renders the title in red. */
  favorite?: boolean;
};
