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
import { BarChart } from "react-native-chart-kit";

import { InstitutionLogo, PremiumCreditCard } from "@/src/features/cartoes/components/CardIdentity";
import { useAppStyles, useAppTheme, fonts, radii, spacing } from "@/src/shared/theme/tokens";
import type { ThemeColors } from "@/src/shared/theme/tokens";
import {
  capitalize,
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
    "#FFFFFF", // White
    "#D4D4D4", // Light Gray
    "#A0A0A0", // Gray
    "#808080", // Dark Gray
    "#FFFFFF",
    "#D4D4D4",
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
    labels: projecaoMeses.map((m) => capitalize(m.label.substring(0, 3))),
    datasets: [{ data: projecaoMeses.map((m) => Math.round(m.total)) }],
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
                  color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`, // White bars
                  labelColor: () => colors.textMuted,
                  propsForLabels: {
                    fontSize: 10,
                    fontFamily: fonts.medium,
                  },
                  style: { borderRadius: radii.md },
                  barRadius: 6,
                }}
                style={{ borderRadius: radii.md, paddingVertical: 8 }}
              />
            </View>
          )}

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.sm }}
          >
            {projecaoMeses.map((item) => (
              <View
                key={item.key}
                style={[
                  styles.metricCard,
                  { minWidth: 140, minHeight: 110, padding: spacing.md, width: "auto" },
                ]}
              >
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.xs }}>
                  <Text style={{ fontFamily: fonts.bold, fontSize: 13, color: colors.textMuted, textTransform: "uppercase" }}>
                    {capitalize(item.label.substring(0, 3))}
                  </Text>
                  <Ionicons name="calendar-outline" size={14} color={colors.primaryMuted} />
                </View>
                
                <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: colors.text, marginBottom: spacing.sm }} numberOfLines={1} adjustsFontSizeToFit>
                  {formatCurrency(item.total)}
                </Text>

                <View style={{ height: 4, backgroundColor: colors.surface, borderRadius: 2, overflow: "hidden", marginBottom: spacing.xs }}>
                  <View
                    style={{
                      height: "100%",
                      backgroundColor: colors.primary,
                      width: percentWidth(item.total / maiorProjecao),
                    }}
                  />
                </View>

                <Text style={{ fontFamily: fonts.medium, fontSize: 10, color: colors.textMuted }}>
                  {item.comprasAtivas} compras previstas
                </Text>
              </View>
            ))}
          </ScrollView>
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
                <View style={styles.distributionContainer}>
                  <View style={styles.distributionHeader}>
                    <Text style={styles.distributionTitle}>Gasto por Cartão</Text>
                    <Text style={styles.distributionTotal}>{formatCurrency(totalPie)}</Text>
                  </View>
                  <View style={styles.contributionBar}>
                    {pieData.map((item, idx) => (
                      <View
                        key={item.name}
                        style={[
                          styles.contributionSegment,
                          {
                            width: `${(item.population / totalPie) * 100}%`,
                            backgroundColor: item.color,
                            borderTopLeftRadius: idx === 0 ? 8 : 0,
                            borderBottomLeftRadius: idx === 0 ? 8 : 0,
                            borderTopRightRadius: idx === pieData.length - 1 ? 8 : 0,
                            borderBottomRightRadius: idx === pieData.length - 1 ? 8 : 0,
                          },
                        ]}
                      />
                    ))}
                  </View>
                  <View style={styles.distributionLegend}>
                    {pieData.map((item) => (
                      <View key={item.name} style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                        <Text style={styles.legendText}>{item.name}</Text>
                        <Text style={styles.legendPercent}>
                          {Math.round((item.population / totalPie) * 100)}%
                        </Text>
                      </View>
                    ))}
                  </View>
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
      <PremiumCreditCard
        nome={item.nomeCartao}
        instituicao={item.cartao?.instituicao}
        limite={item.cartao?.limite}
        ultimos_digitos={item.cartao?.ultimos_digitos}
        selected={true}
      />

      <View style={styles.cardReportInfo}>
        <View style={styles.bankTopRow}>
          <Text style={styles.bankName}>Total na Fatura</Text>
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
            Próximo: {formatCurrency(item.totalProximoMes)}
          </Text>
          <Text style={styles.bankMeta}>
            Pendente: {formatCurrency(item.saldoPendente)}
          </Text>
          <Text style={styles.bankMeta}>
            {item.dividas.length} compras - {item.parcelasPendentes} parcelas
          </Text>
        </View>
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
    padding: spacing.md,
    gap: spacing.md,
  },
  cardReportInfo: {
    gap: spacing.sm,
  },
  cardReportMetaGrid: {
    gap: spacing.xs,
  },
  distributionContainer: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginVertical: spacing.md,
    gap: spacing.md,
  },
  distributionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  distributionTitle: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.text,
  },
  distributionTotal: {
    fontFamily: fonts.black,
    fontSize: 16,
    color: colors.white,
  },
  contributionBar: {
    height: 12,
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 8,
    overflow: "hidden",
  },
  contributionSegment: {
    height: "100%",
  },
  distributionLegend: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
  },
  legendPercent: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.text,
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
