import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import type { TextInputProps } from "react-native";

import { useAppStyles, useAppTheme, fonts, radii, spacing } from "@/src/shared/theme/tokens";
import type { ThemeColors } from "@/src/shared/theme/tokens";
import {
  parsePositiveCurrencyInput,
  parsePositiveIntegerInput,
} from "@/src/shared/utils/number";

import { CardBrandBadge } from "./CardIdentity";
import type { CartaoComInstituicao, CartaoUpdate } from "../types";
import {
  CARTAO_BANDEIRAS,
  type CartaoBandeira,
} from "../utils/visualIdentity";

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

function parseDayInput(input: string) {
  const parsed = parsePositiveIntegerInput(input);
  return parsed !== null && parsed <= 31 ? parsed : null;
}

type EditCartaoModalProps = {
  visible: boolean;
  cartao: CartaoComInstituicao | null;
  onClose: () => void;
  onSave: (id: string, updates: CartaoUpdate) => Promise<void>;
  isSaving: boolean;
};

export function EditCartaoModal({
  visible,
  cartao,
  onClose,
  onSave,
  isSaving,
}: EditCartaoModalProps) {
  const [cartaoNome, setCartaoNome] = useState("");
  const [cartaoBandeira, setCartaoBandeira] = useState<CartaoBandeira | null>(null);
  const [ultimosDigitos, setUltimosDigitos] = useState("");
  const [diaVencimento, setDiaVencimento] = useState("");
  const [diaFechamento, setDiaFechamento] = useState("");
  const [limite, setLimite] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const { colors } = useAppTheme();
  const styles = useAppStyles(createStyles);

  useEffect(() => {
    if (visible && cartao) {
      setCartaoNome(cartao.nome);
      setCartaoBandeira(cartao.bandeira as CartaoBandeira | null);
      setUltimosDigitos(cartao.ultimos_digitos ?? "");
      setDiaVencimento(cartao.dia_vencimento.toString());
      setDiaFechamento(cartao.dia_fechamento?.toString() ?? "");
      setLimite(cartao.limite?.toString() ?? "");
      setSubmitted(false);
    }
  }, [visible, cartao]);

  const diaVencimentoNumber = useMemo(() => parseDayInput(diaVencimento), [diaVencimento]);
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

  const errors = useMemo(() => {
    const errs: Partial<Record<string, string>> = {};
    if (submitted && cartaoNome.trim().length < 2) errs.nome = "Use pelo menos 2 letras.";
    if (submitted && diaVencimentoNumber === null) errs.vencimento = "Informe um dia entre 1 e 31.";
    if (submitted && diaFechamento.trim() && diaFechamentoNumber === null) errs.fechamento = "Informe um dia entre 1 e 31.";
    if (submitted && limite.trim() && limiteNumber === null) errs.limite = "Valor invalido.";
    if (submitted && ultimosDigitos.trim() && ultimosDigitosNormalizados.length !== 4) errs.ultimosDigitos = "Exatamente 4 digitos.";
    return errs;
  }, [cartaoNome, diaFechamento, diaFechamentoNumber, diaVencimentoNumber, limite, limiteNumber, submitted, ultimosDigitos, ultimosDigitosNormalizados]);

  const formValid =
    cartaoNome.trim().length >= 2 &&
    diaVencimentoNumber !== null &&
    (!diaFechamento.trim() || diaFechamentoNumber !== null) &&
    (!limite.trim() || limiteNumber !== null) &&
    (!ultimosDigitos.trim() || ultimosDigitosNormalizados.length === 4);

  async function handleSave() {
    setSubmitted(true);
    if (!formValid || isSaving || !cartao) return;

    await onSave(cartao.id, {
      nome: cartaoNome,
      dia_vencimento: diaVencimentoNumber!,
      dia_fechamento: diaFechamentoNumber,
      limite: limiteNumber,
      bandeira: cartaoBandeira,
      ultimos_digitos: ultimosDigitosNormalizados || null,
    });
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title}>Editar Cartão</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            <InputField
              label="Nome do cartão"
              icon="card-outline"
              placeholder="Ex: Crédito principal"
              value={cartaoNome}
              onChangeText={setCartaoNome}
              error={errors.nome}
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
                      style={[styles.bandeiraChip, selected && styles.bandeiraChipActive]}
                      onPress={() => setCartaoBandeira(bandeira.id)}
                      activeOpacity={0.8}
                    >
                      <CardBrandBadge bandeira={bandeira.id} compact />
                      <Text style={[styles.bandeiraChipText, selected && styles.bandeiraChipTextActive]} numberOfLines={1}>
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
              onChangeText={(text) => setUltimosDigitos(text.replace(/\D/g, "").slice(0, 4))}
              error={errors.ultimosDigitos}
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
                  error={errors.vencimento}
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
                  error={errors.fechamento}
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
              error={errors.limite}
              keyboardType="decimal-pad"
              prefix="R$"
            />
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.primaryBtn, (!formValid || isSaving) && styles.primaryBtnDisabled]}
              onPress={handleSave}
              activeOpacity={0.85}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color={colors.text} />
              ) : (
                <Ionicons name="checkmark-circle" size={19} color={colors.text} />
              )}
              <Text style={styles.primaryBtnText}>Salvar alterações</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  content: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    maxHeight: "90%",
    paddingTop: spacing.lg,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.text,
  },
  closeBtn: {
    padding: spacing.xs,
  },
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  fieldWrap: { gap: spacing.sm },
  label: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted },
  inputRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
  },
  inputRowDefault: { borderColor: colors.border, backgroundColor: colors.surface },
  inputRowFocused: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  inputRowError: { borderColor: colors.danger },
  inputIcon: { marginRight: spacing.sm },
  prefix: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted, marginRight: spacing.xs },
  input: { flex: 1, fontFamily: fonts.medium, fontSize: 15, color: colors.text, padding: 0, margin: 0 },
  fieldError: { fontFamily: fonts.medium, fontSize: 11, color: colors.danger },
  bandeiraList: { gap: spacing.sm, paddingRight: spacing.xl },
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
  bandeiraChipActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  bandeiraChipText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.text, flex: 1 },
  bandeiraChipTextActive: { color: colors.primary },
  formGrid: { flexDirection: "row", gap: spacing.md },
  gridItem: { flex: 1 },
  footer: {
    padding: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  primaryBtn: {
    minHeight: 48,
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  primaryBtnDisabled: { opacity: 0.6 },
  primaryBtnText: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
});
