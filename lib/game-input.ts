import { CURRENCIES } from "./format";

export const readText = (form: FormData, key: string, maxLength: number) =>
  String(form.get(key) ?? "").trim().slice(0, maxLength);

export function readGame(form: FormData) {
  const name = readText(form, "name", 80);
  const eventDate = readText(form, "eventDate", 10);
  const minAmount = Number(form.get("minAmount") || NaN);
  const maxAmount = Number(form.get("maxAmount") || NaN);
  const currency = readText(form, "currency", 3);

  if (!name) return { error: "Ponle un nombre al juego." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate) || Number.isNaN(Date.parse(eventDate)))
    return { error: "La fecha no es válida." };
  if (![minAmount, maxAmount].every((n) => Number.isInteger(n) && n >= 0 && n <= 1_000_000_000))
    return { error: "Los montos deben ser números enteros." };
  if (maxAmount < minAmount) return { error: "El monto máximo no puede ser menor que el mínimo." };
  if (!CURRENCIES.includes(currency)) return { error: "Elige una moneda." };

  return { values: { name, eventDate, minAmount, maxAmount, currency } };
}
