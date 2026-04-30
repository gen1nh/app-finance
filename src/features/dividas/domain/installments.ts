import type { Divida } from "../types";

export type ProjecaoMensal = {
  key: string;
  label: string;
  total: number;
  comprasAtivas: number;
};

export type CartaoCalendarioFatura = {
  dia_fechamento: number | null;
  dia_vencimento: number;
};

export type PrimeiraFaturaCalculada = {
  dataVencimento: Date;
  diaFechamentoUsado: number;
  diaVencimentoUsado: number;
  compraAposFechamento: boolean;
  fechamentoEstimado: boolean;
};

function toCents(value: number) {
  return Math.round(value * 100);
}

export function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function parseDateOnly(value: string | null) {
  if (!value) return null;

  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return null;

  return new Date(year, month - 1, day);
}

function clampDay(year: number, monthIndex: number, day: number) {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return Math.min(Math.max(day, 1), lastDay);
}

function dateWithSafeDay(year: number, monthIndex: number, day: number) {
  return new Date(year, monthIndex, clampDay(year, monthIndex, day));
}

export function toDateOnly(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function mesReferenciaValue(date = new Date()) {
  return toDateOnly(startOfMonth(date));
}

function monthsBetween(start: Date, end: Date) {
  return (
    (end.getFullYear() - start.getFullYear()) * 12 +
    end.getMonth() -
    start.getMonth()
  );
}

function getParcelaIndexNoMes(divida: Divida, mesReferencia: Date) {
  const primeiraFatura = getPrimeiraFaturaDate(divida);
  const mes = startOfMonth(mesReferencia);
  return monthsBetween(primeiraFatura, mes);
}

export function calcularValorParcela(valorTotal: number, totalParcelas: number) {
  if (!Number.isFinite(valorTotal) || totalParcelas <= 0) return 0;

  return Math.round(toCents(valorTotal) / totalParcelas) / 100;
}

export function calcularPrimeiraFaturaPorCompra(
  dataCompra: Date,
  cartao: CartaoCalendarioFatura
): PrimeiraFaturaCalculada {
  const diaVencimento = Math.min(Math.max(cartao.dia_vencimento, 1), 31);
  const fechamentoEstimado = cartao.dia_fechamento === null;
  const diaFechamento = Math.min(
    Math.max(cartao.dia_fechamento ?? Math.max(diaVencimento - 7, 1), 1),
    31
  );

  const fechamentoDoMes = dateWithSafeDay(
    dataCompra.getFullYear(),
    dataCompra.getMonth(),
    diaFechamento
  );
  const compraAposFechamento = dataCompra > fechamentoDoMes;
  const fechamentoMonthOffset = compraAposFechamento ? 1 : 0;
  const vencimentoDepoisDoFechamento =
    diaVencimento > diaFechamento ? 0 : 1;
  const vencimentoMonthOffset =
    fechamentoMonthOffset + vencimentoDepoisDoFechamento;
  const dataVencimento = dateWithSafeDay(
    dataCompra.getFullYear(),
    dataCompra.getMonth() + vencimentoMonthOffset,
    diaVencimento
  );

  return {
    dataVencimento,
    diaFechamentoUsado: diaFechamento,
    diaVencimentoUsado: diaVencimento,
    compraAposFechamento,
    fechamentoEstimado,
  };
}

export function calcularParcelasLancadas(divida: Divida, referencia = new Date()) {
  const parcelaIndex = getParcelaIndexNoMes(divida, referencia);

  if (parcelaIndex < 0) return 0;
  if (divida.recorrente) return parcelaIndex + 1;

  const totalParcelas = Math.max(divida.total_parcelas, 0);
  if (parcelaIndex >= totalParcelas) return totalParcelas;

  return parcelaIndex + 1;
}

export function calcularParcelasRestantes(divida: Divida, referencia = new Date()) {
  if (divida.recorrente) return 1;

  const totalParcelas = Math.max(divida.total_parcelas, 0);
  const parcelaIndex = getParcelaIndexNoMes(divida, referencia);

  if (parcelaIndex < 0) return totalParcelas;
  if (parcelaIndex >= totalParcelas) return 0;

  return Math.max(totalParcelas - parcelaIndex, 0);
}

export function getPrimeiraFaturaDate(divida: Divida, fallbackDate = new Date()) {
  return startOfMonth(parseDateOnly(divida.data_vencimento) ?? fallbackDate);
}

function getPrimeiraFaturaRawDate(divida: Divida, fallbackDate = new Date()) {
  return parseDateOnly(divida.data_vencimento) ?? fallbackDate;
}

export function formatarMesFatura(date: Date) {
  return startOfMonth(date).toLocaleDateString("pt-BR", {
    month: "short",
    year: "numeric",
  });
}

export function formatarPrimeiraFatura(divida: Divida) {
  return getPrimeiraFaturaRawDate(divida).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatarDataCompra(divida: Divida) {
  const dataCompra = parseDateOnly(divida.data_compra) ?? parseDateOnly(divida.created_at);
  return (dataCompra ?? new Date()).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function temParcelaNoMes(divida: Divida, mesReferencia: Date) {
  const parcelaIndex = getParcelaIndexNoMes(divida, mesReferencia);

  if (divida.recorrente) {
    return parcelaIndex >= 0;
  }

  return (
    parcelaIndex >= 0 &&
    parcelaIndex < divida.total_parcelas
  );
}

export function getNumeroParcelaNoMes(divida: Divida, mesReferencia: Date) {
  const parcelaIndex = getParcelaIndexNoMes(divida, mesReferencia);

  if (divida.recorrente) {
    if (parcelaIndex >= 0) return parcelaIndex + 1;
    return null;
  }

  if (
    parcelaIndex >= 0 &&
    parcelaIndex < divida.total_parcelas
  ) {
    return parcelaIndex + 1;
  }

  return null;
}

export function projetarMeses(dividas: Divida[], quantidadeMeses = 6): ProjecaoMensal[] {
  const hoje = new Date();

  return Array.from({ length: quantidadeMeses }, (_, index) => {
    const data = new Date(hoje.getFullYear(), hoje.getMonth() + index, 1);
    const comprasNoMes = dividas.filter(
      (divida) => temParcelaNoMes(divida, data)
    );
    const total = comprasNoMes.reduce(
      (sum, divida) => sum + divida.valor_parcela,
      0
    );

    return {
      key: monthKey(data),
      label: data.toLocaleDateString("pt-BR", {
        month: "long",
        year: "numeric",
      }),
      total,
      comprasAtivas: comprasNoMes.length,
    };
  });
}
