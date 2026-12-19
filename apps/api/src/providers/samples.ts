import { Widget } from "./report-provider";

const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const series = (values: number[]) => values.map((value, i) => ({ label: MONTHS[i], value }));
const points = (pairs: Array<[string, number]>) => pairs.map(([label, value]) => ({ label, value }));

/** Synthetic sample reports, keyed by the `externalRef` stored in the seed. All figures are invented. */
export const SAMPLES: Record<string, Widget[]> = {
  "sales-pipeline": [
    { kind: "kpi", title: "Receita prevista", data: points([["Total", 1284000]]) },
    { kind: "line", title: "Receita prevista por mês", data: series([82, 91, 88, 97, 104, 99, 108, 115, 112, 121, 127, 140]) },
    { kind: "bar", title: "Oportunidades por etapa", data: points([["Prospecção", 42], ["Qualificação", 31], ["Proposta", 18], ["Negociação", 9], ["Fechamento", 5]]) },
  ],
  "cash-flow": [
    { kind: "kpi", title: "Saldo atual", data: points([["Total", 436500]]) },
    { kind: "line", title: "Saldo mensal", data: series([310, 322, 301, 335, 349, 340, 362, 371, 385, 402, 419, 436]) },
    { kind: "bar", title: "Saídas por categoria", data: points([["Folha", 180], ["Fornecedores", 120], ["Impostos", 75], ["Marketing", 40], ["Outros", 25]]) },
  ],
  inventory: [
    { kind: "kpi", title: "Itens em estoque", data: points([["Total", 18240]]) },
    { kind: "line", title: "Entradas por mês", data: series([1210, 1180, 1320, 1290, 1405, 1360, 1480, 1450, 1520, 1495, 1580, 1640]) },
    { kind: "bar", title: "Prazo médio de entrega (dias)", data: points([["Sul", 3], ["Sudeste", 2], ["Centro-Oeste", 5], ["Nordeste", 6], ["Norte", 8]]) },
  ],
  "customer-satisfaction": [
    { kind: "kpi", title: "Nota média", data: points([["Total", 4.3]]) },
    { kind: "line", title: "Nota média por mês", data: series([4.0, 4.1, 4.1, 4.2, 4.2, 4.3, 4.2, 4.3, 4.4, 4.3, 4.4, 4.5]) },
    { kind: "bar", title: "Avaliações por nota", data: points([["1", 12], ["2", 18], ["3", 64], ["4", 210], ["5", 396]]) },
  ],
};

/** Stable pseudo-random numbers from a string, so a report always looks the same. */
function seeded(seed: string): () => number {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Fallback for reports created in the UI, which have no sample key. */
export function genericSample(seed: string): Widget[] {
  const next = seeded(seed);
  const between = (min: number, max: number) => Math.round(min + next() * (max - min));
  return [
    { kind: "kpi", title: "Indicador principal", data: points([["Total", between(1000, 90000)]]) },
    { kind: "line", title: "Evolução mensal", data: series(MONTHS.map(() => between(40, 160))) },
    { kind: "bar", title: "Distribuição por grupo", data: points(["A", "B", "C", "D"].map((l): [string, number] => [l, between(10, 100)])) },
  ];
}
