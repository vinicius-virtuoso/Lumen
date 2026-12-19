const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

export const formatNumber = (value: number) => number.format(value);

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));
