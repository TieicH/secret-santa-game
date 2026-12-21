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
    <ul className="flex flex-col gap-3">
      {items.map((wish) => (
        <li key={wish.id} className="flex items-start gap-3 rounded-lg bg-paper p-4">
          <svg
            viewBox="0 0 24 24"
            aria-hidden
            className="mt-0.5 size-6 shrink-0 fill-none stroke-accent stroke-2 [stroke-linejoin:round]"
          >
            <path d="M3 8h18v4H3zM5 12h14v9H5zM12 8v13M12 8C9 8 7 7 7 5s4-3 5 3c1-6 5-5 5-3s-2 3-5 3" />
          </svg>
          <div className="min-w-0 flex-1">
            <p className="text-lg leading-snug font-medium break-words">{wish.text}</p>
            {wish.notes && <p className="text-sm break-words whitespace-pre-line text-muted">{wish.notes}</p>}
            {wish.url && (
              <a href={wish.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block max-w-full rounded-lg border border-accent bg-card px-3 py-1.5 text-sm font-medium break-words text-accent hover:bg-accent hover:text-white">
                Ver en {new URL(wish.url).hostname.replace(/^www\./, "")}
              </a>
            )}
          </div>
          {renderAction?.(wish)}
        </li>
      ))}
    </ul>
  );
}
