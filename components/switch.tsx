"use client";

import { useOptimistic, useTransition } from "react";

type Props = { label: string; checked: boolean; onChange: (checked: boolean) => Promise<unknown> };

export function Switch({ label, checked, onChange }: Props) {
  const [shown, setShown] = useOptimistic(checked);
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={shown}
      disabled={pending}
      className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 text-left font-medium"
      onClick={() =>
        startTransition(async () => {
          setShown(!shown);
          await onChange(!shown);
        })
      }
    >
      {label}
      <span
        aria-hidden
        className={`flex h-7 w-12 shrink-0 rounded-full p-1 transition-colors ${shown ? "bg-accent" : "bg-muted"}`}
      >
        <span className={`size-5 rounded-full bg-white transition-transform ${shown ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}
