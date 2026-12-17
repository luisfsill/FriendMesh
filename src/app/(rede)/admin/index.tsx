import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import { AdminSide } from "@/components/admin-side";
import { AdminUserRow } from "@/components/admin-user-row";
import { AppText } from "@/components/app-text";
import { CreateUserCard } from "@/components/create-user-card";
import { PrimaryButton } from "@/components/primary-button";
import { Screen } from "@/components/screen";
import { Section } from "@/components/section";
import { StatColumns } from "@/components/stat-columns";
import { matchesSearch, type Profile } from "@/domain/access";
import { createUser, listProfiles } from "@/services/admin";
import { HIT, radius, space, useInputType, useTheme } from "@/theme";

type Filter = "all" | "admin" | "suspended";
const FILTERS: readonly { value: Filter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "admin", label: "Equipe" },
  { value: "suspended", label: "Suspensas" },
];

const inFilter = (p: Profile, filter: Filter): boolean => filter === "all" || (filter === "admin" ? p.role === "admin" : p.suspended);

export default function AdminUsersScreen() {
  const { colors } = useTheme();
  const inputType = useInputType();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(() => {
    listProfiles()
      .then((list) => {
        setProfiles(list);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, []);
  useFocusEffect(load);

  const shown = profiles.filter((p) => matchesSearch(p, query) && inFilter(p, filter));

  return (
    <View style={styles.root}>
      <Screen title="Pessoas" left={<AdminSide current="users" />}>
        <StatColumns
          stats={[
            { value: String(profiles.length), label: "Contas" },
            { value: String(profiles.filter((p) => p.role === "admin").length), label: "Equipe" },
            { value: String(profiles.filter((p) => p.suspended).length), label: "Suspensas", color: "danger" },
          ]}
        />

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar por nome ou e-mail"
          placeholderTextColor={colors.secondaryLabel}
          accessibilityLabel="Buscar usuário"
          autoCapitalize="none"
          autoCorrect={false}
          style={[inputType, styles.search, { color: colors.label, backgroundColor: colors.surface, borderColor: colors.edge }]}
        />
        <View style={styles.filters}>
          {FILTERS.map((f) => (
            <Pressable
              key={f.value}
              onPress={() => setFilter(f.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === f.value }}
              style={[styles.chip, { backgroundColor: filter === f.value ? colors.accent : colors.zebra }]}>
              <AppText variant="footnote" style={{ color: filter === f.value ? colors.onAccent : colors.accentText, fontWeight: "600" }}>
                {f.label}
              </AppText>
            </Pressable>
          ))}
        </View>

        {creating ? (
          <CreateUserCard
            onCreate={async (name, email) => {
              const { password } = await createUser(name, email);
              load();
              return password;
            }}
            onClose={() => setCreating(false)}
          />
        ) : (
          <View style={styles.actions}>
            <PrimaryButton label="Criar usuário" icon={{ ios: "person.badge.plus", android: "person_add" }} variant="tinted" onPress={() => setCreating(true)} />
            <PrimaryButton label="Criar convite" icon={{ ios: "envelope", android: "mail" }} variant="tinted" onPress={() => router.push("/convidar")} />
          </View>
        )}

        {error && <AppText variant="footnote" color="danger">{error}</AppText>}
        {shown.length > 0 && (
          <Section title={`Usuários · ${shown.length}`}>
            {shown.map((p) => (
              <AdminUserRow
                key={p.id}
                profile={p}
                onOpen={() => router.push({ pathname: "/admin/user/[id]", params: { id: p.id } })}
              />
            ))}
          </Section>
        )}
        {shown.length === 0 && !error && (
          <AppText variant="subheadline" color="secondaryLabel" align="center">
            Nenhum usuário encontrado.
          </AppText>
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  search: { minHeight: HIT - 8, borderRadius: radius.sm, borderWidth: 1, paddingHorizontal: space.sm },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: space.xs },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  chip: { paddingHorizontal: space.md, minHeight: 32, justifyContent: "center", borderRadius: radius.md },
});
