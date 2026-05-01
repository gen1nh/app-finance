import { useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, Image, type StyleProp, type ViewStyle } from "react-native";
import { useAppStyles, useAppTheme, fonts, radii, spacing, shadows, type ThemeColors } from "@/src/shared/theme/tokens";
import { formatCurrency } from "@/src/shared/utils/formatters";
import { Ionicons } from "@expo/vector-icons";

import {
  getBandeiraMeta,
  getInstituicaoInitials,
  getInstituicaoLogoUrl,
} from "../utils/visualIdentity";

type InstituicaoVisual = {
  nome: string;
  cor_hex: string;
  dominio?: string | null;
  logo_url?: string | null;
};

type InstitutionLogoProps = {
  instituicao?: InstituicaoVisual | null;
  size?: "sm" | "md" | "lg";
  style?: StyleProp<ViewStyle>;
};

const LOGO_SIZES = {
  sm: 30,
  md: 40,
  lg: 52,
} as const;

export function InstitutionLogo({
  instituicao,
  size = "md",
  style,
}: InstitutionLogoProps) {
  const { colors } = useAppTheme();
  const styles = useAppStyles(createStyles);
  const [imageFailed, setImageFailed] = useState(false);
  const logoUrl = useMemo(
    () => getInstituicaoLogoUrl(instituicao ?? undefined),
    [instituicao]
  );
  const dimension = LOGO_SIZES[size];
  const showImage = logoUrl && !imageFailed;
  const fallbackColor = instituicao?.cor_hex ?? colors.primary;

  useEffect(() => {
    setImageFailed(false);
  }, [logoUrl]);

  return (
    <View
      style={[
        styles.logoWrap,
        {
          width: dimension,
          height: dimension,
          borderRadius: dimension / 2,
          backgroundColor: showImage ? colors.white : fallbackColor,
        },
        style,
      ]}
    >
      {showImage ? (
        <Image
          source={{ uri: logoUrl }}
          style={styles.logoImage}
          resizeMode="contain"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <Text
          style={[
            styles.logoInitials,
            {
              fontSize: size === "lg" ? 16 : 12,
            },
          ]}
        >
          {getInstituicaoInitials(instituicao?.nome)}
        </Text>
      )}
    </View>
  );
}

export function PremiumCreditCard({
  nome,
  instituicao,
  limite,
  ultimos_digitos,
  selected = false,
}: {
  nome: string;
  instituicao?: InstituicaoVisual | null;
  limite?: number | null;
  ultimos_digitos?: string | null;
  selected?: boolean;
}) {
  const { colors } = useAppTheme();
  const styles = useAppStyles(createStyles);
  const cardColor = instituicao?.cor_hex ?? "#272727";

  return (
    <View
      style={[
        styles.premiumCard,
        { backgroundColor: cardColor },
        selected && styles.premiumCardSelected,
      ]}
    >
      <View style={styles.cardHeader}>
        <InstitutionLogo instituicao={instituicao} size="sm" style={styles.cardLogo} />
        <Ionicons name="wifi-outline" size={20} color="rgba(255,255,255,0.6)" style={styles.contactless} />
      </View>

      <View style={styles.cardBody}>
        <Text style={styles.cardBalanceLabel}>Limite Disponível</Text>
        <Text style={styles.cardBalanceValue}>
          {formatCurrency(limite ?? 0)}
        </Text>
      </View>

      <View style={styles.cardFooter}>
        <Text style={styles.cardHolderName}>{nome.toUpperCase()}</Text>
        <View style={styles.cardDigitsRow}>
          <Text style={styles.cardDigitsPrefix}>****</Text>
          <Text style={styles.cardDigits}>{ultimos_digitos ?? "0000"}</Text>
        </View>
      </View>

      {!selected && <View style={styles.cardOverlay} />}
    </View>
  );
}

// Wrapper for Carousel to keep fixed width while Card stays 100%
export function CarouselPremiumCard(props: React.ComponentProps<typeof PremiumCreditCard>) {
  const styles = useAppStyles(createStyles);
  return (
    <View style={styles.premiumCardCarouselItem}>
      <PremiumCreditCard {...props} />
    </View>
  );
}

export function CardBrandBadge({
  bandeira,
  compact = false,
}: {
  bandeira?: string | null;
  compact?: boolean;
}) {
  const styles = useAppStyles(createStyles);
  const meta = getBandeiraMeta(bandeira);

  return (
    <View
      style={[
        styles.brandBadge,
        {
          backgroundColor: meta.background,
          minWidth: compact ? 44 : 64,
          height: compact ? 24 : 30,
        },
      ]}
    >
      <Text
        style={[
          styles.brandText,
          {
            color: meta.color,
            fontSize: compact ? 10 : 11,
          },
        ]}
      >
        {meta.shortLabel}
      </Text>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  logoWrap: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  logoImage: {
    width: "72%",
    height: "72%",
  },
  logoInitials: {
    fontFamily: fonts.black,
    color: colors.white,
  },
  premiumCard: {
    width: "100%", // Take full width of container
    height: 170,
    borderRadius: 20,
    justifyContent: "space-between",
    ...shadows.primary,
    overflow: "hidden",
  },
  cardContent: {
    flex: 1,
    padding: spacing.lg,
    justifyContent: "space-between",
    zIndex: 1, // Keep content above the overlay
  },
  premiumCardCarouselItem: {
    width: 280, // Fixed width only for the carousel items
    marginRight: spacing.md,
  },
  premiumCardSelected: {
    borderWidth: 2,
    borderColor: colors.white,
  },
  cardOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)", // Darken the card when not selected
    zIndex: 2, // This was the bug! I will move it to the back or use opacity on content
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardLogo: {
    backgroundColor: "rgba(255,255,255,0.2)",
    borderColor: "rgba(255,255,255,0.3)",
  },
  contactless: {
    transform: [{ rotate: "90deg" }],
  },
  cardBody: {
    marginTop: spacing.sm,
  },
  cardBalanceLabel: {
    fontFamily: fonts.medium,
    fontSize: 10,
    color: "rgba(255,255,255,0.7)",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  cardBalanceValue: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: colors.white,
    marginTop: 4,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  cardHolderName: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: "rgba(255,255,255,0.8)",
    letterSpacing: 0.5,
  },
  cardDigitsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  cardDigitsPrefix: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: "rgba(255,255,255,0.5)",
    marginTop: 4,
  },
  cardDigits: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.white,
  },
  brandBadge: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.sm,
    paddingHorizontal: 8,
  },
  brandText: {
    fontFamily: fonts.black,
  },
});
