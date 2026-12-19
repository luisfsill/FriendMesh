import { Platform, type TextStyle, useWindowDimensions, type ViewStyle } from "react-native";

/**
 * Visual das redes sociais de 2007: cartões brancos sobre azul-claro, barra azul no topo, linhas listradas e letra pequena.
 * Só existe o tema claro. Todo texto tem contraste de 4,5:1 (WCAG AA) com o fundo em que aparece.
 */
export const colors = {
  /** Fundo de todas as páginas de dentro e da entrada. */
  background: "#D8E4F4",
  entry: "#D4DDED",
  /** Barra do topo, de cima para baixo. */
  barTop: "#4F7BB6",
  barDeep: "#426DA6",
  barEdge: "#355C90",
  /** E-mail da conta na barra do topo: azul-escuro. */
  barText: "#0E2A52",
  /** Cartões, campos e janelas. */
  surface: "#FFFFFF",
  /** Linhas alternadas do perfil e das listas. */
  zebra: "#DEEBF9",
  fill: "#ECF6FC",
  /** Quadrinhos de amigos e comunidades. */
  cell: "#F0F2F5",
  separator: "#D3DFEE",
  /** Aba inativa e contorno de campo. */
  edge: "#9DB2CF",
  footer: "#B9CBE7",
  footerText: "#174B73",
  label: "#333333",
  secondaryLabel: "#5A626C",
  accent: "#2F62A0",
  onAccent: "#FFFFFF",
  accentSoft: "#DEEBF9",
  /** Links. */
  accentText: "#1F6296",
  /** A marca: o primeiro na logo e em detalhes, o segundo em texto. */
  pink: "#E6258C",
  pinkText: "#B8136F",
  success: "#2E8B3D",
  successText: "#23702F",
  successSoft: "#E3F4E4",
  warm: "#7A5200",
  warmSoft: "#FFF6D6",
  danger: "#B3261E",
  destructive: "#B3261E",
  switchOff: "#7B8794",
} as const;

export type Palette = { readonly [K in keyof typeof colors]: string };

export function useTheme(): { colors: Palette } {
  return THEME;
}
const THEME = { colors };

/** Os dois pontos de quebra: coluna única, duas colunas, três colunas. A página ocupa a janela toda. */
const TABLET = 640;
const DESKTOP = 960;

export type Layout = "phone" | "tablet" | "desktop";

export function useLayout(): Layout {
  const { width } = useWindowDimensions();
  return width >= DESKTOP ? "desktop" : width >= TABLET ? "tablet" : "phone";
}

/** Letra pequena de computador ou a maior, de toque. */
export const useWide = (): boolean => useLayout() !== "phone";

/** Sobreposições presas à janela: na web quem rola é o documento, então `absolute` rolaria junto com a página. */
export const pinned: ViewStyle = { position: Platform.OS === "web" ? ("fixed" as "absolute") : "absolute" };

/** "emoji-grande" só tem emojis, maiores que a letra; a fonte é a do sistema (public/index.html). */
export const family = Platform.select({ web: "emoji-grande, Verdana, Tahoma, 'DejaVu Sans', sans-serif", default: undefined });

const text = (fontSize: number, lineHeight: number, fontWeight: TextStyle["fontWeight"] = "400"): TextStyle => ({ fontFamily: family, fontSize, lineHeight, fontWeight });

/** Celular: tamanhos de toque. */
export const type = {
  largeTitle: text(22, 28),
  title1: text(20, 26),
  title2: text(18, 24),
  title3: text(16, 22, "700"),
  headline: text(15, 20, "700"),
  body: text(15, 21),
  callout: text(15, 21),
  subheadline: text(14, 19),
  footnote: text(13, 18),
  caption: text(12, 16),
} satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof type;

/** Tablet e computador: a letra miúda da época. */
export const typeWide: Record<TextVariant, TextStyle> = {
  largeTitle: text(20, 26),
  title1: text(18, 24),
  title2: text(16, 22),
  title3: text(14, 19, "700"),
  headline: text(12, 17, "700"),
  body: text(12, 17),
  callout: text(12, 17),
  subheadline: text(12, 17),
  footnote: text(11, 16),
  caption: text(11, 15),
};

export const useType = (): Record<TextVariant, TextStyle> => (useWide() ? typeWide : type);

/** Campos de texto: no celular, 16 px; com menos que isso o Safari do iPhone aproxima a página ao tocar. */
export const useInputType = (): TextStyle => (useWide() ? text(12, 17) : text(16, 21));

export const space = { xs: 4, sm: 8, md: 10, lg: 14, xl: 18, xxl: 28 } as const;
export const radius = { sm: 3, md: 4, lg: 6, pill: 999 } as const;
/** O canto superior direito do cartão principal. */
export const BIG_CORNER = 40;
/** Alvo mínimo de toque. */
export const HIT = 44;
/** Altura do menu de baixo, no celular, sem a margem do aparelho. */
export const BOTTOM_BAR = 54;
/** O azul da barra do computador e do menu de baixo. */
export const barFill = { backgroundColor: colors.barDeep, experimental_backgroundImage: `linear-gradient(${colors.barTop}, ${colors.barDeep})` } as ViewStyle;

/** A sombra de 1 px dos cartões. */
export const cardShadow: ViewStyle = { boxShadow: "0 1px 2px rgba(50,90,140,0.28)" };
