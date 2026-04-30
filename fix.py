import sys

with open('src/features/dividas/screens/NovaDividaScreen.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find('comecando em {primeiraFaturaLabel}.')
if idx != -1:
    content = content[:idx + len('comecando em {primeiraFaturaLabel}.')]

rest = """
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
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Ionicons name="checkmark-circle" size={20} color={colors.white} />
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
    height: 40,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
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
    backgroundColor: colors.primary,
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
    color: colors.white,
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
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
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
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    backgroundColor: colors.primary,
    paddingVertical: spacing.lg,
    borderRadius: radii.lg,
    marginTop: spacing.xs,
    ...shadows.button,
  },
  saveBtnDisabled: {
    backgroundColor: colors.border,
    ...shadows.none,
  },
  saveBtnText: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.white,
  },
});
"""

with open('src/features/dividas/screens/NovaDividaScreen.tsx', 'w', encoding='utf-8') as f:
    f.write(content + rest)
