import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useAppStyles, useAppTheme, fonts, radii, spacing } from "@/src/shared/theme/tokens";
import type { ThemeColors } from "@/src/shared/theme/tokens";
import { clamp, formatCurrency } from "@/src/shared/utils/formatters";

import { normalizeCategoria } from "../domain/categories";
import {
  calcularParcelasLancadas,
  calcularParcelasRestantes,
  formatarDataCompra,
  formatarPrimeiraFatura,
  getNumeroParcelaNoMes,
} from "../domain/installments";
import type { Divida } from "../types";

type Props = {
  divida: Divida;
  isBusy?: boolean;
  onEdit: (divida: Divida) => void;
  onDelete: (divida: Divida) => void;
};

export function DividaCard({ divida, isBusy = false, onEdit, onDelete }: Props) {
  const isRecorrente = divida.recorrente;
  const totalParcelas = isRecorrente ? 1 : Math.max(divida.total_parcelas, 0);
  const parcelasRestantes = calcularParcelasRestantes(divida);
  const isEncerrada =
    !isRecorrente && totalParcelas > 0 && parcelasRestantes === 0;
  const parcelaDoMes = getNumeroParcelaNoMes(divida, new Date());
  const parcelasLancadas = calcularParcelasLancadas(divida);
  const progresso = isRecorrente
    ? 1
    : totalParcelas > 0
      ? parcelasLancadas / totalParcelas
      : 0;
  const porcentagem = Math.round(clamp(progresso, 0, 1) * 100);
  const categoria = normalizeCategoria(divida.categoria);

  const { colors } = useAppTheme();
  const styles = useAppStyles(createStyles);

  return (
    <View style={[styles.card, isEncerrada && styles.cardPago]}>
      <View style={[styles.accent, isEncerrada ? styles.accentPago : styles.accentAtivo]} />

      <View style={styles.body}>
        <View style={styles.topRow}>
          <View style={styles.info}>
            <Text style={styles.descricao} numberOfLines={1}>
              {divida.descricao}
            </Text>
            <Text style={styles.banco}>{divida.banco}</Text>
            <View style={styles.metaRow}>
              <View style={styles.categoryPill}>
                <Ionicons name="pricetag-outline" size={12} color={colors.primary} />
                <Text style={styles.categoryText}>{categoria}</Text>
              </View>
              {parcelaDoMes && (
                <Text style={styles.parcelaAtual}>
                  {isRecorrente
                    ? `Mes ${parcelaDoMes}`
                    : `Parcela ${parcelaDoMes}/${totalParcelas}`}
                </Text>
              )}
            </View>
            <Text style={styles.primeiraFatura}>
              Compra: {formatarDataCompra(divida)}
            </Text>
            <Text style={styles.primeiraFatura}>
              1ª fatura: {formatarPrimeiraFatura(divida)}
            </Text>
          </View>

          <View style={styles.valorWrap}>
            <Text style={styles.valor}>{formatCurrency(divida.valor_parcela)}</Text>
            <Text style={styles.valorLabel}>
              {isRecorrente ? "por mes" : "por parcela"}
            </Text>
          </View>
        </View>

        <View style={styles.progressSection}>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                isEncerrada ? styles.progressFillPago : styles.progressFillAtivo,
                { width: `${porcentagem}%` },
              ]}
            />
          </View>

          <View style={styles.progressMeta}>
            <Text style={styles.progressText}>
              {isRecorrente
                ? "Cobranca recorrente ativa"
                : `${parcelasLancadas} de ${totalParcelas} parcelas lancadas`}
            </Text>
            <Text
              style={[
                styles.progressPct,
                isEncerrada ? styles.progressPctPago : styles.progressPctAtivo,
              ]}
            >
              {porcentagem}%
            </Text>
          </View>
        </View>

        <View style={styles.footerRow}>
          <View style={styles.remainingPill}>
            <Ionicons
              name={isEncerrada ? "checkmark-circle" : "time-outline"}
              size={13}
              color={isEncerrada ? colors.success : colors.textMuted}
            />
            <Text
              style={[
                styles.remainingText,
                isEncerrada ? styles.remainingTextPaid : undefined,
              ]}
            >
              {isRecorrente
                ? "Mensal ativo"
                : isEncerrada
                  ? "Encerrada"
                  : `${parcelasRestantes} em aberto`}
            </Text>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity
              onPress={() => onEdit(divida)}
              style={[styles.btnAction, isBusy && styles.btnDisabled]}
              activeOpacity={0.75}
              disabled={isBusy}
            >
              <Ionicons name="pencil-outline" size={16} color={colors.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => onDelete(divida)}
              style={[styles.btnAction, isBusy && styles.btnDisabled]}
              activeOpacity={0.75}
              disabled={isBusy}
            >
              <Ionicons
                name="trash-outline"
                size={16}
                color={isEncerrada ? colors.textMuted : colors.danger}
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    overflow: "hidden",
  },
  cardPago: {
    opacity: 0.65,
  },
  accent: {
    width: 4,
  },
  accentAtivo: {
    backgroundColor: colors.primary,
  },
  accentPago: {
    backgroundColor: colors.success,
  },
  body: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  info: {
    flex: 1,
  },
  descricao: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.text,
    marginBottom: 2,
  },
  banco: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  categoryPill: {
    minHeight: 24,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: radii.full,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.sm,
  },
  categoryText: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: colors.primary,
  },
  parcelaAtual: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
  },
  primeiraFatura: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 4,
    textTransform: "capitalize",
  },
  valorWrap: {
    alignItems: "flex-end",
  },
  valor: {
    fontFamily: fonts.black,
    fontSize: 18,
    color: colors.text,
  },
  valorLabel: {
    fontFamily: fonts.regular,
    fontSize: 10,
    color: colors.textMuted,
  },
  progressSection: {
    gap: 6,
  },
  progressTrack: {
    height: 5,
    backgroundColor: colors.border,
    borderRadius: radii.full,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: radii.full,
  },
  progressFillAtivo: {
    backgroundColor: colors.primary,
  },
  progressFillPago: {
    backgroundColor: colors.success,
  },
  progressMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  progressText: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.textMuted,
  },
  progressPct: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
  },
  progressPctAtivo: {
    color: colors.primary,
  },
  progressPctPago: {
    color: colors.success,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
  },
  remainingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  remainingText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textMuted,
  },
  remainingTextPaid: {
    color: colors.success,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  btnAction: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  btnDisabled: {
    opacity: 0.6,
  },
});
