const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

export const formatNumber = (value: number) => number.format(value);

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

/** The Brasília hour for a UTC hour (Brasília has had no daylight saving since 2019: fixed UTC-3). */
export const brasiliaHour = (utcHour: number) => String((((utcHour - 3) % 24) + 24) % 24).padStart(2, "0");
