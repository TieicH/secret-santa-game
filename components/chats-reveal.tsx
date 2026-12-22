"use client";

import { useState, useTransition } from "react";
import type { Thread } from "@/lib/action-state";

export function ChatsReveal({ load }: { load: () => Promise<Thread[]> }) {
  const [asking, setAsking] = useState(false);
  const [threads, setThreads] = useState<Thread[] | null>(null);
  const [pending, startTransition] = useTransition();

  if (threads) {
    return (
      <div className="flex flex-col items-start gap-4">
        {threads.length === 0 && <p>Todavía nadie ha escrito.</p>}
        {threads.map((thread) => (
          <div key={thread.giver} className="flex w-full flex-col gap-2">
            <h3 className="text-lg break-words">
              {thread.giver} <span className="text-muted">le regala a</span> {thread.receiver}
            </h3>
            <ol className="flex max-h-60 flex-col gap-2 overflow-y-auto overscroll-contain rounded-lg border border-line p-3">
              {thread.messages.map((message) => (
                <li
                  key={message.id}
                  className={`flex max-w-[85%] flex-col gap-1 ${message.fromGiver ? "items-end self-end" : "items-start self-start"}`}
                >
                  <span className="text-xs text-muted">
                    {message.fromGiver ? thread.giver : thread.receiver}
                  </span>
                  <p
                    className={`max-w-full rounded-xl px-4 py-2 break-words whitespace-pre-wrap ${
                      message.fromGiver ? "bg-accent text-white" : "bg-paper"
                    }`}
                  >
                    {message.body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        ))}
        <button type="button" className="btn-link" onClick={() => setThreads(null)}>
          Ocultar
        </button>
      </div>
    );
  }

  if (!asking) {
    return (
      <button type="button" className="btn-link self-start" onClick={() => setAsking(true)}>
        Ver los mensajes
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm">Vas a ver quién le escribe a quién, también quién te regala a ti.</p>
      <span className="flex gap-4">
        <button
          type="button"
          className="btn"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              setThreads(await load());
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
