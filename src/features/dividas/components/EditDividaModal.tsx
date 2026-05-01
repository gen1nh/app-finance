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
import { COMPRA_CATEGORIAS, normalizeCategoria } from "../domain/categories";
import { calcularValorParcela } from "../domain/installments";
import type { Divida, DividaUpdate } from "../types";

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

type EditDividaModalProps = {
  visible: boolean;
  divida: Divida | null;
  onClose: () => void;
  onSave: (id: string, updates: DividaUpdate) => Promise<void>;
  isSaving: boolean;
};

export function EditDividaModal({
  visible,
  divida,
  onClose,
  onSave,
  isSaving,
}: EditDividaModalProps) {
  const [descricao, setDescricao] = useState("");
  const [categoria, setCategoria] = useState("Outros");
  const [valorTotal, setValorTotal] = useState("");
  const [totalParcelas, setTotalParcelas] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const { colors } = useAppTheme();
  const styles = useAppStyles(createStyles);
  const isRecorrente = !!divida?.recorrente;

  useEffect(() => {
    if (visible && divida) {
      setDescricao(divida.descricao);
      setCategoria(normalizeCategoria(divida.categoria));
      setValorTotal(divida.valor_total.toString());
      setTotalParcelas(divida.total_parcelas.toString());
      setSubmitted(false);
    }
  }, [visible, divida]);

  const valorTotalNumber = useMemo(() => parsePositiveCurrencyInput(valorTotal), [valorTotal]);
  const totalParcelasNumber = useMemo(
    () => (isRecorrente ? 1 : parsePositiveIntegerInput(totalParcelas)),
    [isRecorrente, totalParcelas]
  );

  const errors = useMemo(() => {
    const errs: Partial<Record<string, string>> = {};
    if (submitted && descricao.trim().length < 2) errs.descricao = "Minimo 2 caracteres.";
    if (submitted && valorTotalNumber === null) errs.valorTotal = "Valor invalido.";
    if (submitted && !isRecorrente && totalParcelasNumber === null) {
      errs.totalParcelas = "Valor invalido.";
    }
    return errs;
  }, [descricao, isRecorrente, valorTotalNumber, totalParcelasNumber, submitted]);

  const formValid =
    descricao.trim().length >= 2 &&
    valorTotalNumber !== null &&
    (isRecorrente || totalParcelasNumber !== null);

  async function handleSave() {
    setSubmitted(true);
    if (!formValid || isSaving || !divida) return;
    if (
      valorTotalNumber === null ||
      totalParcelasNumber === null
    ) {
      return;
    }

    const valorParcela = calcularValorParcela(valorTotalNumber, totalParcelasNumber);

    await onSave(divida.id, {
      descricao: descricao.trim(),
      categoria: normalizeCategoria(categoria),
      valor_total: valorTotalNumber,
      total_parcelas: totalParcelasNumber,
      valor_parcela: valorParcela,
    });
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title}>Editar Compra</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            <InputField
              label="O que foi comprado?"
              icon="cart-outline"
              placeholder="Ex: Celular, Curso, etc."
              value={descricao}
              onChangeText={setDescricao}
              error={errors.descricao}
            />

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

            <InputField
              label={isRecorrente ? "Valor mensal" : "Valor total da compra"}
              icon="cash-outline"
              placeholder="0,00"
              value={valorTotal}
              onChangeText={setValorTotal}
              error={errors.valorTotal}
              keyboardType="decimal-pad"
              prefix="R$"
            />

            {!isRecorrente && (
              <InputField
                label="Total de parcelas"
                icon="layers-outline"
                placeholder="12"
                value={totalParcelas}
                onChangeText={setTotalParcelas}
                error={errors.totalParcelas}
                keyboardType="numeric"
              />
            )}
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
              <Text style={styles.primaryBtnText}>Salvar alteracoes</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  content: { backgroundColor: colors.background, borderTopLeftRadius: radii.xl, borderTopRightRadius: radii.xl, maxHeight: "90%", paddingTop: spacing.lg },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.xl, marginBottom: spacing.md },
  title: { fontFamily: fonts.bold, fontSize: 18, color: colors.text },
  closeBtn: { padding: spacing.xs },
  scroll: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, gap: spacing.lg },
  fieldWrap: { gap: spacing.sm },
  label: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted },
  inputRow: { minHeight: 48, flexDirection: "row", alignItems: "center", borderRadius: radii.md, borderWidth: 1, paddingHorizontal: spacing.md },
  inputRowDefault: { borderColor: colors.border, backgroundColor: colors.surface },
  inputRowFocused: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  inputRowError: { borderColor: colors.danger },
  inputIcon: { marginRight: spacing.sm },
  prefix: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted, marginRight: spacing.xs },
  input: { flex: 1, fontFamily: fonts.medium, fontSize: 15, color: colors.text, padding: 0, margin: 0 },
  fieldError: { fontFamily: fonts.medium, fontSize: 11, color: colors.danger },
  categoryWrap: { gap: spacing.sm },
  categoryList: { gap: spacing.sm, paddingRight: spacing.xl },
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
  categoryChipTextSelected: { color: colors.primary },
  footer: { padding: spacing.xl, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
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
