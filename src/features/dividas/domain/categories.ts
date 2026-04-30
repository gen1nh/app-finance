export const COMPRA_CATEGORIAS = [
  "Mercado",
  "Casa",
  "Transporte",
  "Saude",
  "Educacao",
  "Lazer",
  "Eletronicos",
  "Assinaturas",
  "Outros",
] as const;

export type CompraCategoria = (typeof COMPRA_CATEGORIAS)[number];

export function normalizeCategoria(value?: string | null): CompraCategoria {
  const normalized = value?.trim();
  const found = COMPRA_CATEGORIAS.find((categoria) => categoria === normalized);
  return found ?? "Outros";
}
