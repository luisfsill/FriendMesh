import { Platform, StyleSheet, View } from "react-native";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";

import { BADGES, type BadgeKey, badgeHint, type ShownBadge } from "@/domain/badges";

// Desenhos próprios dos selos, em 18 x 18, no mesmo traço dos ícones do menu. Os que evoluem mudam de cor a cada nível.
const TIER_COLORS = ["#C47A3A", "#B8C2CE", "#F2B81C"] as const;

/** Um bonequinho: cabeça e corpo, com o centro em x e a cabeça em y. */
function Person({ x, y, scale, body }: { x: number; y: number; scale: number; body: string }) {
  const r = 2.6 * scale;
  const w = 4 * scale;
  const top = y + r + 0.8 * scale;
  return (
    <>
      <Circle cx={x} cy={y} r={r} fill="#F5C08A" stroke="#A86F35" strokeWidth={0.6} />
      <Path d={`M${x - w} ${top + 4.6 * scale}c.3-3.2 2-4.6 ${w}-4.6s3.7 1.4 ${w} 4.6Z`} fill={body} stroke="#2B4A7A" strokeWidth={0.6} />
    </>
  );
}

function Drawing({ badge }: { badge: BadgeKey }) {
  switch (badge) {
    case "staff":
      // Fundador: escudo de borda dourada, campo azul em dois tons e estrela branca.
      return (
        <>
          <Path d="M9 .5 16.6 3.2v5.7c0 4.4-3.2 7.6-7.6 8.8C4.6 16.5 1.4 13.3 1.4 8.9V3.2Z" fill="#F2B81C" stroke="#8A5E08" strokeWidth={0.6} strokeLinejoin="round" />
          <Path d="M9 2.3 14.8 4.4v4.5c0 3.4-2.4 6-5.8 7C5.6 14.9 3.2 12.3 3.2 8.9V4.4Z" fill="#2F62A0" />
          <Path d="M9 2.3 14.8 4.4v4.5c0 3.4-2.4 6-5.8 7Z" fill="#4479C0" />
          <Path d="M9 5.4 9.82 7.57 12.14 7.68 10.33 9.13 10.94 11.37 9 10.1 7.06 11.37 7.67 9.13 5.86 7.68 8.18 7.57Z" fill="#FFFFFF" />
          <Path d="M4.4 5.2c1.4-.6 2.9-1.1 4.6-1.6" fill="none" stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={0.7} strokeLinecap="round" />
        </>
      );
    case "convites":
      // O anel da logo (assets/images/icon.svg), sem o fundo branco.
      return (
        <>
          <Circle cx={9} cy={9} r={6.6} fill="none" stroke="#E6258C" strokeOpacity={0.3} strokeWidth={3.25} />
          <Circle cx={9} cy={9} r={6.6} fill="none" stroke="#E6258C" strokeWidth={3.25} strokeLinecap="round" strokeDasharray="33.83 41.47" transform="rotate(-90 9 9)" />
        </>
      );
    case "amigos":
      // Vários bonequinhos lado a lado.
      return (
        <>
          <Person x={3} y={4} scale={0.7} body="#5AA86A" />
          <Person x={9} y={4} scale={0.7} body="#F29B30" />
          <Person x={15} y={4} scale={0.7} body="#E6258C" />
          <Person x={6} y={7.6} scale={0.75} body="#4F86CF" />
          <Person x={12} y={7.6} scale={0.75} body="#8B5CC4" />
        </>
      );
    case "scraps":
      // Um papel de scrap.
      return (
        <>
          <Rect x={1.5} y={1.2} width={11} height={14} rx={1} fill="#FFFFFF" stroke="#7A8798" strokeWidth={0.8} />
          <Path d="M3.8 5h6.4M3.8 7.8h6.4M3.8 10.6h4" stroke="#7A8798" strokeWidth={0.9} strokeLinecap="round" />
        </>
      );
    case "depoimentos":
      // A flor dos depoimentos.
      return (
        <>
          <Circle cx={7.5} cy={3.6} r={2.7} fill="#F0A91F" stroke="#B5780A" strokeWidth={0.5} />
          <Circle cx={7.5} cy={11.4} r={2.7} fill="#F0A91F" stroke="#B5780A" strokeWidth={0.5} />
          <Circle cx={3.6} cy={7.5} r={2.7} fill="#F0A91F" stroke="#B5780A" strokeWidth={0.5} />
          <Circle cx={11.4} cy={7.5} r={2.7} fill="#F0A91F" stroke="#B5780A" strokeWidth={0.5} />
          <Circle cx={7.5} cy={7.5} r={2.5} fill="#8A5A12" />
        </>
      );
    case "fas":
      // Um coração de fã.
      return <Path d="M7.5 15S1 10.8 1 6.3A3.6 3.6 0 0 1 7.5 4.6 3.6 3.6 0 0 1 14 6.3c0 4.5-6.5 8.7-6.5 8.7Z" fill="#E6258C" stroke="#9E1660" strokeWidth={0.6} />;
    case "comunidades":
      // Uma casinha.
      return (
        <>
          <Path d="M2 8.2 8 2.5l6 5.7v7H2Z" fill="#F3D9A4" stroke="#A8782A" strokeWidth={0.7} strokeLinejoin="round" />
          <Path d="M.9 8.6 8 1.8l7.1 6.8" fill="none" stroke="#C65B4B" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
          <Rect x={6.3} y={10.5} width={3.4} height={4.7} fill="#7A5530" />
        </>
      );
    case "fotos":
      // Uma câmera.
      return (
        <>
          <Rect x={4.5} y={2.8} width={5} height={2} fill="#5E6F86" />
          <Rect x={0.8} y={4.4} width={14} height={9.6} rx={1.5} fill="#A9B8CC" stroke="#5E6F86" strokeWidth={0.8} />
          <Circle cx={7.8} cy={9.2} r={3} fill="#FFFFFF" stroke="#5E6F86" strokeWidth={0.8} />
          <Circle cx={7.8} cy={9.2} r={1.2} fill="#5E6F86" />
        </>
      );
    case "forum":
      // Dois balões de conversa.
      return (
        <>
          <Path d="M1.5 1.8h9a1.4 1.4 0 0 1 1.4 1.4v4.6a1.4 1.4 0 0 1-1.4 1.4H5L2.6 11V9.2H1.5A1.4 1.4 0 0 1 .1 7.8V3.2a1.4 1.4 0 0 1 1.4-1.4Z" fill="#4F86CF" stroke="#2B4A7A" strokeWidth={0.6} />
          <Path d="M7.5 7.2h6.6a1.4 1.4 0 0 1 1.4 1.4v3.6a1.4 1.4 0 0 1-1.4 1.4h-.7v1.8l-2.4-1.8H7.5a1.4 1.4 0 0 1-1.4-1.4V8.6a1.4 1.4 0 0 1 1.4-1.4Z" fill="#FFFFFF" stroke="#7A8798" strokeWidth={0.7} />
        </>
      );
    case "visitas":
      // Um olho.
      return (
        <>
          <Path d="M.8 8.2C3 4.6 5.4 3 8 3s5 1.6 7.2 5.2C13 11.8 10.6 13.4 8 13.4S3 11.8.8 8.2Z" fill="#FFFFFF" stroke="#5E6F86" strokeWidth={0.8} />
          <Circle cx={8} cy={8.2} r={3} fill="#4F86CF" />
          <Circle cx={8} cy={8.2} r={1.3} fill="#1F2D44" />
        </>
      );
    case "tempo":
      // Um calendário.
      return (
        <>
          <Rect x={1} y={2.4} width={13.4} height={12.6} rx={1.2} fill="#FFFFFF" stroke="#7A8798" strokeWidth={0.8} />
          <Path d="M1.4 3.6a1 1 0 0 1 1-1h10.6a1 1 0 0 1 1 1V6H1.4Z" fill="#C6453D" />
          <Path d="M4.2 1.2v2.6M11.2 1.2v2.6" stroke="#5E6F86" strokeWidth={1.2} strokeLinecap="round" />
          <Path d="M3.6 8.6h1.6M6.9 8.6h1.6M10.2 8.6h1.6M3.6 11.6h1.6M6.9 11.6h1.6" stroke="#9AA6B6" strokeWidth={1.4} />
        </>
      );
  }
}

/** Um selo. Com o mouse em cima, o navegador mostra o que ele quer dizer. */
export function Badge({ badge, level, size = 16 }: ShownBadge & { size?: number }) {
  const label = badgeHint({ badge, level });
  const tiered = BADGES[badge].goals.length > 1;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      // O react-native-web não repassa "title": o balão do navegador entra direto no elemento.
      ref={(el) => {
        if (Platform.OS === "web" && el) (el as unknown as HTMLElement).setAttribute("title", label);
      }}
      style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 18 18">
        {/* Os desenhos com estrela são menores que o escudo e o anel: crescem para ficar do mesmo tamanho. A turma já ocupa a largura toda. */}
        <G transform={tiered && badge !== "amigos" ? "scale(1.12)" : undefined}>
          <Drawing badge={badge} />
        </G>
        {tiered && (
          <Path
            d="M14.2 9.6 15.32 12.36 18.29 12.57 16.01 14.49 16.73 17.38 14.2 15.8 11.67 17.38 12.39 14.49 10.11 12.57 13.08 12.36Z"
            fill={TIER_COLORS[Math.min(level, 3) - 1]}
            stroke="#5C4210"
            strokeWidth={0.6}
            strokeLinejoin="round"
          />
        )}
      </Svg>
    </View>
  );
}

/** Os selos ao lado do nome. */
export function Badges({ badges, size }: { badges: readonly ShownBadge[]; size?: number }) {
  if (badges.length === 0) return null;
  return (
    <View style={styles.row}>
      {badges.map((b) => (
        <Badge key={b.badge} {...b} size={size} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: "row", alignItems: "center", gap: 3 } });
