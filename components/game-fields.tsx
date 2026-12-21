import type { games } from "@/db/schema";
import { CURRENCIES } from "@/lib/format";

type Game = Pick<
  typeof games.$inferSelect,
  "name" | "eventDate" | "minAmount" | "maxAmount" | "currency"
>;

export function GameFields({ game }: { game?: Game }) {
  return (
    <>
      <label className="field">
        Nombre del juego
        <input name="name" required maxLength={80} defaultValue={game?.name} placeholder="Navidad en casa" />
      </label>
      <label className="field">
        Fecha de entrega
        <input name="eventDate" type="date" required defaultValue={game?.eventDate} />
      </label>
      <div className="grid grid-cols-3 gap-3">
        <label className="field">
          Mínimo
          <input name="minAmount" type="number" min={0} step={1} required defaultValue={game?.minAmount} />
        </label>
        <label className="field">
          Máximo
          <input name="maxAmount" type="number" min={0} step={1} required defaultValue={game?.maxAmount} />
        </label>
        <label className="field">
          Moneda
          <select key={game?.currency} name="currency" defaultValue={game?.currency ?? "USD"}>
            {CURRENCIES.map((currency) => (
              <option key={currency}>{currency}</option>
            ))}
          </select>
        </label>
      </div>
    </>
  );
}
