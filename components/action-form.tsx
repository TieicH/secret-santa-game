"use client";

import { useActionState, useState, type ReactNode } from "react";
import type { ActionState } from "@/lib/action-state";

type Props = {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  submit: string;
  confirm?: string;
  variant?: "primary" | "link";
  className?: string;
  children?: ReactNode;
};

export function ActionForm({
  action,
  submit,
  confirm,
  variant = "primary",
  className,
  children,
}: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const [asking, setAsking] = useState(false);
  const button = variant === "primary" ? "btn" : "btn-link";

  return (
    <form action={formAction} onSubmit={() => setAsking(false)} className={className}>
      {children}
      {confirm && !asking ? (
        <button key="ask" type="button" className={button} disabled={pending} onClick={() => setAsking(true)}>
          {submit}
        </button>
      ) : (
        <>
          {confirm && <p className="text-sm">{confirm}</p>}
          <span className="flex flex-wrap items-center gap-4">
            <button key="submit" className={button} disabled={pending}>
              {confirm ? "Sí, confirmar" : submit}
            </button>
            {confirm && (
              <button type="button" className="btn-link" onClick={() => setAsking(false)}>
                No
              </button>
            )}
          </span>
        </>
      )}
      {state.error && (
        <p role="alert" className="text-sm font-medium text-berry">
          {state.error}
        </p>
      )}
    </form>
  );
}
