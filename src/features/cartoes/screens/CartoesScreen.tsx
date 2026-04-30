import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import type { TextInputProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { useAppStyles, useAppTheme, fonts, radii, shadows, spacing } from "@/src/shared/theme/tokens";
import type { ThemeColors } from "@/src/shared/theme/tokens";
import { formatCurrency } from "@/src/shared/utils/formatters";
import {
  parsePositiveCurrencyInput,
  parsePositiveIntegerInput,
} from "@/src/shared/utils/number";

import { CardBrandBadge, InstitutionLogo } from "../components/CardIdentity";
import { EditCartaoModal } from "../components/EditCartaoModal";
import { useCartoes } from "../context/CartoesProvider";
import type { CartaoComInstituicao, Instituicao } from "../types";
import {
  CARTAO_BANDEIRAS,
  type CartaoBandeira,
} from "../utils/visualIdentity";

const PRESET_COLORS = ["#0F766E", "#2563EB", "#7C3AED", "#D97706", "#BE123C"];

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

function parseDayInput(input: string) {
  const parsed = parsePositiveIntegerInput(input);
  return parsed !== null && parsed <= 31 ? parsed : null;
}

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
          placeholderTextColor={colors.textMuted}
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

function InstituicaoPill({
  instituicao,
  selected,
  onPress,
}: {
  instituicao: Instituicao;
  selected: boolean;
  onPress: () => void;
}) {
  const styles = useAppStyles(createStyles);
  return (
    <TouchableOpacity
      style={[styles.instituicaoPill, selected && styles.instituicaoPillActive]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <InstitutionLogo instituicao={instituicao} size="sm" />
      <Text
        style={[
          styles.instituicaoPillText,
          selected && styles.instituicaoPillTextActive,
        ]}
        numberOfLines={1}
      >
        {instituicao.nome}
      </Text>
    </TouchableOpacity>
  );
}

function CartaoItem({
  cartao,
  pending,
  onToggle,
  onEdit,
  colors,
}: {
  cartao: CartaoComInstituicao;
  pending: boolean;
  onToggle: () => void;
  onEdit: () => void;
  colors: ThemeColors;
}) {
  const styles = useAppStyles(createStyles);
  return (
    <View style={[styles.cartaoItem, !cartao.ativo && styles.cartaoItemDisabled]}>
      <View
        style={[
          styles.cartaoAccent,
          { backgroundColor: cartao.instituicao?.cor_hex ?? colors.primary },
        ]}
      />
      <View style={styles.cartaoBody}>
        <View style={styles.cartaoTopLine}>
          <View style={styles.cartaoIdentity}>
            <InstitutionLogo instituicao={cartao.instituicao} size="md" />
            <View style={styles.cartaoTitleWrap}>
              <Text style={styles.cartaoNome} numberOfLines={1}>
              {cartao.nome}
              </Text>
              <Text style={styles.cartaoInstituicao} numberOfLines={1}>
              {cartao.instituicao?.nome ?? "Instituição removida"}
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
          </View>

          <View style={styles.cartaoActions}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.editBtn]}
              onPress={onEdit}
              activeOpacity={0.8}
              disabled={pending}
            >
              <Ionicons name="pencil-outline" size={16} color={colors.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionBtn,
                cartao.ativo ? styles.statusBtnActive : styles.statusBtnMuted,
              ]}
              onPress={onToggle}
              activeOpacity={0.8}
              disabled={pending}
            >
              {pending ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Ionicons
                  name={cartao.ativo ? "checkmark-circle" : "pause-circle"}
                  size={18}
                  color={cartao.ativo ? colors.success : colors.textMuted}
                />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.cartaoMetaGrid}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Vencimento</Text>
            <Text style={styles.metaValue}>dia {cartao.dia_vencimento}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Fechamento</Text>
            <Text style={styles.metaValue}>
              {cartao.dia_fechamento ? `dia ${cartao.dia_fechamento}` : "-"}
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Limite</Text>
            <Text style={styles.metaValue}>
              {cartao.limite ? formatCurrency(cartao.limite) : "-"}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

export default function CartoesScreen() {
  const { colors } = useAppTheme();
  const styles = useAppStyles(createStyles);
  const {
    instituicoes,
    cartoesComInstituicao,
    loading,
    refreshing,
    error,
    refresh,
    addInstituicao,
    addCartao,
    updateCartao,
    toggleCartaoAtivo,
    isOperacaoEmAndamento,
  } = useCartoes();

  const [instituicaoNome, setInstituicaoNome] = useState("");
  const [instituicaoCor, setInstituicaoCor] = useState(PRESET_COLORS[0]);
  const [instituicaoSelecionadaId, setInstituicaoSelecionadaId] = useState<
    string | null
  >(null);
  const [cartaoNome, setCartaoNome] = useState("");
  const [cartaoBandeira, setCartaoBandeira] =
    useState<CartaoBandeira | null>(null);
  const [ultimosDigitos, setUltimosDigitos] = useState("");
  const [diaVencimento, setDiaVencimento] = useState("");
  const [diaFechamento, setDiaFechamento] = useState("");
  const [limite, setLimite] = useState("");
  const [savingInstituicao, setSavingInstituicao] = useState(false);
  const [savingCartao, setSavingCartao] = useState(false);
  const [submittedInstituicao, setSubmittedInstituicao] = useState(false);
  const [submittedCartao, setSubmittedCartao] = useState(false);

  const [cartaoParaEditar, setCartaoParaEditar] = useState<CartaoComInstituicao | null>(null);
  const [isEditingCartao, setIsEditingCartao] = useState(false);

  const diaVencimentoNumber = useMemo(
    () => parseDayInput(diaVencimento),
    [diaVencimento]
  );
  const diaFechamentoNumber = useMemo(
    () => (diaFechamento.trim() ? parseDayInput(diaFechamento) : null),
    [diaFechamento]
  );
  const limiteNumber = useMemo(
    () => (limite.trim() ? parsePositiveCurrencyInput(limite) : null),
    [limite]
  );
  const ultimosDigitosNormalizados = useMemo(
    () => ultimosDigitos.replace(/\D/g, "").slice(0, 4),
    [ultimosDigitos]
  );

  const instituicaoError =
    submittedInstituicao && instituicaoNome.trim().length < 2
      ? "Use pelo menos 2 letras."
      : undefined;

  const cartaoErrors = useMemo(() => {
    const errors: Partial<
      Record<"nome" | "vencimento" | "fechamento" | "limite" | "ultimosDigitos", string>
    > = {};

    if (submittedCartao && cartaoNome.trim().length < 2) {
      errors.nome = "Use pelo menos 2 letras.";
    }

    if (submittedCartao && diaVencimentoNumber === null) {
      errors.vencimento = "Informe um dia entre 1 e 31.";
    }

    if (submittedCartao && diaFechamento.trim() && diaFechamentoNumber === null) {
      errors.fechamento = "Informe um dia entre 1 e 31.";
    }

    if (submittedCartao && limite.trim() && limiteNumber === null) {
      errors.limite = "Digite um valor maior que zero.";
    }

    if (
      submittedCartao &&
      ultimosDigitos.trim() &&
      ultimosDigitosNormalizados.length !== 4
    ) {
      errors.ultimosDigitos = "Informe exatamente 4 digitos.";
    }

    return errors;
  }, [
    cartaoNome,
    diaFechamento,
    diaFechamentoNumber,
    diaVencimentoNumber,
    limite,
    limiteNumber,
    submittedCartao,
    ultimosDigitos,
    ultimosDigitosNormalizados,
  ]);

  const instituicaoFormValid = instituicaoNome.trim().length >= 2;
  const cartaoFormValid =
    !!instituicaoSelecionadaId &&
    cartaoNome.trim().length >= 2 &&
    diaVencimentoNumber !== null &&
    (!diaFechamento.trim() || diaFechamentoNumber !== null) &&
    (!limite.trim() || limiteNumber !== null) &&
    (!ultimosDigitos.trim() || ultimosDigitosNormalizados.length === 4);

  useEffect(() => {
    if (!instituicoes.length) {
      setInstituicaoSelecionadaId(null);
      return;
    }

    const selectedStillExists = instituicoes.some(
      (instituicao) => instituicao.id === instituicaoSelecionadaId
    );

    if (!instituicaoSelecionadaId || !selectedStillExists) {
      setInstituicaoSelecionadaId(instituicoes[0].id);
    }
  }, [instituicoes, instituicaoSelecionadaId]);

  async function handleCreateInstituicao() {
    setSubmittedInstituicao(true);
    if (!instituicaoFormValid || savingInstituicao) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    setSavingInstituicao(true);

    const { data, error: caughtError } = await addInstituicao({
      nome: instituicaoNome,
      cor_hex: instituicaoCor,
      tipo: "banco",
    });

    setSavingInstituicao(false);

    if (caughtError) {
      Alert.alert("Erro ao salvar", caughtError.message);
      return;
    }

    setInstituicaoNome("");
    setSubmittedInstituicao(false);
    if (data) setInstituicaoSelecionadaId(data.id);
  }

  async function handleCreateCartao() {
    setSubmittedCartao(true);
    if (!cartaoFormValid || savingCartao || !instituicaoSelecionadaId) return;
    if (diaVencimentoNumber === null) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    setSavingCartao(true);

    const { error: caughtError } = await addCartao({
      instituicao_id: instituicaoSelecionadaId,
      nome: cartaoNome,
      dia_vencimento: diaVencimentoNumber,
      dia_fechamento: diaFechamentoNumber,
      limite: limiteNumber,
      bandeira: cartaoBandeira,
      ultimos_digitos: ultimosDigitosNormalizados || null,
    });

    setSavingCartao(false);

    if (caughtError) {
      Alert.alert("Erro ao salvar", caughtError.message);
      return;
    }

    setCartaoNome("");
    setCartaoBandeira(null);
    setUltimosDigitos("");
    setDiaVencimento("");
    setDiaFechamento("");
    setLimite("");
    setSubmittedCartao(false);
  }

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scroll}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              tintColor={colors.primary}
            />
          }
        >
          <View style={styles.header}>
            <View style={styles.headerIconWrap}>
              <Ionicons name="wallet-outline" size={22} color={colors.primary} />
            </View>
            <View style={styles.headerTextWrap}>
              <Text style={styles.eyebrow}>CARTEIRAS</Text>
              <Text style={styles.title}>Cartões e instituições</Text>
            </View>
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Instituições</Text>
              {loading && <ActivityIndicator size="small" color={colors.primary} />}
            </View>

            <View style={styles.panel}>
              <InputField
                label="Nome"
                icon="business-outline"
                placeholder="Ex: Nubank, Itaú, Inter"
                value={instituicaoNome}
                onChangeText={setInstituicaoNome}
                error={instituicaoError}
                autoCapitalize="words"
              />

              <View style={styles.colorRow}>
                {PRESET_COLORS.map((color) => (
                  <TouchableOpacity
                    key={color}
                    style={[
                      styles.colorSwatch,
                      { backgroundColor: color },
                      instituicaoCor === color && styles.colorSwatchActive,
                    ]}
                    onPress={() => setInstituicaoCor(color)}
                    activeOpacity={0.8}
                    accessibilityLabel={`Cor ${color}`}
                  />
                ))}
              </View>

              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  (!instituicaoFormValid || savingInstituicao) &&
                    styles.primaryBtnDisabled,
                ]}
                onPress={handleCreateInstituicao}
                activeOpacity={instituicaoFormValid && !savingInstituicao ? 0.85 : 1}
                disabled={savingInstituicao}
              >
                {savingInstituicao ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Ionicons name="add-circle" size={19} color={colors.white} />
                )}
                <Text style={styles.primaryBtnText}>
                  {savingInstituicao ? "Salvando..." : "Adicionar instituição"}
                </Text>
              </TouchableOpacity>
            </View>

            {instituicoes.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.instituicoesList}
              >
                {instituicoes.map((instituicao) => (
                  <InstituicaoPill
                    key={instituicao.id}
                    instituicao={instituicao}
                    selected={instituicaoSelecionadaId === instituicao.id}
                    onPress={() => setInstituicaoSelecionadaId(instituicao.id)}
                  />
                ))}
              </ScrollView>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Novo cartão</Text>

            <View style={styles.panel}>
              {instituicoes.length === 0 && (
                <View style={styles.emptyInline}>
                  <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
                  <Text style={styles.emptyInlineText}>
                    Cadastre uma instituição para criar o primeiro cartão.
                  </Text>
                </View>
              )}

              <InputField
                label="Nome do cartão"
                icon="card-outline"
                placeholder="Ex: Crédito principal"
                value={cartaoNome}
                onChangeText={setCartaoNome}
                error={cartaoErrors.nome}
                autoCapitalize="words"
              />

              <View style={styles.fieldWrap}>
                <Text style={styles.label}>Bandeira</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.bandeiraList}
                >
                  {CARTAO_BANDEIRAS.map((bandeira) => {
                    const selected = cartaoBandeira === bandeira.id;

                    return (
                      <TouchableOpacity
                        key={bandeira.id ?? "sem-bandeira"}
                        style={[
                          styles.bandeiraChip,
                          selected && styles.bandeiraChipActive,
                        ]}
                        onPress={() => setCartaoBandeira(bandeira.id)}
                        activeOpacity={0.8}
                      >
                        <CardBrandBadge bandeira={bandeira.id} compact />
                        <Text
                          style={[
                            styles.bandeiraChipText,
                            selected && styles.bandeiraChipTextActive,
                          ]}
                          numberOfLines={1}
                        >
                          {bandeira.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <InputField
                label="Ultimos 4 digitos"
                icon="keypad-outline"
                placeholder="1234"
                value={ultimosDigitos}
                onChangeText={(text) =>
                  setUltimosDigitos(text.replace(/\D/g, "").slice(0, 4))
                }
                error={cartaoErrors.ultimosDigitos}
                keyboardType="numeric"
              />

              <View style={styles.formGrid}>
                <View style={styles.gridItem}>
                  <InputField
                    label="Vencimento"
                    icon="calendar-outline"
                    placeholder="10"
                    value={diaVencimento}
                    onChangeText={setDiaVencimento}
                    error={cartaoErrors.vencimento}
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.gridItem}>
                  <InputField
                    label="Fechamento"
                    icon="time-outline"
                    placeholder="03"
                    value={diaFechamento}
                    onChangeText={setDiaFechamento}
                    error={cartaoErrors.fechamento}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <InputField
                label="Limite"
                icon="cash-outline"
                placeholder="0,00"
                value={limite}
                onChangeText={setLimite}
                error={cartaoErrors.limite}
                keyboardType="decimal-pad"
                prefix="R$"
              />

              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  (!cartaoFormValid || savingCartao || instituicoes.length === 0) &&
                    styles.primaryBtnDisabled,
                ]}
                onPress={handleCreateCartao}
                activeOpacity={cartaoFormValid && !savingCartao ? 0.85 : 1}
                disabled={savingCartao || instituicoes.length === 0}
              >
                {savingCartao ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Ionicons name="checkmark-circle" size={19} color={colors.white} />
                )}
                <Text style={styles.primaryBtnText}>
                  {savingCartao ? "Salvando..." : "Salvar cartão"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Cartões cadastrados</Text>
              <Text style={styles.countText}>{cartoesComInstituicao.length}</Text>
            </View>

            {cartoesComInstituicao.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="card-outline" size={24} color={colors.textMuted} />
                <Text style={styles.emptyTitle}>Nenhum cartão cadastrado</Text>
              </View>
            ) : (
              <View style={styles.cartoesList}>
                {cartoesComInstituicao.map((cartao) => (
                  <CartaoItem
                    key={cartao.id}
                    cartao={cartao}
                    pending={isOperacaoEmAndamento(cartao.id)}
                    colors={colors}
                    onToggle={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      void toggleCartaoAtivo(cartao);
                    }}
                    onEdit={() => setCartaoParaEditar(cartao)}
                  />
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <EditCartaoModal
        visible={!!cartaoParaEditar}
        cartao={cartaoParaEditar}
        onClose={() => setCartaoParaEditar(null)}
        isSaving={isEditingCartao}
        onSave={async (id, updates) => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setIsEditingCartao(true);
          const { error } = await updateCartao(id, updates);
          setIsEditingCartao(false);
          if (error) {
            Alert.alert("Erro ao editar", error.message);
          } else {
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            setCartaoParaEditar(null);
          }
        }}
      />
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    padding: spacing.xl,
    paddingBottom: 48,
    gap: spacing.xl,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  headerIconWrap: {
    width: 48,
    height: 48,
    borderRadius: radii.lg,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTextWrap: {
    flex: 1,
  },
  eyebrow: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.primary,
    letterSpacing: 1.5,
  },
  title: {
    fontFamily: fonts.extraBold,
    fontSize: 24,
    color: colors.text,
    marginTop: spacing.xs,
  },
  section: {
    gap: spacing.md,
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
  countText: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.textMuted,
  },
  panel: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.lg,
    ...shadows.none,
  },
  fieldWrap: {
    gap: spacing.sm,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textMuted,
  },
  inputRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
  },
  inputRowDefault: {
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  inputRowFocused: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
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
  },
  colorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  colorSwatch: {
    width: 34,
    height: 34,
    borderRadius: radii.full,
    borderWidth: 3,
    borderColor: colors.card,
  },
  colorSwatchActive: {
    borderColor: colors.text,
  },
  bandeiraList: {
    gap: spacing.sm,
    paddingRight: spacing.xl,
  },
  bandeiraChip: {
    minWidth: 116,
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingHorizontal: spacing.sm,
  },
  bandeiraChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  bandeiraChipText: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textMuted,
  },
  bandeiraChipTextActive: {
    color: colors.text,
  },
  primaryBtn: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    ...shadows.button,
  },
  primaryBtnDisabled: {
    backgroundColor: colors.borderStrong,
    ...shadows.none,
  },
  primaryBtnText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.white,
  },
  instituicoesList: {
    gap: spacing.sm,
    paddingRight: spacing.xl,
  },
  instituicaoPill: {
    minHeight: 42,
    maxWidth: 180,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
  },
  instituicaoPillActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  instituicaoPillText: {
    flexShrink: 1,
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textMuted,
  },
  instituicaoPillTextActive: {
    color: colors.text,
  },
  formGrid: {
    flexDirection: "row",
    gap: spacing.md,
  },
  gridItem: {
    flex: 1,
  },
  emptyInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.primarySoft,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  emptyInlineText: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.primary,
    lineHeight: 18,
  },
  cartoesList: {
    gap: spacing.md,
  },
  cartaoItem: {
    flexDirection: "row",
    overflow: "hidden",
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cartaoItemDisabled: {
    opacity: 0.64,
  },
  cartaoAccent: {
    width: 6,
  },
  cartaoBody: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  cartaoTopLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  cartaoIdentity: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  cartaoTitleWrap: {
    flex: 1,
  },
  cartaoNome: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.text,
  },
  cartaoInstituicao: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 3,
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
    marginBottom: 4,
  },
  cartaoActions: {
    flexDirection: "row",
    gap: spacing.xs,
    alignItems: "center",
  },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  editBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.full,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  statusBtnActive: {
    backgroundColor: colors.successSoft,
    borderColor: colors.successSoft,
  },
  statusBtnMuted: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  cartaoMetaGrid: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  metaItem: {
    flex: 1,
    minHeight: 56,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    padding: spacing.sm,
    justifyContent: "center",
  },
  metaLabel: {
    fontFamily: fonts.medium,
    fontSize: 10,
    color: colors.textMuted,
  },
  metaValue: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.text,
    marginTop: 3,
  },
  emptyState: {
    minHeight: 120,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.borderStrong,
    backgroundColor: colors.card,
  },
  emptyTitle: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.textMuted,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  errorText: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.danger,
    lineHeight: 18,
  },
});
