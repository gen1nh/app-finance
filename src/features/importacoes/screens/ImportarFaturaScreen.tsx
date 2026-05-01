import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { CardBrandBadge, InstitutionLogo } from "@/src/features/cartoes/components/CardIdentity";
import { useCartoes } from "@/src/features/cartoes/context/CartoesProvider";
import type { CartaoComInstituicao } from "@/src/features/cartoes/types";
import { normalizeCategoria } from "@/src/features/dividas/domain/categories";
import {
  toDateOnly,
  type CartaoCalendarioFatura,
} from "@/src/features/dividas/domain/installments";
import { useDividas } from "@/src/features/dividas/context/DividasProvider";
import type { DividaInsert } from "@/src/features/dividas/types";
import {
  atualizarImportacaoFatura,
  criarImportacaoRascunho,
  registrarResultadoImportacao,
} from "@/src/features/importacoes/api/importacoesApi";
import { criarResultadoFaturaSimulado } from "@/src/features/importacoes/domain/mockExtraction";
import type {
  ArquivoFaturaInput,
  ItemDetectado,
  ResultadoLeituraFatura,
} from "@/src/features/importacoes/types";
import {
  fonts,
  radii,
  shadows,
  spacing,
  useAppStyles,
  useAppTheme,
} from "@/src/shared/theme/tokens";
import type { ThemeColors } from "@/src/shared/theme/tokens";
import { formatCurrency } from "@/src/shared/utils/formatters";

type FonteImportacao = ArquivoFaturaInput & {
  label: string;
};

function parseDateOnly(value?: string | null) {
  if (!value) return null;

  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return null;

  return new Date(year, month - 1, day);
}

function dateWithSafeDay(year: number, monthIndex: number, day: number) {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const safeDay = Math.min(Math.max(day, 1), lastDay);
  return new Date(year, monthIndex, safeDay);
}

function addMonthsKeepingDay(date: Date, amount: number) {
  return dateWithSafeDay(
    date.getFullYear(),
    date.getMonth() + amount,
    date.getDate()
  );
}

function formatDate(value?: string | null) {
  const date = parseDateOnly(value);
  if (!date) return "Nao detectado";

  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getBancoLabel(cartao: CartaoComInstituicao) {
  return cartao.instituicao
    ? `${cartao.instituicao.nome} - ${cartao.nome}`
    : cartao.nome;
}

function getFallbackVencimento(cartao: CartaoCalendarioFatura) {
  const hoje = new Date();
  return dateWithSafeDay(
    hoje.getFullYear(),
    hoje.getMonth(),
    cartao.dia_vencimento
  );
}

function getVencimentoImportado(
  item: ItemDetectado,
  resultado: ResultadoLeituraFatura,
  cartao: CartaoCalendarioFatura
) {
  const vencimentoBase =
    parseDateOnly(resultado.vencimentoDetectado) ?? getFallbackVencimento(cartao);
  const parcelaAtual = item.parcelaAtual && item.parcelaAtual > 0
    ? item.parcelaAtual
    : 1;

  return addMonthsKeepingDay(vencimentoBase, -(parcelaAtual - 1));
}

function roundCurrency(value: number) {
  return Math.round(value * 100) / 100;
}

function toDividaInsert(
  item: ItemDetectado,
  resultado: ResultadoLeituraFatura,
  cartao: CartaoComInstituicao
): DividaInsert {
  const totalParcelas = Math.max(1, Math.round(item.totalParcelas || 1));
  const valorParcela = roundCurrency(item.valor);
  const valorTotal = roundCurrency(valorParcela * totalParcelas);
  const vencimento = getVencimentoImportado(item, resultado, cartao);

  return {
    cartao_id: cartao.id,
    banco: getBancoLabel(cartao),
    descricao: item.descricao.trim(),
    categoria: normalizeCategoria(item.categoria),
    valor_total: valorTotal,
    total_parcelas: totalParcelas,
    valor_parcela: valorParcela,
    parcelas_pagas: 0,
    data_compra: item.dataCompra,
    data_vencimento: toDateOnly(vencimento),
    recorrente: false,
  };
}

async function salvarRegistroImportacao(
  fonte: FonteImportacao,
  resultado: ResultadoLeituraFatura,
  itens: ItemDetectado[],
  cartaoId: string
) {
  try {
    const importacao = await criarImportacaoRascunho(fonte, cartaoId);
    await registrarResultadoImportacao(
      importacao.id,
      { ...resultado, itens },
      cartaoId
    );
    await atualizarImportacaoFatura(importacao.id, { status: "confirmada" });
    return null;
  } catch (caughtError) {
    if (caughtError instanceof Error) return caughtError.message;
    return "Nao foi possivel gravar o historico da importacao.";
  }
}

export default function ImportarFaturaScreen() {
  const router = useRouter();
  const { cartoesAtivos } = useCartoes();
  const { addDivida } = useDividas();
  const { colors } = useAppTheme();
  const styles = useAppStyles(createStyles);
  const insets = useSafeAreaInsets();

  const [selectedCartaoId, setSelectedCartaoId] = useState<string | null>(null);
  const [fonte, setFonte] = useState<FonteImportacao | null>(null);
  const [resultado, setResultado] = useState<ResultadoLeituraFatura | null>(null);
  const [itens, setItens] = useState<ItemDetectado[]>([]);
  const [isReading, setIsReading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!selectedCartaoId && cartoesAtivos[0]) {
      setSelectedCartaoId(cartoesAtivos[0].id);
    }
  }, [cartoesAtivos, selectedCartaoId]);

  const selectedCartao = useMemo(
    () => cartoesAtivos.find((cartao) => cartao.id === selectedCartaoId) ?? null,
    [cartoesAtivos, selectedCartaoId]
  );

  const selectedItems = useMemo(
    () => itens.filter((item) => item.selecionado),
    [itens]
  );

  const selectedTotal = useMemo(
    () => selectedItems.reduce((total, item) => total + item.valor, 0),
    [selectedItems]
  );

  async function iniciarLeitura(arquivo: FonteImportacao) {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsReading(true);
    setFonte(arquivo);

    await new Promise((resolve) => setTimeout(resolve, 550));

    const leitura = criarResultadoFaturaSimulado();
    const resultadoComArquivo: ResultadoLeituraFatura = {
      ...leitura,
      nomeArquivo: arquivo.nome ?? leitura.nomeArquivo,
      tipoArquivo: arquivo.tipo,
    };

    setResultado(resultadoComArquivo);
    setItens(resultadoComArquivo.itens);
    setIsReading(false);
  }

  async function handlePickPdf() {
    const result = await DocumentPicker.getDocumentAsync({
      type: "application/pdf",
      copyToCacheDirectory: true,
      multiple: false,
    });

    if (result.canceled) return;

    const asset = result.assets[0];
    await iniciarLeitura({
      label: "PDF",
      tipo: "pdf",
      nome: asset.name,
      mimeType: asset.mimeType ?? "application/pdf",
      storagePath: asset.uri,
    });
  }

  async function handlePickImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Permissao necessaria",
        "Libere o acesso as imagens para importar um print."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.9,
    });

    if (result.canceled) return;

    const asset = result.assets[0];
    await iniciarLeitura({
      label: "Imagem",
      tipo: "imagem",
      nome: asset.fileName ?? "print-fatura.jpg",
      mimeType: asset.mimeType ?? "image/jpeg",
      storagePath: asset.uri,
    });
  }

  async function handleTakePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Permissao necessaria",
        "Libere a camera para fotografar a fatura ou comprovante."
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.9,
    });

    if (result.canceled) return;

    const asset = result.assets[0];
    await iniciarLeitura({
      label: "Foto",
      tipo: "print",
      nome: asset.fileName ?? "foto-fatura.jpg",
      mimeType: asset.mimeType ?? "image/jpeg",
      storagePath: asset.uri,
    });
  }

  function toggleItem(clientId: string) {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setItens((prev) =>
      prev.map((item) =>
        item.clientId === clientId
          ? { ...item, selecionado: !item.selecionado }
          : item
      )
    );
  }

  function updateItem(clientId: string, updates: Partial<ItemDetectado>) {
    setItens((prev) =>
      prev.map((item) =>
        item.clientId === clientId ? { ...item, ...updates } : item
      )
    );
  }

  async function handleConfirmarImportacao() {
    if (!resultado || !fonte) return;

    if (!selectedCartao) {
      Alert.alert("Escolha um cartao", "Selecione o cartao desta fatura.");
      return;
    }

    if (selectedItems.length === 0) {
      Alert.alert("Nada selecionado", "Selecione ao menos uma compra.");
      return;
    }

    setIsSaving(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    for (const item of selectedItems) {
      const divida = toDividaInsert(item, resultado, selectedCartao);
      const { error } = await addDivida(divida);
      if (error) {
        setIsSaving(false);
        Alert.alert("Erro ao importar", error.message);
        return;
      }
    }

    const historicoError = await salvarRegistroImportacao(
      fonte,
      resultado,
      itens,
      selectedCartao.id
    );

    setIsSaving(false);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    Alert.alert(
      "Importacao concluida",
      historicoError
        ? "As compras foram salvas. O historico da importacao fica disponivel depois de aplicar a migration 008."
        : "As compras selecionadas foram adicionadas na fatura.",
      [{ text: "Ver faturas", onPress: () => router.replace("/") }]
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.8}
            accessibilityLabel="Voltar"
          >
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.headerTextWrap}>
            <Text style={styles.eyebrow}>NOVA IMPORTACAO</Text>
            <Text style={styles.title}>Importar fatura</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cartao da fatura</Text>
          {cartoesAtivos.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="card-outline" size={24} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>Nenhum cartao ativo</Text>
              <Text style={styles.emptyText}>
                Cadastre um cartao antes de importar uma fatura.
              </Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.cardList}
            >
              {cartoesAtivos.map((cartao) => {
                const selected = cartao.id === selectedCartaoId;
                return (
                  <TouchableOpacity
                    key={cartao.id}
                    style={[styles.cartaoCard, selected && styles.cartaoCardActive]}
                    onPress={() => setSelectedCartaoId(cartao.id)}
                    activeOpacity={0.82}
                  >
                    <InstitutionLogo instituicao={cartao.instituicao} size="md" />
                    <View style={styles.cartaoInfo}>
                      <Text
                        style={[
                          styles.cartaoName,
                          selected && styles.cartaoNameActive,
                        ]}
                        numberOfLines={1}
                      >
                        {cartao.nome}
                      </Text>
                      <Text
                        style={[
                          styles.cartaoBank,
                          selected && styles.cartaoBankActive,
                        ]}
                        numberOfLines={1}
                      >
                        {cartao.instituicao?.nome ?? "Sem instituicao"}
                      </Text>
                      <CardBrandBadge bandeira={cartao.bandeira} compact />
                    </View>
                    {selected && (
                      <Ionicons
                        name="checkmark-circle"
                        size={21}
                        color={colors.text}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Arquivo ou print</Text>
          <View style={styles.sourceGrid}>
            <SourceButton
              icon="document-text-outline"
              title="PDF"
              subtitle="Fatura baixada"
              onPress={handlePickPdf}
              disabled={isReading}
              styles={styles}
            />
            <SourceButton
              icon="image-outline"
              title="Print"
              subtitle="Imagem salva"
              onPress={handlePickImage}
              disabled={isReading}
              styles={styles}
            />
            <SourceButton
              icon="camera-outline"
              title="Camera"
              subtitle="Foto agora"
              onPress={handleTakePhoto}
              disabled={isReading}
              styles={styles}
            />
          </View>

          {isReading && (
            <View style={styles.readingBox}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.readingText}>Lendo arquivo...</Text>
            </View>
          )}
        </View>

        {resultado && (
          <View style={styles.reviewWrap}>
            <View style={styles.summaryCard}>
              <View style={styles.summaryHeader}>
                <View>
                  <Text style={styles.eyebrow}>REVISAO</Text>
                  <Text style={styles.summaryTitle} numberOfLines={1}>
                    {resultado.nomeArquivo}
                  </Text>
                </View>
                <View style={styles.sourcePill}>
                  <Text style={styles.sourcePillText}>
                    {fonte?.label ?? resultado.tipoArquivo.toUpperCase()}
                  </Text>
                </View>
              </View>

              <View style={styles.summaryGrid}>
                <SummaryItem
                  icon="receipt-outline"
                  label="Total lido"
                  value={formatCurrency(resultado.totalDetectado)}
                  styles={styles}
                />
                <SummaryItem
                  icon="calendar-outline"
                  label="Vencimento"
                  value={formatDate(resultado.vencimentoDetectado)}
                  styles={styles}
                />
                <SummaryItem
                  icon="checkmark-done-outline"
                  label="Selecionado"
                  value={formatCurrency(selectedTotal)}
                  styles={styles}
                />
              </View>
            </View>

            <View style={styles.itemsHeader}>
              <Text style={styles.sectionTitle}>Compras detectadas</Text>
              <Text style={styles.itemsCounter}>
                {selectedItems.length}/{itens.length}
              </Text>
            </View>

            {itens.map((item) => (
              <ImportItemCard
                key={item.clientId}
                item={item}
                onToggle={() => toggleItem(item.clientId)}
                onUpdate={(updates) => updateItem(item.clientId, updates)}
                styles={styles}
                colors={colors}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {resultado && (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.xl) }]}>
          <View>
            <Text style={styles.footerLabel}>Total a adicionar</Text>
            <Text style={styles.footerValue}>{formatCurrency(selectedTotal)}</Text>
          </View>
          <TouchableOpacity
            style={[
              styles.confirmButton,
              (!selectedCartao || selectedItems.length === 0 || isSaving) &&
                styles.confirmButtonDisabled,
            ]}
            onPress={handleConfirmarImportacao}
            activeOpacity={0.86}
            disabled={!selectedCartao || selectedItems.length === 0 || isSaving}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color={colors.text} />
            ) : (
              <Ionicons name="checkmark-circle" size={18} color={colors.text} />
            )}
            <Text style={styles.confirmButtonText}>
              {isSaving ? "Salvando..." : "Adicionar"}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

function SourceButton({
  icon,
  title,
  subtitle,
  onPress,
  disabled,
  styles,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
  disabled: boolean;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <TouchableOpacity
      style={[styles.sourceButton, disabled && styles.sourceButtonDisabled]}
      onPress={onPress}
      activeOpacity={0.82}
      disabled={disabled}
    >
      <View style={styles.sourceIcon}>
        <Ionicons name={icon} size={21} color={styles.iconColor.color} />
      </View>
      <Text style={styles.sourceTitle}>{title}</Text>
      <Text style={styles.sourceSubtitle}>{subtitle}</Text>
    </TouchableOpacity>
  );
}

function SummaryItem({
  icon,
  label,
  value,
  styles,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={styles.summaryItem}>
      <Ionicons name={icon} size={16} color={styles.iconColor.color} />
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

function ImportItemCard({
  item,
  onToggle,
  onUpdate,
  styles,
  colors,
}: {
  item: ItemDetectado;
  onToggle: () => void;
  onUpdate: (updates: Partial<ItemDetectado>) => void;
  styles: ReturnType<typeof createStyles>;
  colors: ThemeColors;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editDesc, setEditDesc] = useState(item.descricao);
  const [editVal, setEditVal] = useState(item.valor.toString());
  const confidenceColor =
    item.confianca >= 0.85
      ? colors.success
      : item.confianca >= 0.65
        ? colors.warning
        : colors.danger;
  const parcelText =
    item.totalParcelas > 1
      ? `${item.parcelaAtual ?? 1}/${item.totalParcelas}`
      : "A vista";

  return (
    <TouchableOpacity
      style={[
        styles.itemCard,
        item.selecionado && styles.itemCardSelected,
        item.confianca < 0.65 && styles.itemCardWarning,
      ]}
      onPress={onToggle}
      activeOpacity={0.82}
    >
      <View style={styles.itemToggle}>
        <Ionicons
          name={item.selecionado ? "checkmark-circle" : "ellipse-outline"}
          size={24}
          color={item.selecionado ? colors.primary : colors.borderStrong}
        />
      </View>

      <View style={styles.itemBody}>
        <View style={styles.itemTopRow}>
          {isEditing ? (
            <View style={styles.editWrap}>
              <TextInput
                style={styles.editInput}
                value={editDesc}
                onChangeText={setEditDesc}
                placeholder="Descrição"
                placeholderTextColor={colors.textMuted}
                autoFocus
              />
              <TextInput
                style={[styles.editInput, styles.editInputValue]}
                value={editVal}
                onChangeText={(text) => setEditVal(text.replace(/[^0-9.]/g, ""))}
                placeholder="Valor"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
              />
              <TouchableOpacity
                onPress={() => {
                  const numVal = parseFloat(editVal);
                  onUpdate({
                    descricao: editDesc || item.descricao,
                    valor: isNaN(numVal) ? item.valor : numVal,
                  });
                  setIsEditing(false);
                }}
                style={styles.saveEditBtn}
              >
                <Ionicons name="checkmark" size={18} color={colors.primary} />
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle} numberOfLines={2}>
                  {item.descricao}
                </Text>
              </View>
              <Text style={styles.itemValue}>{formatCurrency(item.valor)}</Text>
              <TouchableOpacity onPress={() => setIsEditing(true)} style={styles.editBtn}>
                <Ionicons name="pencil" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            </>
          )}
        </View>

        <View style={styles.itemMetaRow}>
          <View style={styles.itemChip}>
            <Ionicons name="calendar-outline" size={13} color={colors.textMuted} />
            <Text style={styles.itemChipText}>{formatDate(item.dataCompra)}</Text>
          </View>
          <View style={styles.itemChip}>
            <Ionicons name="layers-outline" size={13} color={colors.textMuted} />
            <Text style={styles.itemChipText}>{parcelText}</Text>
          </View>
          <View style={styles.itemChip}>
            <Ionicons name="pricetag-outline" size={13} color={colors.textMuted} />
            <Text style={styles.itemChipText}>
              {normalizeCategoria(item.categoria)}
            </Text>
          </View>
        </View>

        <View style={styles.confidenceRow}>
          <View style={[styles.confidenceDot, { backgroundColor: confidenceColor }]} />
          <Text style={styles.confidenceText}>
            {Math.round(item.confianca * 100)}% de confianca
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scroll: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.xl,
      paddingBottom: 148,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      marginBottom: spacing["2xl"],
    },
    backButton: {
      width: 42,
      height: 42,
      borderRadius: radii.full,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    headerTextWrap: {
      flex: 1,
    },
    eyebrow: {
      fontFamily: fonts.bold,
      fontSize: 10,
      color: colors.primary,
      letterSpacing: 1.6,
    },
    title: {
      fontFamily: fonts.extraBold,
      fontSize: 28,
      color: colors.text,
      marginTop: 2,
    },
    section: {
      marginBottom: spacing["2xl"],
      gap: spacing.md,
    },
    sectionTitle: {
      fontFamily: fonts.bold,
      fontSize: 17,
      color: colors.text,
    },
    emptyCard: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.lg,
      padding: spacing.xl,
      gap: spacing.sm,
      alignItems: "center",
    },
    emptyTitle: {
      fontFamily: fonts.bold,
      fontSize: 16,
      color: colors.text,
    },
    emptyText: {
      fontFamily: fonts.regular,
      fontSize: 13,
      color: colors.textMuted,
      textAlign: "center",
    },
    cardList: {
      gap: spacing.md,
      paddingRight: spacing.xl,
    },
    cartaoCard: {
      width: 230,
      minHeight: 104,
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.lg,
      padding: spacing.lg,
    },
    cartaoCardActive: {
      backgroundColor: colors.cardAlt,
      borderColor: colors.borderStrong,
    },
    cartaoInfo: {
      flex: 1,
      gap: 4,
    },
    cartaoName: {
      fontFamily: fonts.bold,
      fontSize: 15,
      color: colors.text,
    },
    cartaoNameActive: {
      color: colors.text,
    },
    cartaoBank: {
      fontFamily: fonts.medium,
      fontSize: 12,
      color: colors.textMuted,
    },
    cartaoBankActive: {
      color: colors.textMuted,
    },
    sourceGrid: {
      flexDirection: "row",
      gap: spacing.md,
    },
    sourceButton: {
      flex: 1,
      minHeight: 116,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.lg,
      padding: spacing.md,
      justifyContent: "center",
      alignItems: "center",
      gap: spacing.xs,
    },
    sourceButtonDisabled: {
      opacity: 0.6,
    },
    sourceIcon: {
      width: 38,
      height: 38,
      borderRadius: 13,
      backgroundColor: colors.primarySoft,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: spacing.xs,
    },
    sourceTitle: {
      fontFamily: fonts.bold,
      fontSize: 14,
      color: colors.text,
    },
    sourceSubtitle: {
      fontFamily: fonts.medium,
      fontSize: 11,
      color: colors.textMuted,
      textAlign: "center",
    },
    readingBox: {
      minHeight: 48,
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      backgroundColor: colors.primarySoft,
      borderRadius: radii.md,
      paddingHorizontal: spacing.md,
    },
    readingText: {
      fontFamily: fonts.bold,
      fontSize: 13,
      color: colors.primaryMuted,
    },
    reviewWrap: {
      gap: spacing.md,
    },
    summaryCard: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.lg,
      padding: spacing.lg,
      gap: spacing.lg,
      ...shadows.primary,
    },
    summaryHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.md,
    },
    summaryTitle: {
      maxWidth: 220,
      fontFamily: fonts.bold,
      fontSize: 16,
      color: colors.text,
      marginTop: 2,
    },
    sourcePill: {
      minHeight: 30,
      borderRadius: radii.full,
      backgroundColor: colors.warningSoft,
      paddingHorizontal: spacing.md,
      alignItems: "center",
      justifyContent: "center",
    },
    sourcePillText: {
      fontFamily: fonts.bold,
      fontSize: 11,
      color: colors.warning,
    },
    summaryGrid: {
      flexDirection: "row",
      gap: spacing.md,
    },
    summaryItem: {
      flex: 1,
      minHeight: 88,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.md,
      padding: spacing.md,
      justifyContent: "center",
      gap: 3,
    },
    summaryLabel: {
      fontFamily: fonts.medium,
      fontSize: 10,
      color: colors.textMuted,
    },
    summaryValue: {
      fontFamily: fonts.bold,
      fontSize: 13,
      color: colors.text,
    },
    itemsHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: spacing.md,
    },
    itemsCounter: {
      fontFamily: fonts.bold,
      fontSize: 12,
      color: colors.primary,
    },
    itemCard: {
      flexDirection: "row",
      gap: spacing.md,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.lg,
      padding: spacing.md,
    },
    itemCardSelected: {
      borderColor: colors.primary,
    },
    itemCardWarning: {
      borderColor: "#F59E0B55",
    },
    itemToggle: {
      paddingTop: 1,
    },
    itemBody: {
      flex: 1,
      gap: spacing.sm,
    },
    itemTopRow: {
      flexDirection: "row",
      gap: spacing.sm,
      alignItems: "flex-start",
      justifyContent: "space-between",
    },
    itemTitle: {
      flex: 1,
      fontFamily: fonts.bold,
      fontSize: 15,
      color: colors.text,
      lineHeight: 20,
    },
    itemValue: {
      fontFamily: fonts.bold,
      fontSize: 15,
      color: colors.primary,
    },
    itemMetaRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm,
    },
    itemChip: {
      minHeight: 28,
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: colors.surface,
      borderRadius: radii.full,
      paddingHorizontal: spacing.sm,
    },
    itemChipText: {
      fontFamily: fonts.medium,
      fontSize: 11,
      color: colors.textMuted,
    },
    confidenceRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.xs,
    },
    confidenceDot: {
      width: 7,
      height: 7,
      borderRadius: radii.full,
    },
    confidenceText: {
      fontFamily: fonts.medium,
      fontSize: 11,
      color: colors.textMuted,
    },
    footer: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      minHeight: 92,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.md,
      backgroundColor: colors.card,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.md,
      paddingBottom: spacing.xl,
    },
    footerLabel: {
      fontFamily: fonts.medium,
      fontSize: 11,
      color: colors.textMuted,
    },
    footerValue: {
      fontFamily: fonts.extraBold,
      fontSize: 19,
      color: colors.text,
      marginTop: 2,
    },
    confirmButton: {
      minWidth: 132,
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
    confirmButtonDisabled: {
      opacity: 0.55,
    },
    confirmButtonText: {
      fontFamily: fonts.bold,
      fontSize: 14,
      color: colors.text,
    },
    iconColor: {
      color: colors.primary,
    },
    editWrap: {
      flex: 1,
      flexDirection: "row",
      gap: spacing.sm,
      alignItems: "center",
    },
    editInput: {
      flex: 2,
      minHeight: 36,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      borderRadius: radii.md,
      paddingHorizontal: spacing.sm,
      color: colors.text,
      fontFamily: fonts.medium,
      fontSize: 13,
    },
    editInputValue: {
      flex: 1,
      fontFamily: fonts.bold,
    },
    saveEditBtn: {
      width: 36,
      height: 36,
      backgroundColor: colors.primarySoft,
      borderRadius: radii.md,
      alignItems: "center",
      justifyContent: "center",
    },
    editBtn: {
      padding: spacing.xs,
    },
  });
