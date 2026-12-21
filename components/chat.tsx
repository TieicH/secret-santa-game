import type { ActionState } from "@/lib/action-state";
import type { ChatMessage } from "@/lib/chat";
import { ActionForm } from "./action-form";

type Props = {
  title: string;
  hint: string;
  otherName: string;
  messages: ChatMessage[];
  send: (state: ActionState, form: FormData) => Promise<ActionState>;
};

export function Chat({ title, hint, otherName, messages, send }: Props) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <p className="text-sm text-muted">{hint}</p>
      {messages.length > 0 && (
        // Reversed column: keeps the scroll pinned to the newest message.
        <div className="flex max-h-60 flex-col-reverse overflow-y-auto overscroll-contain rounded-lg border border-line p-3 [scrollbar-color:var(--color-muted)_transparent] [scrollbar-width:thin]" tabIndex={0} aria-label={title}>
          <ol className="flex flex-col gap-2">
            {messages.map((message) => (
              <li
                key={message.id}
                className={`max-w-[85%] rounded-xl px-4 py-2 break-words whitespace-pre-wrap ${
                  message.mine ? "self-end bg-pine text-white" : "self-start bg-paper"
                }`}
              >
                <span className="sr-only">{message.mine ? "Tú: " : `${otherName}: `}</span>
                {message.body}
              </li>
            ))}
          </ol>
        </div>
      )}
      <ActionForm action={send} submit="Enviar" className="flex flex-col items-start gap-3">
        <label className="field w-full">
          Mensaje
          <textarea name="body" rows={2} required maxLength={500} />
        </label>
      </ActionForm>
    </section>
  );
}
