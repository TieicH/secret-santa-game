import type { ReactNode } from "react";
import type { wishes } from "@/db/schema";

type Wish = typeof wishes.$inferSelect;

export function WishList({
  items,
  renderAction,
}: {
  items: Wish[];
  renderAction?: (wish: Wish) => ReactNode;
}) {
  return (
    <ul className="divide-y divide-line">
      {items.map((wish) => (
        <li key={wish.id} className="flex items-start justify-between gap-4 py-3">
          <div className="min-w-0">
            <p className="font-medium break-words">{wish.text}</p>
            {wish.notes && <p className="text-sm break-words text-muted">{wish.notes}</p>}
            {wish.url && (
              <a href={wish.url} target="_blank" rel="noopener noreferrer" className="btn-link text-sm">
                Ver en {new URL(wish.url).hostname}
              </a>
            )}
          </div>
          {renderAction?.(wish)}
        </li>
      ))}
    </ul>
  );
}
