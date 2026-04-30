import { COMPRA_CATEGORIAS, normalizeCategoria } from "@/src/features/dividas/domain/categories";

import type { ResultadoLeituraFatura } from "../types";

function toDateValue(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function criarResultadoFaturaSimulado(): ResultadoLeituraFatura {
  const hoje = new Date();
  const mesReferencia = toDateValue(startOfMonth(hoje));
  const baseDate = new Date(hoje.getFullYear(), hoje.getMonth(), 3);

  const itens = [
    {
      clientId: "mock-1",
      descricao: "Mercado bairro",
      dataCompra: toDateValue(baseDate),
      valor: 248.9,
      totalParcelas: 1,
      parcelaAtual: null,
      categoria: normalizeCategoria("Mercado"),
      confianca: 0.96,
      selecionado: true,
    },
    {
      clientId: "mock-2",
      descricao: "Farmacia",
      dataCompra: toDateValue(addDays(baseDate, 4)),
      valor: 83.42,
      totalParcelas: 1,
      parcelaAtual: null,
      categoria: normalizeCategoria("Saude"),
      confianca: 0.91,
      selecionado: true,
    },
    {
      clientId: "mock-3",
      descricao: "Curso online",
      dataCompra: toDateValue(addDays(baseDate, 9)),
      valor: 120,
      totalParcelas: 6,
      parcelaAtual: 2,
      categoria: normalizeCategoria("Educacao"),
      confianca: 0.78,
      selecionado: true,
    },
    {
      clientId: "mock-4",
      descricao: "Transacao pouco legivel",
      dataCompra: toDateValue(addDays(baseDate, 12)),
      valor: 59.99,
      totalParcelas: 1,
      parcelaAtual: null,
      categoria: COMPRA_CATEGORIAS[COMPRA_CATEGORIAS.length - 1],
      confianca: 0.52,
      selecionado: false,
    },
  ];

  return {
    nomeArquivo: "fatura-exemplo.pdf",
    tipoArquivo: "manual",
    mesReferencia,
    vencimentoDetectado: toDateValue(new Date(hoje.getFullYear(), hoje.getMonth(), 10)),
    totalDetectado: itens.reduce((total, item) => total + item.valor, 0),
    itens,
  };
}
