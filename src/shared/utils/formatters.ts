export function capitalize(text: string) {
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatCurrency(value: number, options?: { showSymbol?: boolean }) {
  const safeValue = Number.isFinite(value) ? value : 0;
  const formatted = safeValue.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return options?.showSymbol === false ? formatted : `R$ ${formatted}`;
}

export function formatPercent(value: number) {
  const safeValue = Number.isFinite(value) ? value : 0;
  return `${Math.round(clamp(safeValue, 0, 1) * 100)}%`;
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function percentWidth(value: number): `${number}%` {
  return `${Math.round(clamp(value, 0, 1) * 100)}%`;
}
