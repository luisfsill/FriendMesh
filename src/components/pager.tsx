import { StyleSheet, View } from "react-native";

import { space } from "@/theme";

import { AppText } from "./app-text";
import { TextAction } from "./text-link";

interface Props {
  page: number;
  pages: number;
  onPage: (page: number) => void;
}

/** "primeira | < anterior | próxima > | última". Some quando há uma página só. */
export function Pager({ page, pages, onPage }: Props) {
  if (pages <= 1) return null;
  const steps = [
    { label: "primeira", to: 1 },
    { label: "< anterior", to: page - 1 },
    { label: "próxima >", to: page + 1 },
    { label: "última", to: pages },
  ];
  return (
    <View style={styles.row} accessibilityLabel={`Página ${page} de ${pages}`}>
      <AppText variant="footnote" color="secondaryLabel">{`${page} de ${pages}`}</AppText>
      {steps.map((step) => {
        const off = step.to < 1 || step.to > pages || step.to === page;
        return off ? (
          <AppText key={step.label} variant="footnote" color="secondaryLabel">
            {step.label}
          </AppText>
        ) : (
          <TextAction key={step.label} inline label={step.label} variant="footnote" onPress={() => onPage(step.to)} />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: "row", flexWrap: "wrap", gap: space.md, rowGap: space.sm, justifyContent: "flex-end", paddingVertical: space.xs } });
