export type NavItem = {
  href: string;
  label: string;
  /** Home renders as an icon. The label is screen-reader text. */
  icon?: "home";
};

export const navItems: NavItem[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/youtube", label: "YouTube" },
  { href: "/newsletter", label: "Newsletter" },
  { href: "/vault", label: "Vault" },
  // { href: "/projects", label: "Projects" },
  // { href: "/journaling", label: "Journaling" },
];
