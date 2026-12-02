export type NavItem = {
  href: string;
  label: string;
  /** Home renders as an icon. The label is screen-reader text. */
  icon?: "home";
};

export const navItems: NavItem[] = [
  { href: "/", label: "home", icon: "home" },
  { href: "/youtube", label: "youtube" },
  { href: "/newsletter", label: "newsletter" },
  { href: "/projects", label: "projects" },
  { href: "/photos", label: "photos" },
  { href: "/vault", label: "vault" },
  // { href: "/journaling", label: "journaling" },
];
