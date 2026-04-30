export function parseCurrencyInput(input: string) {
  const value = input.trim().replace(/[^\d,.]/g, "");

  if (!value) return null;

  const lastComma = value.lastIndexOf(",");
  const lastDot = value.lastIndexOf(".");
  let normalized = value;

  if (lastComma > lastDot) {
    normalized = value.replace(/\./g, "").replace(",", ".");
  } else if (lastDot >= 0) {
    const dotParts = value.split(".");
    const lastPart = dotParts[dotParts.length - 1];
    const looksLikeThousands = dotParts.length > 2 || lastPart.length === 3;
    normalized = looksLikeThousands ? value.replace(/\./g, "") : value.replace(/,/g, "");
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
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
