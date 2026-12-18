import { useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";

import { REPORT_REASONS } from "@/domain/pages";
import { space } from "@/theme";

import { AppText } from "./app-text";
import { Checkbox } from "./checkbox";
import { Glass } from "./glass";
import { ErrorLine } from "./load";
import { SmallButton } from "./small-button";

interface Props {
  /** "este recado", "esta comunidade". */
  what: string;
  onSend: (reason: string) => Promise<void>;
  onClose: () => void;
}

/** Denunciar abuso: escolher o motivo e enviar. Quem foi denunciado não fica sabendo. */
export function ReportDialog({ what, onSend, onClose }: Props) {
  const [reason, setReason] = useState<string | null>(null);
  const [state, setState] = useState<"open" | "busy" | "sent">("open");
  const [error, setError] = useState<string | null>(null);
  const send = async () => {
    if (!reason) return setError("Escolha o motivo.");
    setState("busy");
    setError(null);
    try {
      await onSend(reason);
      setState("sent");
    } catch (e) {
      setError((e as Error).message);
      setState("open");
    }
  };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.back}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fechar" />
        <Glass style={styles.card}>
          <AppText variant="title3" accessibilityRole="header">
            Denunciar abuso
          </AppText>
          {state === "sent" ? (
            <>
              <AppText variant="body">Denúncia enviada. A equipe do Friend Mesh vai olhar.</AppText>
              <SmallButton label="fechar" strong onPress={onClose} />
            </>
          ) : (
            <>
              <AppText variant="body">{`Por que você quer denunciar ${what}? A pessoa não fica sabendo.`}</AppText>
              <View accessibilityRole="radiogroup">
                {REPORT_REASONS.map((r) => (
                  <Checkbox key={r} round label={r} checked={reason === r} onToggle={() => setReason(r)} />
                ))}
              </View>
              <ErrorLine text={error} />
              <View style={styles.buttons}>
                <SmallButton label="enviar denúncia" strong onPress={() => void send()} loading={state === "busy"} />
                <SmallButton label="cancelar" onPress={onClose} />
              </View>
            </>
          )}
        </Glass>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  back: { flex: 1, alignItems: "center", justifyContent: "center", padding: space.lg, backgroundColor: "rgba(20,45,85,0.45)" },
  card: { width: "100%", maxWidth: 400, padding: space.lg, gap: space.md },
  buttons: { flexDirection: "row", gap: space.sm },
});
