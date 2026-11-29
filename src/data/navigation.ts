export type NavItem = {
  href: string;
  label: string;
  /** Home renders as an icon. The label is screen-reader text. */
  icon?: "home";
  external?: boolean;
};

export const navItems: NavItem[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/content", label: "Content" },
  // { href: "/journaling", label: "Journaling" },
  { href: "/check-ins", label: "Check-Ins" },
  {
    href: "https://www.youtube.com/@garrettfnelson",
    label: "Newsletters",
    external: true,
  },
];
