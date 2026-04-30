import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Dimensions,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BarChart, PieChart } from "react-native-chart-kit";

import { CardBrandBadge, InstitutionLogo } from "@/src/features/cartoes/components/CardIdentity";
import { useAppStyles, useAppTheme, fonts, radii, spacing } from "@/src/shared/theme/tokens";
import type { ThemeColors } from "@/src/shared/theme/tokens";
import {
  formatCurrency,
  formatPercent,
  percentWidth,
} from "@/src/shared/utils/formatters";

import { useDividas } from "../context/DividasProvider";
import type { DividasPorCartao } from "../types";

export default function RelatoriosScreen() {
  const { colors } = useAppTheme();
  const styles = useAppStyles(createStyles);
  
  const {
    loading,
    refreshing,
    porCartao,
    porCartaoAtivo,
    porCartaoInativo,
    resumo,
    projecaoMeses,
    refresh,
  } = useDividas();
  const maiorFatura = Math.max(...porCartao.map((item) => item.totalMes), 1);
  const maiorProjecao = Math.max(...projecaoMeses.map((item) => item.total), 1);
  const cartaoMaisPesado = porCartao[0] ?? null;

  const screenWidth = Dimensions.get("window").width;
  const chartColors = [
    colors.primary,
    colors.warning,
    colors.success,
    colors.primaryMuted,
    colors.danger,
    "#8B5CF6", // purple as fallback
  ];

  const pieData = porCartaoAtivo
    .filter((c) => c.totalMes > 0)
    .map((c, idx) => ({
      name: c.nomeCartao,
      population: c.totalMes,
      color: chartColors[idx % chartColors.length],
      legendFontColor: colors.textMuted,
      legendFontSize: 11,
    }));
  const totalPie = pieData.reduce((total, item) => total + item.population, 0);

  const barData = {
    labels: projecaoMeses.map((m) => m.label.substring(0, 3)),
    datasets: [{ data: projecaoMeses.map((m) => m.total) }],
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Preparando relatórios...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>RELATÓRIOS</Text>
          <Text style={styles.title}>Visão geral</Text>
        </View>

        <View style={styles.grid}>
          <MetricCard
            icon="calendar-outline"
            label="Fatura estimada"
            value={formatCurrency(resumo.totalMes)}
            color={colors.primary}
            colors={colors}
            styles={styles}
          />
          <MetricCard
            icon="wallet-outline"
            label="Próximo mês"
            value={formatCurrency(resumo.totalProximoMes)}
            color={colors.warning}
            colors={colors}
            styles={styles}
          />
          <MetricCard
            icon="checkmark-done-outline"
            label="Saldo pendente"
            value={formatCurrency(resumo.saldoPendente)}
            color={colors.success}
            colors={colors}
            styles={styles}
          />
          <MetricCard
            icon="trending-up-outline"
            label="Mais pesado"
            value={
              cartaoMaisPesado
                ? formatCurrency(cartaoMaisPesado.totalMes)
                : formatPercent(resumo.progressoGeral)
            }
            color={colors.primaryMuted}
            colors={colors}
            styles={styles}
          />
        </View>

        {cartaoMaisPesado && (
          <View style={styles.focusCard}>
            <View style={styles.focusTopRow}>
              <InstitutionLogo
                instituicao={cartaoMaisPesado.cartao?.instituicao}
                size="lg"
              />
              <View style={styles.focusTextWrap}>
                <Text style={styles.focusLabel}>CARTAO QUE MAIS PESA</Text>
                <Text style={styles.focusTitle} numberOfLines={1}>
                  {cartaoMaisPesado.nomeCartao}
                </Text>
                <Text style={styles.focusSubtitle} numberOfLines={1}>
                  {cartaoMaisPesado.nomeInstituicao}
                </Text>
              </View>
            </View>
            <View style={styles.focusNumbers}>
              <View style={styles.focusNumberItem}>
                <Text style={styles.focusNumberLabel}>Este mes</Text>
                <Text style={styles.focusNumberValue}>
                  {formatCurrency(cartaoMaisPesado.totalMes)}
                </Text>
              </View>
              <View style={styles.focusNumberItem}>
                <Text style={styles.focusNumberLabel}>Proximo</Text>
                <Text style={styles.focusNumberValue}>
                  {formatCurrency(cartaoMaisPesado.totalProximoMes)}
                </Text>
              </View>
              <View style={styles.focusNumberItem}>
                <Text style={styles.focusNumberLabel}>Pendente</Text>
                <Text style={styles.focusNumberValue}>
                  {formatCurrency(cartaoMaisPesado.saldoPendente)}
                </Text>
              </View>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Próximos meses</Text>
            <Text style={styles.sectionHint}>6 meses</Text>
          </View>

          {projecaoMeses.length > 0 && (
            <View style={{ alignItems: "center", marginVertical: spacing.md }}>
              <BarChart
                data={barData}
                width={screenWidth - spacing.xl * 2}
                height={220}
                yAxisLabel="R$"
                yAxisSuffix=""
                withInnerLines={false}
                showValuesOnTopOfBars
                fromZero
                chartConfig={{
                  backgroundColor: "transparent",
                  backgroundGradientFrom: colors.card,
                  backgroundGradientFromOpacity: 0,
                  backgroundGradientTo: colors.card,
                  backgroundGradientToOpacity: 0,
                  decimalPlaces: 0,
                  color: (opacity = 1) => `rgba(15, 118, 110, ${opacity})`,
                  labelColor: () => colors.textMuted,
                  style: { borderRadius: radii.md },
                  barRadius: 6,
                }}
                style={{ borderRadius: radii.md, paddingVertical: 8 }}
              />
            </View>
          )}

          <View style={styles.bankList}>
            {projecaoMeses.map((item) => (
              <View key={item.key} style={styles.bankItem}>
                <View style={styles.bankTopRow}>
                  <Text style={styles.bankName}>{item.label}</Text>
                  <Text style={styles.bankValue}>{formatCurrency(item.total)}</Text>
                </View>
                <View style={styles.bankTrack}>
                  <View
                    style={[
                      styles.bankFill,
                      { width: percentWidth(item.total / maiorProjecao) },
                    ]}
                  />
                </View>
                <Text style={styles.bankMeta}>
                  {item.comprasAtivas} compra(s) prevista(s)
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Cartoes ativos</Text>
            <Text style={styles.sectionHint}>{porCartaoAtivo.length} com compras</Text>
          </View>

          {porCartao.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="bar-chart-outline" size={42} color={colors.borderStrong} />
              <Text style={styles.emptyTitle}>Sem dados para analisar</Text>
              <Text style={styles.emptySubtitle}>
                Cadastre uma compra para ver os relatórios.
              </Text>
            </View>
          ) : (
            <View style={styles.bankList}>
              {totalPie > 0 && (
                <View style={{ alignItems: "center", marginVertical: spacing.md, backgroundColor: colors.card, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, padding: spacing.sm }}>
                  <PieChart
                    data={pieData}
                    width={screenWidth - spacing.xl * 2 - spacing.md * 2}
                    height={160}
                    chartConfig={{
                      color: (opacity = 1) => `rgba(15, 118, 110, ${opacity})`,
                    }}
                    accessor={"population"}
                    backgroundColor={"transparent"}
                    paddingLeft={"0"}
                    absolute
                  />
                </View>
              )}

              {porCartaoAtivo.map((item) => (
                <CardReportItem
                  key={item.key}
                  item={item}
                  maiorFatura={maiorFatura}
                  styles={styles}
                />
              ))}
            </View>
          )}
        </View>

        {porCartaoInativo.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Cartoes inativos</Text>
              <Text style={styles.sectionHint}>
                {porCartaoInativo.length} com saldo
              </Text>
            </View>

            <View style={styles.bankList}>
              {porCartaoInativo.map((item) => (
                <CardReportItem
                  key={item.key}
                  item={item}
                  maiorFatura={maiorFatura}
                  styles={styles}
                />
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

type MetricCardProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  color: string;
  colors: ThemeColors;
  styles: ReturnType<typeof createStyles>;
};

function MetricCard({ icon, label, value, color, styles }: MetricCardProps) {
  return (
    <View style={styles.metricCard}>
      <View style={[styles.metricIcon, { backgroundColor: `${color}20` }]}>
        <Ionicons name={icon} size={17} color={color} />
      </View>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

function CardReportItem({
  item,
  maiorFatura,
  styles,
}: {
  item: DividasPorCartao;
  maiorFatura: number;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={styles.bankItem}>
      <View style={styles.cardReportTopRow}>
        <InstitutionLogo instituicao={item.cartao?.instituicao} size="md" />
        <View style={styles.cardReportTitleWrap}>
          <Text style={styles.bankName} numberOfLines={1}>
            {item.nomeCartao}
          </Text>
          <Text style={styles.cardReportSubtitle} numberOfLines={1}>
            {item.nomeInstituicao}
          </Text>
          <View style={styles.cardReportBrandRow}>
            <CardBrandBadge bandeira={item.cartao?.bandeira} compact />
            <Text style={styles.cardReportStatus}>
              {item.ativo ? "Ativo" : "Inativo/legado"}
            </Text>
          </View>
        </View>
        <Text style={styles.bankValue}>{formatCurrency(item.totalMes)}</Text>
      </View>

      <View style={styles.bankTrack}>
        <View
          style={[
            styles.bankFill,
            { width: percentWidth(item.totalMes / maiorFatura) },
          ]}
        />
      </View>

      <View style={styles.cardReportMetaGrid}>
        <Text style={styles.bankMeta}>
          Proximo: {formatCurrency(item.totalProximoMes)}
        </Text>
        <Text style={styles.bankMeta}>
          Pendente: {formatCurrency(item.saldoPendente)}
        </Text>
        <Text style={styles.bankMeta}>
          {item.dividas.length} compra(s) - {item.parcelasPendentes} parcela(s)
        </Text>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: 120,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.md,
  },
  loadingText: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  header: {
    marginBottom: spacing["2xl"],
  },
  eyebrow: {
    fontFamily: fonts.bold,
    fontSize: 10,
    color: colors.primary,
    letterSpacing: 2,
    marginBottom: spacing.sm,
  },
  title: {
    fontFamily: fonts.extraBold,
    fontSize: 28,
    color: colors.text,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    marginBottom: spacing["3xl"],
  },
  metricCard: {
    width: "48%",
    minHeight: 124,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
  metricIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  metricLabel: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  metricValue: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.text,
  },
  focusCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.lg,
    marginBottom: spacing["3xl"],
  },
  focusTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  focusTextWrap: {
    flex: 1,
  },
  focusLabel: {
    fontFamily: fonts.bold,
    fontSize: 10,
    color: colors.primary,
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  focusTitle: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.text,
  },
  focusSubtitle: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  focusNumbers: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  focusNumberItem: {
    flex: 1,
    minHeight: 62,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    padding: spacing.sm,
    justifyContent: "center",
  },
  focusNumberLabel: {
    fontFamily: fonts.medium,
    fontSize: 10,
    color: colors.textMuted,
  },
  focusNumberValue: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.text,
    marginTop: 4,
  },
  section: {
    gap: spacing.md,
    marginBottom: spacing["3xl"],
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.text,
  },
  sectionHint: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textMuted,
  },
  bankList: {
    gap: spacing.md,
  },
  bankItem: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
  cardReportTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  cardReportTitleWrap: {
    flex: 1,
  },
  cardReportSubtitle: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  cardReportBrandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  cardReportStatus: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
  },
  cardReportMetaGrid: {
    gap: 3,
  },
  bankTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  bankName: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.text,
  },
  bankValue: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.primary,
  },
  bankTrack: {
    height: 7,
    backgroundColor: colors.border,
    borderRadius: radii.full,
    overflow: "hidden",
    marginBottom: spacing.sm,
  },
  bankFill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: radii.full,
  },
  bankMeta: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textMuted,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 52,
    gap: spacing.md,
  },
  emptyTitle: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.borderStrong,
  },
  emptySubtitle: {
    maxWidth: 260,
    textAlign: "center",
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
});
