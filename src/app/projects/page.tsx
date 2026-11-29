import type { Metadata } from "next";

import { LinkList } from "@/components/link-list";
import { PageSection } from "@/components/page-section";
import { projects } from "@/data/projects";

export const metadata: Metadata = {
  title: "projects",
  description: "Projects Garrett Nelson is building.",
};

export default function ProjectsPage() {
  return (
    <PageSection title="projects">
      <p>Things I&apos;m building.</p>

      <LinkList
        items={projects.map((project) => ({
          title: project.name,
          href: project.href,
          detail: project.description,
        }))}
      />
    </PageSection>
  );
}
