"use client";

import { useState, useTransition } from "react";
import type { Pair } from "@/lib/action-state";

export function PairsReveal({ load }: { load: () => Promise<Pair[]> }) {
  const [asking, setAsking] = useState(false);
  const [pairs, setPairs] = useState<Pair[] | null>(null);
  const [pending, startTransition] = useTransition();

  if (pairs) {
    return (
      <div className="flex flex-col items-start gap-3">
        <ul className="w-full divide-y divide-line">
          {pairs.map((pair) => (
            <li key={pair.giver} className="py-2 break-words">
              <strong>{pair.giver}</strong> le regala a <strong>{pair.receiver}</strong>
            </li>
          ))}
        </ul>
        <button type="button" className="btn-link" onClick={() => setPairs(null)}>
          Ocultar
        </button>
      </div>
    );
  }

  if (!asking) {
    return (
      <button type="button" className="btn-link self-start" onClick={() => setAsking(true)}>
        Ver quién le regala a quién
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm">Si tú también juegas, vas a ver quién te regala a ti.</p>
      <span className="flex gap-4">
        <button
          type="button"
          className="btn"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const loaded = await load();
              setPairs(loaded);
              setAsking(false);
            })
          }
        >
          Sí, mostrar
        </button>
        <button type="button" className="btn-link" onClick={() => setAsking(false)}>
          No
        </button>
      </span>
    </div>
  );
}
