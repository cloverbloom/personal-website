import type { ReactNode } from "react";

export function PageSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="pt-8 w-4/5 md:w-2/5">
      <section className="paragraph space-y-8">
        <p className="title">{title}</p>
        {children}
      </section>
    </div>
  );
}
