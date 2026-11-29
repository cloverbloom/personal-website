import Link from "next/link";

import type { SiteLink } from "@/data/links";

export function LinkList({ items }: { items: readonly SiteLink[] }) {
  return (
    <ul className="list-disc pl-8">
      {items.map((item) => (
        <li key={`${item.href}-${item.title}`}>
          <Link
            href={item.href}
            rel="noopener noreferrer"
            target={item.openInNewTab ? "_blank" : undefined}
            style={item.favorite ? { textDecorationColor: "red" } : undefined}
          >
            {item.favorite ? <span style={{ color: "red" }}>{item.title}</span> : item.title}
          </Link>
        </li>
      ))}
    </ul>
  );
}
