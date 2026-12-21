import type { ReactNode } from "react";
import { Snow } from "./festive";

type Props = { tone: "pine" | "berry"; label: string; title: string; children: ReactNode };

export function Zone({ tone, label, title, children }: Props) {
  return (
    <section
      className={`overflow-hidden rounded-xl border-2 border-accent bg-card ${tone === "berry" ? "tone-berry" : ""}`}
    >
      <header className="relative isolate bg-accent px-5 py-4 text-white">
        <Snow />
        <p className="font-medium">{label}</p>
        <h2 className="text-4xl leading-tight break-words">{title}</h2>
      </header>
      <div className="flex flex-col divide-y divide-line px-5 *:py-5">{children}</div>
    </section>
  );
}
