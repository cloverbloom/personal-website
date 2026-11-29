import { LinkList } from "@/components/link-list";
import { PageSection } from "@/components/page-section";
import { checkIns } from "@/data/check-ins";

export default function CheckInsPage() {
  return (
    <PageSection title="CHECK-INS">
      <p>Random video recordings from whenever I feel inspired.</p>

      <LinkList items={checkIns} />
    </PageSection>
  );
}
