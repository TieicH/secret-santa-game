import type { ActionState } from "@/lib/action-state";
import type { ChatMessage } from "@/lib/chat";
import { ActionForm } from "./action-form";

type Props = {
  title: string;
  hint: string;
  empty: string;
  otherName: string;
  submit: string;
  messages: ChatMessage[];
  send: (state: ActionState, form: FormData) => Promise<ActionState>;
  remove?: (state: ActionState, form: FormData) => Promise<ActionState>;
};

export function Chat({ title, hint, empty, otherName, submit, messages, send, remove }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <h3>{title}</h3>
      <p className="text-sm text-muted">{hint}</p>
      {messages.length > 0 ? (
        // Reversed column: keeps the scroll pinned to the newest message.
        <div
          className="flex max-h-60 flex-col-reverse overflow-y-auto overscroll-contain rounded-lg border border-line p-3 [scrollbar-color:var(--color-muted)_transparent] [scrollbar-width:thin]"
          tabIndex={0}
          aria-label={title}
        >
          <ol className="flex flex-col gap-2">
            {messages.map((message, index) => (
              <li
                key={message.id}
                className={`flex max-w-[85%] flex-col gap-1 ${message.mine ? "items-end self-end" : "items-start self-start"}`}
              >
                {messages[index - 1]?.mine !== message.mine && (
                  <span className="text-xs text-muted first-letter:uppercase">{message.mine ? "Tú" : otherName}</span>
                )}
                <p
                  className={`max-w-full rounded-xl px-4 py-2 break-words whitespace-pre-wrap ${
                    message.mine ? "bg-accent text-white" : "bg-paper"
                  }`}
                >
                  {message.body}
                </p>
                {message.mine && remove && (
                  <ActionForm
                    action={remove}
                    submit="Borrar"
                    confirm="Se borra para los dos."
                    variant="link"
                    className="flex flex-col items-end gap-1 text-sm"
                  >
                    <input type="hidden" name="messageId" value={message.id} />
                  </ActionForm>
                )}
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <p className="rounded-lg bg-paper px-4 py-3 text-sm">{empty}</p>
      )}
      <ActionForm action={send} submit={submit} className="flex flex-col items-start gap-3">
        <label className="field w-full">
          Mensaje para {otherName}
          <textarea name="body" rows={2} required maxLength={500} />
        </label>
      </ActionForm>
    </div>
  );
}
