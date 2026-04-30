import { useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, Image, type StyleProp, type ViewStyle } from "react-native";
import { useAppStyles, useAppTheme, fonts, radii, type ThemeColors } from "@/src/shared/theme/tokens";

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
