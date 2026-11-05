import { type Message, nudgeToShake } from "../chat";

const ME = "me";
const FRIEND = "ot";
const SEEN = "2026-11-05T12:00:00.000Z";
const msg = (id: string, kind: Message["kind"], sender: string, createdAt: string) =>
  ({ id, sender, recipient: sender === ME ? FRIEND : ME, kind, body: "", createdAt, replyTo: null }) as Message;

describe("nudgeToShake", () => {
  it("treme com a chamada do amigo que chegou depois da última que tremeu", () => {
    const old = msg("1", "nudge", FRIEND, "2026-11-05T11:00:00.000Z");
    const fresh = msg("2", "nudge", FRIEND, "2026-11-05T13:00:00.000Z");
    expect(nudgeToShake([old, fresh], FRIEND, SEEN)?.id).toBe("2");
  });
  it("várias chamadas esperando tremem uma vez só, pela mais nova", () => {
    const a = msg("a", "nudge", FRIEND, "2026-11-05T13:00:00.000Z");
    const b = msg("b", "nudge", FRIEND, "2026-11-05T14:00:00.000Z");
    expect(nudgeToShake([b, a], FRIEND, SEEN)?.id).toBe("b");
  });
  it("ignora a minha chamada, outras mensagens e o que já tremeu", () => {
    const mine = msg("m", "nudge", ME, "2026-11-05T13:00:00.000Z");
    const text = msg("t", "text", FRIEND, "2026-11-05T13:00:00.000Z");
    const shaken = msg("s", "nudge", FRIEND, SEEN);
    expect(nudgeToShake([mine, text, shaken], FRIEND, SEEN)).toBeNull();
    expect(nudgeToShake([], FRIEND, SEEN)).toBeNull();
  });
});
