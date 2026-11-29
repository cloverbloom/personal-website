import { LinkList } from "@/components/link-list";
import { PageSection } from "@/components/page-section";
import { contentLinks } from "@/data/content-i-like";

export default function ContentPage() {
  return (
    <PageSection title="CONTENT I LIKE">
      <p>
        My favorites are highlighted in <span style={{ color: "red" }}>red</span>.
      </p>

      <LinkList items={contentLinks} />
    </PageSection>
  );
}
