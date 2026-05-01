import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Switch,
} from "react-native";
import type { TextInputProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import {
  fonts,
  radii,
  spacing,
  useAppStyles,
  useAppTheme,
} from "@/src/shared/theme/tokens";
import type { ThemeColors } from "@/src/shared/theme/tokens";
import { CardBrandBadge, InstitutionLogo } from "@/src/features/cartoes/components/CardIdentity";
import { useCartoes } from "@/src/features/cartoes/context/CartoesProvider";
import type { CartaoComInstituicao } from "@/src/features/cartoes/types";
import { formatCurrency } from "@/src/shared/utils/formatters";
import {
  parsePositiveCurrencyInput,
  parsePositiveIntegerInput,
  formatInputAsCurrency,
} from "@/src/shared/utils/number";

import { useDividas } from "../context/DividasProvider";
import { COMPRA_CATEGORIAS, normalizeCategoria } from "../domain/categories";
import {
  calcularPrimeiraFaturaPorCompra,
  calcularValorParcela,
} from "../domain/installments";

type FormField =
  | "cartao"
  | "categoria"
  | "descricao"
  | "valorTotal"
  | "totalParcelas";

type InputFieldProps = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  error?: string;
  keyboardType?: TextInputProps["keyboardType"];
  autoCapitalize?: TextInputProps["autoCapitalize"];
  prefix?: string;
};

const WEEKDAYS = ["D", "S", "T", "Q", "Q", "S", "S"];

function InputField({
  label,
  icon,
  value,
  onChangeText,
  placeholder,
  error,
  keyboardType = "default",
  autoCapitalize = "sentences",
  prefix,
}: InputFieldProps) {
  const { colors } = useAppTheme();
  const styles = useAppStyles(createStyles);
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[
          styles.inputRow,
          focused ? styles.inputRowFocused : styles.inputRowDefault,
          error ? styles.inputRowError : undefined,
        ]}
      >
        <Ionicons
          name={icon}
          size={16}
          color={focused ? colors.primary : colors.textMuted}
          style={styles.inputIcon}
        />
        {prefix && <Text style={styles.prefix}>{prefix}</Text>}
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={colors.borderStrong}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </View>
      {error && <Text style={styles.fieldError}>{error}</Text>}
    </View>
  );
}

function getCartaoLabel(cartao: CartaoComInstituicao) {
  const instituicao = cartao.instituicao?.nome ?? "Instituicao";
  return `${instituicao} - ${cartao.nome}`;
}

function toDateValue(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function parseDateValue(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day || 1);
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(value: string, amount: number) {
  const date = parseDateValue(value);
  const nextMonth = new Date(date.getFullYear(), date.getMonth() + amount + 1, 0);
  const safeDay = Math.min(date.getDate(), nextMonth.getDate());

  return toDateValue(
    new Date(date.getFullYear(), date.getMonth() + amount, safeDay)
  );
}

function addYears(value: string, amount: number) {
  const date = parseDateValue(value);
  const nextMonth = new Date(date.getFullYear() + amount, date.getMonth() + 1, 0);
  const safeDay = Math.min(date.getDate(), nextMonth.getDate());

  return toDateValue(
    new Date(date.getFullYear() + amount, date.getMonth(), safeDay)
  );
}

function formatDate(value: string) {
  return parseDateValue(value).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatMonth(value: string, format: "short" | "long" = "long") {
  return parseDateValue(value).toLocaleDateString("pt-BR", {
    month: format,
    year: "numeric",
  });
}

function isSameDate(a: Date, b: Date) {
  return toDateValue(a) === toDateValue(b);
}

function getCalendarDays(monthValue: string) {
  const month = startOfMonth(parseDateValue(monthValue));
  const firstDayIndex = month.getDay();
  const gridStart = new Date(
    month.getFullYear(),
    month.getMonth(),
    1 - firstDayIndex
  );

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + index
    );

    return {
      date,
      value: toDateValue(date),
      inCurrentMonth: date.getMonth() === month.getMonth(),
    };
  });
}

function CartaoOption({
  cartao,
  selected,
  onPress,
}: {
  cartao: CartaoComInstituicao;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  const styles = useAppStyles(createStyles);
  return (
    <TouchableOpacity
      style={[styles.cartaoOption, selected && styles.cartaoOptionSelected]}
      onPress={onPress}
      activeOpacity={0.82}
    >
      <InstitutionLogo instituicao={cartao.instituicao} size="md" />
      <View style={styles.cartaoOptionTextWrap}>
        <Text style={styles.cartaoOptionName} numberOfLines={1}>
          {cartao.nome}
        </Text>
        <Text style={styles.cartaoOptionBank} numberOfLines={1}>
          {cartao.instituicao?.nome ?? "Instituicao removida"}
        </Text>
        <View style={styles.cartaoBrandRow}>
          <CardBrandBadge bandeira={cartao.bandeira} compact />
          {cartao.ultimos_digitos && (
            <Text style={styles.ultimosDigitos}>
              final {cartao.ultimos_digitos}
            </Text>
          )}
        </View>
      </View>
      {selected && (
        <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
      )}
    </TouchableOpacity>
  );
}

function CalendarModal({
  visible,
  selectedDate,
  eyebrow,
  onClose,
  onSelect,
}: {
  visible: boolean;
  selectedDate: string;
  eyebrow: string;
  onClose: () => void;
  onSelect: (value: string) => void;
}) {
  const { colors } = useAppTheme();
  const styles = useAppStyles(createStyles);
  const [viewingMonth, setViewingMonth] = useState(selectedDate);
  const calendarDays = useMemo(
    () => getCalendarDays(viewingMonth),
    [viewingMonth]
  );
  const today = useMemo(() => new Date(), []);
  const selected = parseDateValue(selectedDate);

  useEffect(() => {
    if (visible) setViewingMonth(selectedDate);
  }, [selectedDate, visible]);

  function handleSelect(value: string) {
    onSelect(value);
    onClose();
  }

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <View style={styles.calendarSheet}>
          <View style={styles.calendarHeader}>
            <View>
              <Text style={styles.calendarEyebrow}>{eyebrow}</Text>
              <Text style={styles.calendarTitle}>
                {formatMonth(viewingMonth)}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.calendarCloseBtn}
              onPress={onClose}
              activeOpacity={0.8}
              accessibilityLabel="Fechar calendario"
            >
              <Ionicons name="close" size={20} color={colors.textSubtle} />
            </TouchableOpacity>
          </View>

          <View style={styles.calendarNavRow}>
            <TouchableOpacity
              style={styles.calendarNavBtn}
              onPress={() => setViewingMonth((value) => addYears(value, -1))}
              activeOpacity={0.8}
              accessibilityLabel="Ano anterior"
            >
              <Ionicons name="play-back" size={16} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.calendarNavBtn}
              onPress={() => setViewingMonth((value) => addMonths(value, -1))}
              activeOpacity={0.8}
              accessibilityLabel="Mes anterior"
            >
              <Ionicons name="chevron-back" size={18} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.todayBtn}
              onPress={() => {
                const todayValue = toDateValue(today);
                handleSelect(todayValue);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.todayBtnText}>Hoje</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.calendarNavBtn}
              onPress={() => setViewingMonth((value) => addMonths(value, 1))}
              activeOpacity={0.8}
              accessibilityLabel="Proximo mes"
            >
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.primary}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.calendarNavBtn}
              onPress={() => setViewingMonth((value) => addYears(value, 1))}
              activeOpacity={0.8}
              accessibilityLabel="Proximo ano"
            >
              <Ionicons name="play-forward" size={16} color={colors.primary} />
            </TouchableOpacity>
          </View>

          <View style={styles.weekdaysRow}>
            {WEEKDAYS.map((weekday, index) => (
              <Text key={`${weekday}-${index}`} style={styles.weekdayText}>
                {weekday}
              </Text>
            ))}
          </View>

          <View style={styles.daysGrid}>
            {calendarDays.map((day) => {
              const selectedDay = isSameDate(day.date, selected);
              const todayDay = isSameDate(day.date, today);

              return (
                <TouchableOpacity
                  key={day.value}
                  style={[
                    styles.dayBtn,
                    selectedDay && styles.dayBtnSelected,
                    todayDay && !selectedDay && styles.dayBtnToday,
                  ]}
                  onPress={() => handleSelect(day.value)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.dayText,
                      !day.inCurrentMonth && styles.dayTextMuted,
                      todayDay && !selectedDay && styles.dayTextToday,
                      selectedDay && styles.dayTextSelected,
                    ]}
                  >
                    {day.date.getDate()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.calendarHint}>
            Use as setas duplas para trocar o ano rapidamente.
          </Text>
        </View>
      </View>
    </Modal>
  );
}

export default function NovaDividaScreen() {
  const router = useRouter();
  const { addDivida } = useDividas();
  const {
    cartoesAtivos,
    loading: loadingCartoes,
    error: cartoesError,
  } = useCartoes();
  
  const { colors } = useAppTheme();
  const styles = useAppStyles(createStyles);

  const [selectedCartaoId, setSelectedCartaoId] = useState<string | null>(null);
  const [descricao, setDescricao] = useState("");
  const [categoria, setCategoria] = useState("Outros");
  const [valorTotal, setValorTotal] = useState("");
  const [totalParcelas, setTotalParcelas] = useState("");
  const [recorrente, setRecorrente] = useState(false);
  const [dataCompra, setDataCompra] = useState(() =>
    toDateValue(new Date())
  );
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const dataCompraLabel = formatDate(dataCompra);

  const selectedCartao = useMemo(
    () => cartoesAtivos.find((cartao) => cartao.id === selectedCartaoId) ?? null,
    [cartoesAtivos, selectedCartaoId]
  );

  const primeiraFaturaCalculada = useMemo(() => {
    if (!selectedCartao) return null;

    return calcularPrimeiraFaturaPorCompra(
      parseDateValue(dataCompra),
      selectedCartao
    );
  }, [dataCompra, selectedCartao]);
  const primeiraFatura = primeiraFaturaCalculada
    ? toDateValue(primeiraFaturaCalculada.dataVencimento)
    : dataCompra;
  const primeiraFaturaLabel = formatDate(primeiraFatura);

  useEffect(() => {
    if (!cartoesAtivos.length) {
      setSelectedCartaoId(null);
      return;
    }

    const selectedStillExists = cartoesAtivos.some(
      (cartao) => cartao.id === selectedCartaoId
    );

    if (!selectedCartaoId || !selectedStillExists) {
      setSelectedCartaoId(cartoesAtivos[0].id);
    }
  }, [cartoesAtivos, selectedCartaoId]);

  const valorTotalNumber = useMemo(
    () => parsePositiveCurrencyInput(valorTotal),
    [valorTotal]
  );
  const totalParcelasNumber = useMemo(
    () => (recorrente ? 1 : parsePositiveIntegerInput(totalParcelas)),
    [recorrente, totalParcelas]
  );
  const valorParcelaNumber =
    valorTotalNumber !== null && totalParcelasNumber !== null
      ? recorrente
        ? valorTotalNumber
        : calcularValorParcela(valorTotalNumber, totalParcelasNumber)
      : null;

  const formErrors = useMemo(() => {
    const errors: Partial<Record<FormField, string>> = {};

    if (!selectedCartao) errors.cartao = "Cadastre e escolha um cartao.";

    if (!descricao.trim()) errors.descricao = "Informe uma descricao.";
    else if (descricao.trim().length < 2) {
      errors.descricao = "Use uma descricao um pouco maior.";
    }

    if (!valorTotal.trim()) errors.valorTotal = "Informe o valor total.";
    else if (valorTotalNumber === null) {
      errors.valorTotal = "Digite um valor maior que zero.";
    }

    if (!recorrente) {
      if (!totalParcelas.trim()) errors.totalParcelas = "Informe as parcelas.";
      else if (totalParcelasNumber === null) {
        errors.totalParcelas = "Digite um numero inteiro maior que zero.";
      }
    }

    return errors;
  }, [
    descricao,
    selectedCartao,
    totalParcelas,
    totalParcelasNumber,
    valorTotal,
    valorTotalNumber,
    recorrente,
  ]);

  const isFormValid = Object.keys(formErrors).length === 0;

  function getError(field: FormField, value?: string) {
    if (!submitted) return undefined;
    if (value !== undefined && !value.trim()) return formErrors[field];
    return formErrors[field];
  }

  async function handleSave() {
    setSubmitted(true);

    if (!isFormValid || saving || !selectedCartao) return;
    if (
      valorTotalNumber === null ||
      totalParcelasNumber === null ||
      valorParcelaNumber === null
    ) {
      return;
    }

    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSaving(true);

    const { error } = await addDivida({
      cartao_id: selectedCartao.id,
      banco: getCartaoLabel(selectedCartao),
      descricao: descricao.trim(),
      categoria: normalizeCategoria(categoria),
      valor_total: valorTotalNumber,
      parcelas_pagas: 0,
      total_parcelas: totalParcelasNumber,
      valor_parcela: valorParcelaNumber,
      data_compra: dataCompra,
      data_vencimento: primeiraFatura,
      recorrente,
    });

    setSaving(false);

    if (error) {
      Alert.alert("Erro ao salvar", error.message);
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  }

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.headerWrap}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-down" size={22} color={colors.textSubtle} />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <View style={styles.headerIconWrap}>
              <Ionicons name="card" size={18} color={colors.primary} />
            </View>
            <Text style={styles.headerTitle}>Nova compra</Text>
          </View>

          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>CARTAO</Text>
            <View style={styles.sectionCard}>
              {loadingCartoes ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={styles.loadingText}>Carregando cartoes...</Text>
                </View>
              ) : cartoesAtivos.length > 0 ? (
                <View style={styles.cartoesList}>
                  {cartoesAtivos.map((cartao) => (
                    <CartaoOption
                      key={cartao.id}
                      cartao={cartao}
                      selected={selectedCartaoId === cartao.id}
                      onPress={() => setSelectedCartaoId(cartao.id)}
                    />
                  ))}
                </View>
              ) : (
                <View style={styles.emptyCartoes}>
                  <Ionicons
                    name="wallet-outline"
                    size={24}
                    color={colors.primary}
                  />
                  <View style={styles.emptyTextWrap}>
                    <Text style={styles.emptyTitle}>Nenhum cartao ativo</Text>
                    <Text style={styles.emptyText}>
                      Cadastre uma instituicao e um cartao antes de salvar compras.
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.secondaryBtn}
                    onPress={() => router.push("/cartoes")}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.secondaryBtnText}>Ir para cartoes</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
            {getError("cartao") && (
              <Text style={styles.sectionError}>{getError("cartao")}</Text>
            )}
            {cartoesError && (
              <Text style={styles.sectionError}>{cartoesError}</Text>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>IDENTIFICACAO</Text>
            <View style={styles.sectionCard}>
              <InputField
                label="Descricao"
                icon="pricetag-outline"
                placeholder="Ex: iPhone, geladeira, curso"
                value={descricao}
                onChangeText={setDescricao}
                error={getError("descricao", descricao)}
              />
              <View style={styles.divider} />
              <View style={styles.categoryWrap}>
                <Text style={styles.label}>Tipo da compra</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.categoryList}
                >
                  {COMPRA_CATEGORIAS.map((item) => {
                    const selected = categoria === item;
                    return (
                      <TouchableOpacity
                        key={item}
                        style={[
                          styles.categoryChip,
                          selected && styles.categoryChipSelected,
                        ]}
                        onPress={() => setCategoria(item)}
                        activeOpacity={0.82}
                      >
                        <Text
                          style={[
                            styles.categoryChipText,
                            selected && styles.categoryChipTextSelected,
                          ]}
                        >
                          {item}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>DATA E FATURA</Text>
            <View style={styles.sectionCard}>
              <View style={styles.faturaWrap}>
                <Text style={styles.faturaTitle}>Data da compra</Text>
                <TouchableOpacity
                  style={styles.dateSelectorBtn}
                  onPress={() => setCalendarOpen(true)}
                  activeOpacity={0.82}
                  accessibilityLabel="Escolher data da compra"
                >
                  <View style={styles.dateSelectorIcon}>
                    <Ionicons
                      name="calendar-outline"
                      size={19}
                      color={colors.primary}
                    />
                  </View>
                  <View style={styles.dateSelectorTextWrap}>
                    <Text style={styles.dateSelectorValue}>
                      {dataCompraLabel}
                    </Text>
                    <Text style={styles.dateSelectorHint}>
                      Toque para abrir o calendario
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>

                <View style={styles.autoInvoiceBox}>
                  <View style={styles.autoInvoiceIcon}>
                    <Ionicons
                      name="sparkles-outline"
                      size={18}
                      color={colors.primary}
                    />
                  </View>
                  <View style={styles.autoInvoiceTextWrap}>
                    <Text style={styles.autoInvoiceLabel}>Fatura calculada</Text>
                    <Text style={styles.autoInvoiceValue}>
                      {primeiraFaturaLabel}
                    </Text>
                    {primeiraFaturaCalculada?.fechamentoEstimado && (
                      <Text style={styles.autoInvoiceHint}>
                        Fechamento estimado. Cadastre o fechamento do cartao para aumentar a precisao.
                      </Text>
                    )}
                  </View>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>VALORES</Text>
            <View style={styles.sectionCard}>
              <View style={styles.recorrenteRow}>
                <View style={styles.recorrenteInfo}>
                  <Text style={styles.recorrenteTitle}>Assinatura / Fixo Mensal</Text>
                  <Text style={styles.recorrenteDesc}>Lancado todos os meses</Text>
                </View>
                <Switch 
                  value={recorrente} 
                  onValueChange={setRecorrente}
                  trackColor={{ true: colors.primary, false: colors.borderStrong }} 
                />
              </View>
              <View style={styles.divider} />
              <InputField
                label={recorrente ? "Valor por mes" : "Valor total"}
                icon="cash-outline"
                placeholder="0,00"
                value={valorTotal}
                onChangeText={(text) => setValorTotal(formatInputAsCurrency(text))}
                error={getError("valorTotal", valorTotal)}
                keyboardType="numeric"
                prefix="R$"
              />
              {!recorrente && (
                <>
                  <View style={styles.divider} />
                  <InputField
                    label="Numero de parcelas"
                    icon="layers-outline"
                    placeholder="12"
                    value={totalParcelas}
                    onChangeText={setTotalParcelas}
                    error={getError("totalParcelas", totalParcelas)}
                    keyboardType="numeric"
                  />
                </>
              )}
            </View>
          </View>

          {valorParcelaNumber !== null &&
            totalParcelasNumber !== null &&
            valorTotalNumber !== null && (
              <View style={styles.preview}>
                <Ionicons
                  name="information-circle-outline"
                  size={15}
                  color={colors.primary}
                />
                <Text style={styles.previewText}>
                  {recorrente 
                    ? `O app vai acompanhar essa cobranca recorrente de ${formatCurrency(valorParcelaNumber)} em `
                    : `O app vai acompanhar ${totalParcelasNumber} parcelas de ${formatCurrency(valorParcelaNumber)} em `}
                  {selectedCartao ? getCartaoLabel(selectedCartao) : "um cartao"},
                  comecando em {primeiraFaturaLabel}.
                </Text>
              </View>
            )}

          <TouchableOpacity
            style={[
              styles.saveBtn,
              (!isFormValid || saving) && styles.saveBtnDisabled,
            ]}
            onPress={handleSave}
            activeOpacity={isFormValid && !saving ? 0.85 : 1}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color={colors.text} />
            ) : (
              <Ionicons name="checkmark-circle" size={20} color={colors.text} />
            )}
            <Text style={styles.saveBtnText}>
              {saving ? "Salvando..." : "Salvar compra"}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
      <CalendarModal
        visible={calendarOpen}
        selectedDate={dataCompra}
        eyebrow="DATA DA COMPRA"
        onClose={() => setCalendarOpen(false)}
        onSelect={setDataCompra}
      />
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerWrap: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  headerCenter: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  headerIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.text,
  },
  headerSpacer: {
    width: 40,
  },
  scroll: {
    padding: spacing.xl,
    paddingBottom: 48,
    gap: spacing.xl,
  },
  section: {
    gap: 0,
  },
  sectionLabel: {
    fontFamily: fonts.bold,
    fontSize: 10,
    color: colors.primary,
    letterSpacing: 2,
    marginBottom: spacing.md,
    marginLeft: spacing.xs,
  },
  sectionCard: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginHorizontal: spacing.lg,
  },
  fieldWrap: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  inputRowDefault: {
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  inputRowFocused: {
    borderColor: colors.borderStrong,
    backgroundColor: colors.card,
  },
  inputRowError: {
    borderColor: colors.danger,
  },
  inputIcon: {
    marginRight: spacing.sm,
  },
  prefix: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.textMuted,
    marginRight: spacing.xs,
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
    marginTop: spacing.sm,
  },
  sectionError: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.danger,
    marginTop: spacing.sm,
    marginLeft: spacing.xs,
  },
  faturaWrap: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  faturaTitle: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
  },
  recorrenteRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
  },
  recorrenteInfo: {
    flex: 1,
    paddingRight: spacing.md,
  },
  recorrenteTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.text,
  },
  recorrenteDesc: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  categoryWrap: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    gap: spacing.sm,
  },
  categoryList: {
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  categoryChip: {
    minHeight: 36,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryChipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  categoryChipText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.textMuted,
  },
  categoryChipTextSelected: {
    color: colors.primary,
  },
  dateSelectorBtn: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  dateSelectorIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  dateSelectorTextWrap: {
    flex: 1,
  },
  dateSelectorValue: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.text,
    textTransform: "capitalize",
  },
  dateSelectorHint: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  autoInvoiceBox: {
    minHeight: 74,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    padding: spacing.md,
  },
  autoInvoiceIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  autoInvoiceTextWrap: {
    flex: 1,
  },
  autoInvoiceLabel: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.primaryMuted,
  },
  autoInvoiceValue: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.primary,
    marginTop: 2,
    textTransform: "capitalize",
  },
  autoInvoiceHint: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.primaryMuted,
    lineHeight: 15,
    marginTop: spacing.xs,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(22, 32, 28, 0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
  },
  calendarSheet: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: colors.card,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  calendarHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  calendarEyebrow: {
    fontFamily: fonts.bold,
    fontSize: 10,
    color: colors.primary,
    letterSpacing: 1.5,
  },
  calendarTitle: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.text,
    marginTop: 2,
    textTransform: "capitalize",
  },
  calendarCloseBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  calendarNavRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  calendarNavBtn: {
    width: 42,
    height: 40,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  todayBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.cardAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  todayBtnText: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.primary,
  },
  weekdaysRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  weekdayText: {
    width: `${100 / 7}%`,
    textAlign: "center",
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.textMuted,
  },
  daysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: spacing.xs,
  },
  dayBtn: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.full,
  },
  dayBtnSelected: {
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  dayBtnToday: {
    backgroundColor: colors.primarySoft,
  },
  dayText: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.text,
  },
  dayTextMuted: {
    color: colors.borderStrong,
  },
  dayTextToday: {
    color: colors.primary,
  },
  dayTextSelected: {
    color: colors.text,
  },
  calendarHint: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
    lineHeight: 16,
    textAlign: "center",
  },
  cartoesList: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  cartaoOption: {
    minHeight: 74,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
  },
  cartaoOptionSelected: {
    borderColor: colors.borderStrong,
    backgroundColor: colors.cardAlt,
  },
  cartaoOptionTextWrap: {
    flex: 1,
  },
  cartaoOptionName: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.text,
  },
  cartaoOptionBank: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  cartaoBrandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  ultimosDigitos: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
  },
  loadingBox: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  loadingText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textMuted,
  },
  emptyCartoes: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  emptyTextWrap: {
    gap: 3,
  },
  emptyTitle: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.text,
  },
  emptyText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 18,
  },
  secondaryBtn: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.cardAlt,
    paddingHorizontal: spacing.md,
  },
  secondaryBtnText: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.primary,
  },
  preview: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  previewText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.primaryMuted,
    flex: 1,
    lineHeight: 18,
  },
  saveBtn: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.lg,
    marginTop: spacing.xs,
  },
  saveBtnDisabled: {
    backgroundColor: colors.surface,
    opacity: 0.5,
  },
  saveBtnText: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.text,
  },
});
