export function parseCurrencyInput(input: string) {
  // Remove formatting characters to get only digits
  const cleanValue = input.replace(/[^\d]/g, "");
  if (!cleanValue) return null;

  // Convert to number (cents to decimals)
  const parsed = Number(cleanValue) / 100;
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Formats a string of digits into a Brazilian currency mask (e.g., "300000" -> "3.000,00")
 */
export function formatInputAsCurrency(text: string) {
  const digits = text.replace(/[^\d]/g, "");
  if (!digits) return "";

  const value = Number(digits) / 100;
  return value.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function parsePositiveCurrencyInput(input: string) {
  const value = parseCurrencyInput(input);
  return value !== null && value > 0 ? value : null;
}

export function parsePositiveIntegerInput(input: string) {
  const normalized = input.trim().replace(/[^\d]/g, "");
  if (!normalized) return null;

  const parsed = Number(normalized);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}
