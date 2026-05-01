import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  LayoutAnimation,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { CarouselPremiumCard, InstitutionLogo, CardBrandBadge } from "@/src/features/cartoes/components/CardIdentity";
import { useCartoes } from "@/src/features/cartoes/context/CartoesProvider";
import type { CartaoComInstituicao } from "@/src/features/cartoes/types";
import { useAppStyles, useAppTheme, fonts, radii, shadows, spacing } from "@/src/shared/theme/tokens";
import type { ThemeColors } from "@/src/shared/theme/tokens";
import {
  formatCurrency,
  formatPercent,
  percentWidth,
} from "@/src/shared/utils/formatters";
import {
  parseCurrencyInput,
  formatInputAsCurrency,
} from "@/src/shared/utils/number";

import { DividaCard } from "../components/DividaCard";
import { EditDividaModal } from "../components/EditDividaModal";
import { useDividas } from "../context/DividasProvider";
import type { Divida, DividasPorCartao } from "../types";

type FilterKey = "all" | string;

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function parseNonNegativeCurrency(input: string) {
  const parsed = parseCurrencyInput(input);
  return parsed !== null && parsed >= 0 ? parsed : null;
}

function getStatusCopy(status: DividasPorCartao["statusFatura"]) {
  if (status === "paga") return "Fatura paga";
  if (status === "parcial") return "Pagamento parcial";
  return "Em aberto";
}

function getNextGoodPurchaseDay(cartao?: CartaoComInstituicao | null) {
  const baseDay = cartao?.dia_fechamento ?? cartao?.dia_vencimento;
  if (!baseDay) return null;

  const goodDay = baseDay >= 31 ? 1 : baseDay + 1;
  return `dia ${String(goodDay).padStart(2, "0")}`;
}

function getPressureCopy(usage: number) {
  if (usage >= 0.8) return "Apertado";
  if (usage >= 0.55) return "Atencao";
  return "Controlado";
}

function getGroupStatusColor(
  status: DividasPorCartao["statusFatura"],
  colors: ThemeColors
) {
  if (status === "paga") return colors.success;
  if (status === "parcial") return colors.warning;
  return colors.primary;
}

function PaymentModal({
  visible,
  group,
  isSaving,
  onClose,
  onSave,
}: {
  visible: boolean;
  group: DividasPorCartao | null;
  isSaving: boolean;
  onClose: () => void;
  onSave: (valorPago: number, jurosPercentual: number) => Promise<void>;
}) {
  const { colors } = useAppTheme();
  const styles = useAppStyles(createStyles);
  const [valorPago, setValorPago] = useState("");
  const [juros, setJuros] = useState("0");
  const [submitted, setSubmitted] = useState(false);

  const valorPagoNumber = useMemo(
    () => parseNonNegativeCurrency(valorPago),
    [valorPago]
  );
  const jurosNumber = useMemo(() => parseNonNegativeCurrency(juros), [juros]);
  const totalComJuros = group
    ? group.totalMes + group.totalMes * ((jurosNumber ?? 0) / 100)
    : 0;
  const saldo = Math.max(totalComJuros - (valorPagoNumber ?? 0), 0);
  const formValid = valorPagoNumber !== null && jurosNumber !== null;

  useEffect(() => {
    if (!visible || !group) return;

    setValorPago(
      formatInputAsCurrency(
        String(
          Math.round(
            (group.valorPagoFatura > 0
              ? group.valorPagoFatura
              : group.totalComJuros || group.totalMes) * 100
          )
        )
      )
    );
    setJuros(String(group.jurosPercentual));
    setSubmitted(false);
  }, [
    group,
    group?.jurosPercentual,
    group?.totalComJuros,
    group?.totalMes,
    group?.valorPagoFatura,
    visible,
  ]);

  async function handleSave() {
    setSubmitted(true);
    if (!formValid || valorPagoNumber === null || jurosNumber === null) return;
    await onSave(valorPagoNumber, jurosNumber);
    setValorPago("");
    setJuros("0");
  }

  function handleClose() {
    setValorPago("");
    setJuros("0");
    setSubmitted(false);
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.paymentSheet}>
          <View style={styles.paymentHeader}>
            <View>
              <Text style={styles.paymentEyebrow}>PAGAMENTO DA FATURA</Text>
              <Text style={styles.paymentTitle} numberOfLines={1}>
                {group?.nomeCartao ?? "Cartao"}
              </Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={handleClose}>
              <Ionicons name="close" size={22} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={styles.paymentSummary}>
            <View>
              <Text style={styles.paymentSummaryLabel}>Fatura atual</Text>
              <Text style={styles.paymentSummaryValue}>
                {formatCurrency(group?.totalMes ?? 0)}
              </Text>
            </View>
            <View>
              <Text style={styles.paymentSummaryLabel}>Saldo depois do pagamento</Text>
              <Text style={styles.paymentSummaryValue}>{formatCurrency(saldo)}</Text>
            </View>
          </View>

          <View style={styles.inputBlock}>
            <Text style={styles.inputLabel}>Quanto foi pago?</Text>
            <View style={styles.inputRow}>
              <Text style={styles.inputPrefix}>R$</Text>
              <TextInput
                value={valorPago}
                onChangeText={(text) => setValorPago(formatInputAsCurrency(text))}
                keyboardType="numeric"
                placeholder="0,00"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
            </View>
            {submitted && valorPagoNumber === null && (
              <Text style={styles.fieldError}>Informe um valor igual ou maior que zero.</Text>
            )}
          </View>

          <View style={styles.inputBlock}>
            <Text style={styles.inputLabel}>Juros cobrado pelo banco (%)</Text>
            <View style={styles.inputRow}>
              <Ionicons name="trending-up-outline" size={16} color={colors.textMuted} />
              <TextInput
                value={juros}
                onChangeText={setJuros}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
            </View>
            {submitted && jurosNumber === null && (
              <Text style={styles.fieldError}>Informe um percentual valido.</Text>
            )}
          </View>

          <TouchableOpacity
            style={[styles.primaryBtn, (!formValid || isSaving) && styles.primaryBtnDisabled]}
            onPress={handleSave}
            disabled={isSaving}
            activeOpacity={0.85}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Ionicons name="checkmark-circle" size={19} color={colors.white} />
            )}
            <Text style={styles.primaryBtnText}>
              {isSaving ? "Salvando..." : "Salvar pagamento"}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default function DashboardScreen() {
  const router = useRouter();
  const {
    loading,
    refreshing,
    error,
    porCartao,
    projecaoMeses,
    mesAtualReferencia,
    refresh,
    updateDivida,
    deleteDivida,
    pagarFatura,
    isOperacaoEmAndamento,
  } = useDividas();
  const { cartoesAtivos } = useCartoes();
  const { colors } = useAppTheme();
  const styles = useAppStyles(createStyles);

  const [selectedFilter, setSelectedFilter] = useState<FilterKey>("all");
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [dividaParaEditar, setDividaParaEditar] = useState<Divida | null>(null);
  const [isEditingDivida, setIsEditingDivida] = useState(false);
  const [faturaParaPagar, setFaturaParaPagar] = useState<DividasPorCartao | null>(null);
  const [isSavingFatura, setIsSavingFatura] = useState(false);

  const selectedCartao =
    selectedFilter === "all"
      ? null
      : cartoesAtivos.find((cartao) => cartao.id === selectedFilter) ?? null;

  const visibleGroups = useMemo(() => {
    if (selectedFilter === "all") return porCartao;
    return porCartao.filter((grupo) => grupo.cartaoId === selectedFilter);
  }, [porCartao, selectedFilter]);

  const cardsForLimit = useMemo(
    () =>
      selectedFilter === "all"
        ? cartoesAtivos
        : selectedCartao
          ? [selectedCartao]
          : [],
    [cartoesAtivos, selectedCartao, selectedFilter]
  );

  const dashboard = useMemo(() => {
    const limiteTotal = cardsForLimit.reduce(
      (sum, cartao) => sum + (cartao.limite ?? 0),
      0
    );
    const totalFatura = visibleGroups.reduce((sum, grupo) => sum + grupo.totalMes, 0);
    const totalPago = visibleGroups.reduce(
      (sum, grupo) => sum + grupo.valorPagoFatura,
      0
    );
    const totalJuros = visibleGroups.reduce((sum, grupo) => sum + grupo.valorJuros, 0);
    const saldoFatura = visibleGroups.reduce((sum, grupo) => sum + grupo.saldoFatura, 0);
    const totalProximoMes = visibleGroups.reduce(
      (sum, grupo) => sum + grupo.totalProximoMes,
      0
    );

    return {
      limiteTotal,
      totalFatura,
      totalPago,
      totalJuros,
      saldoFatura,
      totalProximoMes,
      usoLimite: limiteTotal > 0 ? totalFatura / limiteTotal : 0,
      progressoPagamento:
        totalFatura + totalJuros > 0 ? totalPago / (totalFatura + totalJuros) : 0,
    };
  }, [cardsForLimit, visibleGroups]);

  const insightCard = cardsForLimit[0] ?? visibleGroups[0]?.cartao ?? null;
  const goodPurchaseDay = getNextGoodPurchaseDay(insightCard);
  const easingMonth =
    projecaoMeses.find((mes) => mes.total < dashboard.totalFatura && mes.total > 0) ??
    null;
  const pressureCopy = getPressureCopy(dashboard.usoLimite);

  function toggleGroup(key: string) {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function handleDelete(divida: Divida) {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(
      "Excluir compra",
      `Deseja excluir ${divida.descricao}? Essa acao nao pode ser desfeita.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: async () => {
            const { error: deleteError } = await deleteDivida(divida.id);
            if (deleteError) Alert.alert("Erro ao excluir", deleteError.message);
          },
        },
      ]
    );
  }

  async function handleSaveFatura(valorPago: number, jurosPercentual: number) {
    if (!faturaParaPagar?.cartaoId) return;

    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsSavingFatura(true);
    const { error: saveError } = await pagarFatura({
      cartaoId: faturaParaPagar.cartaoId,
      mesReferencia: mesAtualReferencia,
      valorPago,
      jurosPercentual,
    });
    setIsSavingFatura(false);

    if (saveError) {
      Alert.alert("Erro ao salvar pagamento", saveError.message);
      return;
    }

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setFaturaParaPagar(null);
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Carregando suas faturas...</Text>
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
          <View>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.headerTitle}>Suas faturas</Text>
          </View>
          <View style={styles.avatarCircle}>
            <Ionicons name="wallet-outline" size={20} color={colors.primary} />
          </View>
        </View>

        {error && (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle-outline" size={18} color={colors.warning} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={() => void refresh()} style={styles.retryButton}>
              <Text style={styles.retryText}>Tentar</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.quickActions}>
          <TouchableOpacity
            style={styles.quickActionPrimary}
            onPress={() => router.push("/nova-divida")}
            activeOpacity={0.85}
          >
            <Ionicons name="add-circle" size={19} color={colors.white} />
            <Text style={styles.quickActionPrimaryText}>Nova compra</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickActionSecondary}
            onPress={() => router.push("/importar-fatura")}
            activeOpacity={0.85}
          >
            <Ionicons name="scan-outline" size={19} color={colors.primary} />
            <Text style={styles.quickActionSecondaryText}>Importar fatura</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.premiumCardCarousel}
          decelerationRate="fast"
          snapToInterval={280 + spacing.md}
        >
          <TouchableOpacity
            style={[
              styles.allCardsBtn,
              selectedFilter === "all" && styles.allCardsBtnActive,
            ]}
            onPress={() => setSelectedFilter("all")}
            activeOpacity={0.82}
          >
            <View style={styles.allCardsIconWrap}>
              <Ionicons
                name="apps-outline"
                size={24}
                color={selectedFilter === "all" ? colors.background : colors.white}
              />
            </View>
            <Text style={[
              styles.allCardsText,
              selectedFilter === "all" && styles.allCardsTextActive
            ]}>
              Tudo
            </Text>
          </TouchableOpacity>

          {cartoesAtivos.map((cartao) => (
            <TouchableOpacity
              key={cartao.id}
              onPress={() => setSelectedFilter(cartao.id)}
              activeOpacity={0.9}
            >
              <CarouselPremiumCard
                nome={cartao.nome}
                instituicao={cartao.instituicao}
                limite={cartao.limite}
                ultimos_digitos={cartao.ultimos_digitos}
                selected={selectedFilter === cartao.id}
              />
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View>
              <Text style={styles.heroLabel}>FATURA DO MES</Text>
              <Text style={styles.heroValue}>{formatCurrency(dashboard.totalFatura)}</Text>
            </View>
            <View style={styles.pressurePill}>
              <Text style={styles.pressureText}>{pressureCopy}</Text>
            </View>
          </View>

          <View style={styles.progressSection}>
            <View style={styles.progressRow}>
              <Text style={styles.progressLabel}>Uso do limite</Text>
              <Text style={styles.progressPercent}>
                {formatPercent(dashboard.usoLimite)}
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: percentWidth(dashboard.usoLimite) },
                ]}
              />
            </View>
          </View>

          <View style={styles.metricsGrid}>
            <MetricCard
              icon="card-outline"
              label="Limite total"
              value={formatCurrency(dashboard.limiteTotal)}
              color={colors.primary}
              styles={styles}
            />
            <MetricCard
              icon="receipt-outline"
              label="Fatura total"
              value={formatCurrency(dashboard.totalFatura)}
              color={colors.warning}
              styles={styles}
            />
            <MetricCard
              icon="checkmark-done-outline"
              label="Pago no mes"
              value={formatCurrency(dashboard.totalPago)}
              color={colors.success}
              styles={styles}
            />
            <MetricCard
              icon="timer-outline"
              label="Saldo da fatura"
              value={formatCurrency(dashboard.saldoFatura)}
              color={colors.danger}
              styles={styles}
            />
          </View>
        </View>

        <View style={styles.insightsSection}>
          <Text style={styles.sectionEyebrow}>ALERTAS E ANALISE</Text>
          <View style={styles.insightGrid}>
            <InsightCard
              icon="calendar-clear-outline"
              title="Melhor dia de compra"
              text={
                goodPurchaseDay
                  ? `Para o cartao filtrado, compras a partir do ${goodPurchaseDay} tendem a cair na proxima fatura.`
                  : "Cadastre o fechamento do cartao para o app sugerir o melhor dia."
              }
              color={colors.primary}
              styles={styles}
            />
            <InsightCard
              icon="pulse-outline"
              title="Folego financeiro"
              text={
                dashboard.usoLimite >= 0.8
                  ? "Este mes esta pesado. Evite compras novas ate baixar a fatura."
                  : dashboard.usoLimite >= 0.55
                    ? "Da para respirar, mas vale segurar compras grandes."
                    : "Seu uso esta controlado para os limites cadastrados."
              }
              color={colors.warning}
              styles={styles}
            />
            <InsightCard
              icon="flag-outline"
              title="Meta de compra"
              text={
                easingMonth
                  ? `A projecao melhora em ${easingMonth.label}. Bom ponto para planejar uma meta.`
                  : "Quando voce cadastrar mais meses, o app indica quando a fatura desaperta."
              }
              color={colors.success}
              styles={styles}
            />
          </View>
        </View>

        {visibleGroups.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="card-outline" size={48} color={colors.borderStrong} />
            <Text style={styles.emptyTitle}>Nenhuma fatura neste filtro</Text>
            <Text style={styles.emptySubtitle}>
              Cadastre uma compra para este cartao ou escolha outro filtro.
            </Text>
          </View>
        ) : (
          visibleGroups.map((grupo) => {
            const isExpanded = expandedGroups.has(grupo.key);
            const statusColor = getGroupStatusColor(grupo.statusFatura, colors);

            return (
              <View key={grupo.key} style={styles.section}>
                <TouchableOpacity
                  style={styles.sectionHeader}
                  onPress={() => toggleGroup(grupo.key)}
                  activeOpacity={0.75}
                >
                  <InstitutionLogo instituicao={grupo.cartao?.instituicao} size="md" />
                  <View style={styles.sectionTitleWrap}>
                    <Text style={styles.sectionTitle} numberOfLines={1}>
                      {grupo.nomeCartao}
                    </Text>
                    <Text style={styles.sectionSubtitle} numberOfLines={1}>
                      {grupo.nomeInstituicao}
                    </Text>
                    <View style={styles.sectionBrandRow}>
                      <CardBrandBadge bandeira={grupo.cartao?.bandeira} compact />
                      <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                      <Text style={styles.sectionStatus}>
                        {getStatusCopy(grupo.statusFatura)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.sectionBadgeWrap}>
                    <Text style={styles.bankValue}>{formatCurrency(grupo.totalMes)}</Text>
                    <Ionicons
                      name={isExpanded ? "chevron-up" : "chevron-down"}
                      size={20}
                      color={colors.textMuted}
                    />
                  </View>
                </TouchableOpacity>

                <View style={styles.invoiceMeta}>
                  <View style={styles.invoiceMetaItem}>
                    <Text style={styles.invoiceMetaLabel}>Pago</Text>
                    <Text style={styles.invoiceMetaValue}>
                      {formatCurrency(grupo.valorPagoFatura)}
                    </Text>
                  </View>
                  <View style={styles.invoiceMetaItem}>
                    <Text style={styles.invoiceMetaLabel}>Saldo</Text>
                    <Text style={styles.invoiceMetaValue}>
                      {formatCurrency(grupo.saldoFatura)}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.payInvoiceBtn}
                    onPress={() => setFaturaParaPagar(grupo)}
                    activeOpacity={0.85}
                    disabled={!grupo.cartaoId}
                  >
                    <Ionicons name="cash-outline" size={16} color={colors.white} />
                    <Text style={styles.payInvoiceText}>Pagar fatura</Text>
                  </TouchableOpacity>
                </View>

                {grupo.categorias.length > 0 && (
                  <View style={styles.categorySummary}>
                    {grupo.categorias.slice(0, 4).map((categoria) => (
                      <View key={categoria.nome} style={styles.categorySummaryChip}>
                        <Text style={styles.categorySummaryName}>{categoria.nome}</Text>
                        <Text style={styles.categorySummaryValue}>
                          {formatCurrency(categoria.total, { showSymbol: false })}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                {isExpanded && (
                  <View style={styles.sectionContent}>
                    {grupo.dividas.map((divida) => (
                      <DividaCard
                        key={divida.id}
                        divida={divida}
                        isBusy={isOperacaoEmAndamento(divida.id)}
                        onEdit={setDividaParaEditar}
                        onDelete={handleDelete}
                      />
                    ))}
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      <PaymentModal
        visible={!!faturaParaPagar}
        group={faturaParaPagar}
        isSaving={isSavingFatura}
        onClose={() => setFaturaParaPagar(null)}
        onSave={handleSaveFatura}
      />

      <EditDividaModal
        visible={!!dividaParaEditar}
        divida={dividaParaEditar}
        onClose={() => setDividaParaEditar(null)}
        isSaving={isEditingDivida}
        onSave={async (id, updates) => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setIsEditingDivida(true);
          const { error: editError } = await updateDivida(id, updates);
          setIsEditingDivida(false);
          if (editError) {
            Alert.alert("Erro ao editar", editError.message);
          } else {
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            setDividaParaEditar(null);
          }
        }}
      />
    </SafeAreaView>
  );
}

function MetricCard({
  icon,
  label,
  value,
  color,
  styles,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  color: string;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={styles.metricCard}>
      <View style={[styles.metricIcon, { backgroundColor: `${color}20` }]}>
        <Ionicons name={icon} size={16} color={color} />
      </View>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

function InsightCard({
  icon,
  title,
  text,
  color,
  styles,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  text: string;
  color: string;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={styles.insightCard}>
      <View style={[styles.insightIcon, { backgroundColor: `${color}20` }]}>
        <Ionicons name={icon} size={17} color={color} />
      </View>
      <Text style={styles.insightTitle}>{title}</Text>
      <Text style={styles.insightText}>{text}</Text>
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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  greeting: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 2,
  },
  headerTitle: {
    fontFamily: fonts.extraBold,
    fontSize: 28,
    color: colors.text,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.warningSoft,
    borderWidth: 1,
    borderColor: "#F59E0B35",
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  errorText: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSubtle,
  },
  retryButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  retryText: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.warning,
  },
  quickActions: {
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  quickActionPrimary: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
  },
  quickActionSecondary: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
  },
  quickActionPrimaryText: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.text,
  },
  quickActionSecondaryText: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.text,
  },
  quickActionSecondaryText: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.primary,
  },
  premiumCardCarousel: {
    paddingBottom: spacing.lg,
    paddingRight: spacing.xl,
  },
  allCardsBtn: {
    width: 100,
    height: 170,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
    gap: spacing.sm,
  },
  allCardsBtnActive: {
    backgroundColor: colors.white,
    borderColor: colors.white,
  },
  allCardsIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.05)",
    alignItems: "center",
    justifyContent: "center",
  },
  allCardsText: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.textMuted,
  },
  allCardsTextActive: {
    color: colors.background,
  },
  heroCard: {
    backgroundColor: colors.card,
    padding: spacing.xl,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing["3xl"],
    ...shadows.primary,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  heroLabel: {
    fontFamily: fonts.bold,
    fontSize: 10,
    color: colors.primary,
    letterSpacing: 2,
    marginBottom: spacing.sm,
  },
  heroValue: {
    fontFamily: fonts.black,
    fontSize: 38,
    color: colors.text,
  },
  pressurePill: {
    minHeight: 32,
    borderRadius: radii.full,
    backgroundColor: colors.warningSoft,
    paddingHorizontal: spacing.md,
    alignItems: "center",
    justifyContent: "center",
  },
  pressureText: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.warning,
  },
  progressSection: {
    marginBottom: spacing.xl,
  },
  progressRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  progressLabel: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textMuted,
  },
  progressPercent: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.primary,
  },
  progressTrack: {
    height: 7,
    backgroundColor: colors.border,
    borderRadius: radii.full,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: radii.full,
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  metricCard: {
    width: "47.8%",
    minHeight: 108,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  metricIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  metricLabel: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
    marginBottom: 4,
  },
  metricValue: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.text,
  },
  insightsSection: {
    marginBottom: spacing["3xl"],
    gap: spacing.md,
  },
  sectionEyebrow: {
    fontFamily: fonts.bold,
    fontSize: 10,
    color: colors.primary,
    letterSpacing: 2,
  },
  insightGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  insightCard: {
    width: "48.5%", // Side by side cards
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.md,
  },
  insightIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  insightTitle: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.text,
    marginBottom: 2,
  },
  insightText: {
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 14,
    color: colors.textMuted,
  },
  section: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  sectionTitleWrap: {
    flex: 1,
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.text,
  },
  sectionSubtitle: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  sectionBrandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: radii.full,
  },
  sectionStatus: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
  },
  sectionBadgeWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  bankValue: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.primary,
  },
  invoiceMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  invoiceMetaItem: {
    flex: 1,
    minHeight: 54,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    justifyContent: "center",
  },
  invoiceMetaLabel: {
    fontFamily: fonts.medium,
    fontSize: 10,
    color: colors.textMuted,
  },
  invoiceMetaValue: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.text,
    marginTop: 3,
  },
  payInvoiceBtn: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
  },
  payInvoiceText: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.text,
  },
  categorySummary: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  categorySummaryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: radii.full,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  categorySummaryName: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: colors.primary,
  },
  categorySummaryValue: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.primaryMuted,
  },
  sectionContent: {
    paddingTop: spacing.lg,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    gap: spacing.md,
  },
  emptyTitle: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.borderStrong,
  },
  emptySubtitle: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textMuted,
    textAlign: "center",
    maxWidth: 280,
    lineHeight: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.48)",
    justifyContent: "flex-end",
  },
  paymentSheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  paymentHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  paymentEyebrow: {
    fontFamily: fonts.bold,
    fontSize: 10,
    color: colors.primary,
    letterSpacing: 1.5,
  },
  paymentTitle: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.text,
    marginTop: 2,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  paymentSummary: {
    flexDirection: "row",
    gap: spacing.md,
  },
  paymentSummaryLabel: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
  },
  paymentSummaryValue: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.text,
    marginTop: 3,
  },
  inputBlock: {
    gap: spacing.sm,
  },
  inputLabel: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textMuted,
  },
  inputRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card, // Standard gray background
    paddingHorizontal: spacing.md,
  },
  inputPrefix: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.textMuted,
  },
  input: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 15,
    color: colors.text,
    padding: 0,
    margin: 0,
  },
  fieldError: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.danger,
  },
  primaryBtn: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: radii.md,
  },
  primaryBtnDisabled: {
    opacity: 0.6,
  },
  primaryBtnText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.text, // Text is now white/standard
  },
});
