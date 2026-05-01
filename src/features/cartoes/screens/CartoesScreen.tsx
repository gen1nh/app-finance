import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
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
  Modal,
} from "react-native";
import type { TextInputProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";


import {
  CardBrandBadge,
  InstitutionLogo,
  PremiumCreditCard,
} from "../components/CardIdentity";
import { EditCartaoModal } from "../components/EditCartaoModal";
import { useCartoes } from "../context/CartoesProvider";
import type { CartaoComInstituicao } from "../types";
import {
  CARTAO_BANDEIRAS,
  type CartaoBandeira,
} from "../utils/visualIdentity";

import {
  fonts,
  radii,
  spacing,
  useAppStyles,
  useAppTheme,
} from "@/src/shared/theme/tokens";
import type { ThemeColors } from "@/src/shared/theme/tokens";
import {
  parsePositiveCurrencyInput,
  parsePositiveIntegerInput,
} from "@/src/shared/utils/number";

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
          color={focused ? colors.text : colors.textMuted}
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
      <PremiumCreditCard
        nome={cartao.nome}
        instituicao={cartao.instituicao}
        limite={cartao.limite}
        ultimos_digitos={cartao.ultimos_digitos}
        selected={cartao.ativo}
      />

      <View style={styles.cartaoActionsRow}>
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
        </View>

        <View style={styles.cartaoActions}>
          <TouchableOpacity
            style={[styles.actionBtn, pending && styles.actionBtnDisabled]}
            onPress={onEdit}
            activeOpacity={0.8}
            disabled={pending}
          >
            <Ionicons name="pencil-outline" size={17} color={colors.text} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, pending && styles.actionBtnDisabled]}
            onPress={onToggle}
            activeOpacity={0.8}
            disabled={pending}
          >
            {pending ? (
              <ActivityIndicator size="small" color={colors.text} />
            ) : (
              <Ionicons
                name={cartao.ativo ? "checkmark-circle" : "pause-circle"}
                size={18}
                color={cartao.ativo ? colors.text : colors.textMuted}
              />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

function SelectInstitutionModal({
  visible,
  instituicoes,
  selectedId,
  onSelect,
  onClose,
}: {
  visible: boolean;
  instituicoes: any[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const { colors } = useAppTheme();
  const styles = useAppStyles(createStyles);
  
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.institutionSheet}>
          <View style={styles.institutionSheetHeader}>
            <Text style={styles.institutionSheetTitle}>Selecione a Instituicao</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.institutionScroll}>
            {instituicoes.length === 0 ? (
               <Text style={styles.emptyTitle}>Sem instituicoes cadastradas.</Text>
            ) : (
              instituicoes.map(inst => {
                const selected = selectedId === inst.id;
                return (
                  <TouchableOpacity
                    key={inst.id}
                    style={[
                      styles.institutionOption,
                      selected && styles.institutionOptionSelected
                    ]}
                    onPress={() => {
                      onSelect(inst.id);
                      onClose();
                    }}
                    activeOpacity={0.8}
                  >
                    <InstitutionLogo instituicao={inst} size="md" />
                    <Text style={[
                      styles.institutionOptionText,
                      selected && styles.institutionOptionTextSelected
                    ]} numberOfLines={1}>
                      {inst.nome}
                    </Text>
                    {selected && (
                      <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
                    )}
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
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
    addCartao,
    updateCartao,
    toggleCartaoAtivo,
    isOperacaoEmAndamento,
  } = useCartoes();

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
  const [savingCartao, setSavingCartao] = useState(false);
  const [submittedCartao, setSubmittedCartao] = useState(false);
  const [cartaoParaEditar, setCartaoParaEditar] =
    useState<CartaoComInstituicao | null>(null);
  const [isEditingCartao, setIsEditingCartao] = useState(false);
  const [modalInstituicaoVisible, setModalInstituicaoVisible] = useState(false);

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

  const cartaoErrors = useMemo(() => {
    const errors: Partial<
      Record<
        "instituicao" | "nome" | "vencimento" | "fechamento" | "limite" | "ultimosDigitos",
        string
      >
    > = {};

    if (submittedCartao && !instituicaoSelecionadaId) {
      errors.instituicao = "Escolha a instituicao do cartao.";
    }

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
    instituicaoSelecionadaId,
    limite,
    limiteNumber,
    submittedCartao,
    ultimosDigitos,
    ultimosDigitosNormalizados,
  ]);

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
              <Text style={styles.title}>Cartoes</Text>
            </View>
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Novo cartao</Text>

            <View style={styles.panel}>
              <View style={styles.fieldWrap}>
                <Text style={styles.label}>Instituicao do cartao</Text>
                <TouchableOpacity 
                  style={[styles.inputRow, styles.inputRowDefault]}
                  onPress={() => setModalInstituicaoVisible(true)}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="business-outline"
                    size={16}
                    color={colors.textMuted}
                    style={styles.inputIcon}
                  />
                  <Text style={[styles.input, { paddingVertical: 14 }]}>
                    {instituicaoSelecionadaId 
                      ? instituicoes.find(i => i.id === instituicaoSelecionadaId)?.nome 
                      : (loading ? "Carregando..." : "Selecione uma instituicao")}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
                </TouchableOpacity>
                {cartaoErrors.instituicao && (
                  <Text style={styles.fieldError}>
                    {cartaoErrors.instituicao}
                  </Text>
                )}
              </View>

              <InputField
                label="Nome do cartao"
                icon="card-outline"
                placeholder="Ex: Credito principal"
                value={cartaoNome}
                onChangeText={setCartaoNome}
                error={cartaoErrors.nome}
                autoCapitalize="words"
              />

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
                  <ActivityIndicator size="small" color={colors.text} />
                ) : (
                  <Ionicons name="checkmark-circle" size={19} color={colors.text} />
                )}
                <Text style={styles.primaryBtnText}>
                  {savingCartao ? "Salvando..." : "Salvar cartao"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Cartoes cadastrados</Text>
              <Text style={styles.countText}>{cartoesComInstituicao.length}</Text>
            </View>

            {cartoesComInstituicao.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="card-outline" size={24} color={colors.textMuted} />
                <Text style={styles.emptyTitle}>Nenhum cartao cadastrado</Text>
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

      <SelectInstitutionModal 
        visible={modalInstituicaoVisible}
        instituicoes={instituicoes}
        selectedId={instituicaoSelecionadaId}
        onSelect={setInstituicaoSelecionadaId}
        onClose={() => setModalInstituicaoVisible(false)}
      />
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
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
    sectionError: {
      fontFamily: fonts.medium,
      fontSize: 11,
      color: colors.danger,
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
    },
    bandeiraList: {
      gap: spacing.sm,
      paddingRight: spacing.xl,
    },
    bandeiraChip: {
      minWidth: 116,
      minHeight: 48,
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
      borderColor: colors.borderStrong,
      backgroundColor: colors.cardAlt,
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
      minHeight: 48,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: spacing.sm,
      backgroundColor: colors.cardAlt,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      borderRadius: radii.md,
      paddingHorizontal: spacing.lg,
    },
    primaryBtnDisabled: {
      opacity: 0.5,
    },
    primaryBtnText: {
      fontFamily: fonts.bold,
      fontSize: 15,
      color: colors.text,
    },
    pickerContainer: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.md,
      backgroundColor: colors.surface,
      overflow: "hidden",
    },
    picker: {
      height: 48,
      color: colors.text,
      backgroundColor: "transparent",
    },
    formGrid: {
      flexDirection: "row",
      gap: spacing.md,
    },
    gridItem: {
      flex: 1,
    },
    emptyInline: {
      minHeight: 56,
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      backgroundColor: colors.card,
      borderRadius: radii.md,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
    },
    emptyInlineText: {
      flex: 1,
      fontFamily: fonts.medium,
      fontSize: 13,
      color: colors.textMuted,
      lineHeight: 18,
    },
    cartoesList: {
      gap: spacing.md,
    },
    cartaoItem: {
      backgroundColor: colors.card,
      borderRadius: radii.xl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      gap: spacing.md,
    },
    cartaoItemDisabled: {
      opacity: 0.72,
    },
    cartaoActionsRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.md,
    },
    cartaoMetaGrid: {
      flex: 1,
      flexDirection: "row",
      gap: spacing.sm,
    },
    metaItem: {
      flex: 1,
      minHeight: 48,
      borderRadius: radii.md,
      backgroundColor: colors.surface,
      paddingHorizontal: spacing.sm,
      justifyContent: "center",
    },
    metaLabel: {
      fontFamily: fonts.medium,
      fontSize: 9,
      color: colors.textMuted,
      textTransform: "uppercase",
    },
    metaValue: {
      fontFamily: fonts.bold,
      fontSize: 11,
      color: colors.text,
      marginTop: 2,
    },
    cartaoActions: {
      flexDirection: "row",
      gap: spacing.sm,
    },
    actionBtn: {
      width: 48,
      height: 48,
      borderRadius: radii.md,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.borderStrong,
      backgroundColor: colors.cardAlt,
    },
    actionBtnDisabled: {
      opacity: 0.5,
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
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.5)",
      justifyContent: "flex-end",
    },
    institutionSheet: {
      backgroundColor: colors.background,
      borderTopLeftRadius: radii.xl,
      borderTopRightRadius: radii.xl,
      maxHeight: "80%",
    },
    institutionSheetHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      padding: spacing.xl,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    institutionSheetTitle: {
      fontFamily: fonts.bold,
      fontSize: 18,
      color: colors.text,
    },
    closeBtn: {
      padding: spacing.xs,
    },
    institutionScroll: {
      padding: spacing.xl,
      gap: spacing.md,
      paddingBottom: 60,
    },
    institutionOption: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      padding: spacing.md,
      borderRadius: radii.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    institutionOptionSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    institutionOptionText: {
      flex: 1,
      fontFamily: fonts.semiBold,
      fontSize: 15,
      color: colors.text,
    },
    institutionOptionTextSelected: {
      color: colors.primary,
    },
  });
