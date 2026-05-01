import { env } from "@/src/config/env";

export type CartaoBandeira =
  | "visa"
  | "mastercard"
  | "elo"
  | "amex"
  | "hipercard"
  | "outro";

export type BandeiraOption = {
  id: CartaoBandeira | null;
  label: string;
  shortLabel: string;
  color: string;
  background: string;
  logoUrl?: string;
};

export const CARTAO_BANDEIRAS: BandeiraOption[] = [
  {
    id: null,
    label: "Sem bandeira",
    shortLabel: "CARD",
    color: "#66736D",
    background: "#EEF4F1",
  },
  {
    id: "visa",
    label: "Visa",
    shortLabel: "VISA",
    color: "#1A1F71",
    background: "#E9EDFF",
    logoUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Visa_Inc._logo.svg/800px-Visa_Inc._logo.svg.png",
  },
  {
    id: "mastercard",
    label: "Mastercard",
    shortLabel: "MC",
    color: "#EB001B",
    background: "#FFF0E5",
    logoUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Mastercard-logo.svg/800px-Mastercard-logo.svg.png",
  },
  {
    id: "elo",
    label: "Elo",
    shortLabel: "ELO",
    color: "#111827",
    background: "#F3F4F6",
    logoUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fa/Link_Elo_logo.png/800px-Link_Elo_logo.png",
  },
  {
    id: "amex",
    label: "American Express",
    shortLabel: "AMEX",
    color: "#006FCF",
    background: "#E6F3FF",
    logoUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fa/American_Express_logo_%282018%29.svg/800px-American_Express_logo_%282018%29.svg.png",
  },
  {
    id: "hipercard",
    label: "Hipercard",
    shortLabel: "HIPER",
    color: "#B91C1C",
    background: "#FEE2E2",
    logoUrl: "https://logospng.org/download/hipercard/logo-hipercard-2048.png",
  },
  {
    id: "outro",
    label: "Outro",
    shortLabel: "CARD",
    color: "#40504A",
    background: "#EEF4F1",
  },
];

const BRAZILIAN_BANK_DOMAINS = [
  {
    domain: "nubank.com.br",
    aliases: ["nubank", "nu bank", "nu"],
  },
  {
    domain: "itau.com.br",
    aliases: ["itau"],
  },
  {
    domain: "bancointer.com.br",
    aliases: ["inter", "banco inter"],
  },
  {
    domain: "bradesco.com.br",
    aliases: ["bradesco"],
  },
  {
    domain: "santander.com.br",
    aliases: ["santander"],
  },
  {
    domain: "bb.com.br",
    aliases: ["banco do brasil", "brasil", "bb"],
  },
  {
    domain: "caixa.gov.br",
    aliases: ["caixa", "caixa economica", "caixa economica federal"],
  },
  {
    domain: "c6bank.com.br",
    aliases: ["c6", "c6 bank"],
  },
  {
    domain: "btgpactual.com",
    aliases: ["btg", "btg pactual"],
  },
  {
    domain: "mercadopago.com.br",
    aliases: ["mercado pago", "mercadopago"],
  },
  {
    domain: "picpay.com",
    aliases: ["picpay", "pic pay"],
  },
  {
    domain: "bancopan.com.br",
    aliases: ["pan", "banco pan"],
  },
  {
    domain: "neon.com.br",
    aliases: ["neon", "banco neon"],
  },
  {
    domain: "willbank.com.br",
    aliases: ["will", "will bank"],
  },
  {
    domain: "digio.com.br",
    aliases: ["digio"],
  },
  {
    domain: "original.com.br",
    aliases: ["original", "banco original"],
  },
  {
    domain: "next.me",
    aliases: ["next"],
  },
  {
    domain: "xp.com.br",
    aliases: ["xp", "xp investimentos"],
  },
  {
    domain: "sicredi.com.br",
    aliases: ["sicredi"],
  },
  {
    domain: "sicoob.com.br",
    aliases: ["sicoob"],
  },
  {
    domain: "banrisul.com.br",
    aliases: ["banrisul"],
  },
  {
    domain: "porto.com.br",
    aliases: ["porto", "porto bank", "porto seguro"],
  },
] as const;

function normalizeSearchText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function getKnownDomainByName(nome: string) {
  const normalizedName = normalizeSearchText(nome);
  if (!normalizedName) return null;

  return (
    BRAZILIAN_BANK_DOMAINS.find((item) =>
      item.aliases.some((alias) => {
        const normalizedAlias = normalizeSearchText(alias);
        return (
          normalizedName === normalizedAlias ||
          normalizedName.includes(normalizedAlias)
        );
      })
    )?.domain ?? null
  );
}

export function getBandeiraMeta(value?: string | null) {
  return (
    CARTAO_BANDEIRAS.find((option) => option.id === value) ??
    CARTAO_BANDEIRAS[CARTAO_BANDEIRAS.length - 1]
  );
}

export function normalizarDominio(value?: string | null) {
  const trimmed = value?.trim();
  if (!trimmed) return null;

  const semProtocolo = trimmed
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "");
  const dominio = semProtocolo.split(/[/?#]/)[0]?.toLowerCase();

  if (!dominio || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(dominio)) {
    return null;
  }

  return dominio;
}

export function normalizarUrlImagem(value?: string | null) {
  const trimmed = value?.trim();
  if (!trimmed) return null;

  const url = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  if (!/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(url)) {
    return null;
  }

  return url;
}

export function getLogoUrlPorDominio(dominio?: string | null) {
  const dominioNormalizado = normalizarDominio(dominio);
  if (!dominioNormalizado) return null;

  return `https://logos.hunter.io/${encodeURIComponent(dominioNormalizado)}`;
}

export function getLogoDevNameUrl(nome?: string | null) {
  const trimmed = nome?.trim();
  if (!trimmed || !env.logoDevToken) return null;

  return `https://img.logo.dev/name/${encodeURIComponent(
    trimmed
  )}?token=${encodeURIComponent(env.logoDevToken)}&size=128&format=png`;
}

export function getInstituicaoLogoUrl(instituicao?: {
  nome?: string | null;
  dominio?: string | null;
  logo_url?: string | null;
}) {
  const fallbackDomain =
    instituicao?.dominio ?? getKnownDomainByName(instituicao?.nome ?? "");

  return (
    normalizarUrlImagem(instituicao?.logo_url) ??
    getLogoDevNameUrl(instituicao?.nome) ??
    getLogoUrlPorDominio(fallbackDomain)
  );
}

export function resolveInstituicaoVisual(nome: string) {
  const domain = getKnownDomainByName(nome);

  return {
    dominio: domain,
    logo_url: getLogoDevNameUrl(nome) ?? getLogoUrlPorDominio(domain),
  };
}

export function getInstituicaoInitials(nome?: string | null) {
  const words = nome?.trim().split(/\s+/).filter(Boolean) ?? [];
  const initials = words.slice(0, 2).map((word) => word[0]?.toUpperCase());

  return initials.join("") || "?";
}
