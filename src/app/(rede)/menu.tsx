import { Redirect } from "expo-router";
import { StyleSheet, View } from "react-native";

import { Card } from "@/components/card";
import { ErrorLine, Loading } from "@/components/load";
import { Page } from "@/components/page";
import { PersonName } from "@/components/person-side";
import { Avatar } from "@/components/avatar";
import { SideMenu } from "@/components/side-menu";
import { useMyHead } from "@/state/use-my-head";
import { usePersonMenu } from "@/state/use-person";
import { useSignOut } from "@/state/use-sign-out";
import { space, useTheme, useWide } from "@/theme";

/** Só no celular: o menu da minha conta, que abre ao tocar na minha foto. Na tela larga ele é a coluna da esquerda. */
export default function MenuScreen() {
  const { head, error, reload } = useMyHead();
  const { actions, menu, error: failed } = usePersonMenu(head, null, reload);
  const signOut = useSignOut();
  const { colors } = useTheme();
  const wide = useWide();
  if (wide) return <Redirect href="/" />;
  if (!head) return <Loading error={error} onRetry={() => void reload()} />;
  return (
    <Page title="Meu menu">
      <Card style={styles.card}>
        <View style={styles.row}>
          <Avatar url={head.avatarUrl} size={56} />
          <PersonName head={head} />
        </View>
        <ErrorLine text={failed} />
        <SideMenu items={[...menu.slice(0, 1), ...actions, ...menu.slice(1)]} />
        <View style={[styles.out, { borderColor: colors.separator }]}>
          <SideMenu label="Conta" items={[{ label: "sair da conta", icon: "sair", onPress: () => void signOut() }]} />
        </View>
      </Card>
    </Page>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.lg },
  row: { flexDirection: "row", gap: space.md, alignItems: "center" },
  // Separado do resto, para ninguém sair sem querer.
  out: { borderTopWidth: 1, paddingTop: space.lg },
});
