export type Project = {
  name: string;
  href: string;
  /** Optional one-line description, shown under the link. */
  description?: string;
};

export const projects: Project[] = [
  {
    name: "Cloverbloom",
    href: "https://www.cloverbloom.co",
  },
];
