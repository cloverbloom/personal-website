import Link from "next/link";

export type LinkListItem = {
  title: string;
  href: string;
  date?: string;
  detail?: string;
};

export function LinkList({ items }: { items: readonly LinkListItem[] }) {
  if (items.length === 0) {
    return null;
  }

  return (
    <ul className="list-disc pl-8">
      {items.map((item) => {
        const external = item.href.startsWith("http");
        const label = item.date ? `${item.title} (${item.date})` : item.title;

        return (
          <li key={`${item.href}-${item.title}`}>
            <Link
              href={item.href}
              rel={external ? "noopener noreferrer" : undefined}
              target={external ? "_blank" : undefined}
            >
              {label}
            </Link>
            {item.detail ? (
              <span className="block text-muted-foreground paragraph">{item.detail}</span>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
