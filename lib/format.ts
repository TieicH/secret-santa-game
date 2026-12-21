export const CURRENCIES = ["USD", "EUR", "PEN", "MXN", "COP", "CLP", "ARS", "BOB", "UYU", "GTQ"];

export const formatDate = (date: string) =>
  new Intl.DateTimeFormat("es", { dateStyle: "full", timeZone: "UTC" }).format(new Date(date));

export const formatRange = (min: number, max: number, currency: string) => {
  const format = (value: number) => value.toLocaleString("es");
  return min === max ? `${format(min)} ${currency}` : `${format(min)} a ${format(max)} ${currency}`;
};
