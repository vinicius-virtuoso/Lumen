import type { LocaleMessages } from "./i18n";

/** Portuguese for the beUI strings the app shows or announces. A module constant, so the provider's value stays stable. */
export const ptMessages: LocaleMessages = {
  animatedToastStack: { dismiss: "Dispensar aviso", region: "Notificações" },
  themeToggle: { switchToLight: "Mudar para o tema claro", switchToDark: "Mudar para o tema escuro" },
};

/** Shared by every chart through its `labels` prop. */
export const chartLabels = {
  noData: "Sem dados",
  missing: "sem dado",
  dataCaption: "Dados de {label}",
  category: "Categoria",
  total: "Total",
  series: "Série",
  seriesValue: "{name} {value}",
  totalValue: "Total {value}",
} as const;
