import { codeFromPaste, inviteLink, inviteMessage, inviteStatus, type MyInvite, normalizeInviteCode, parseMyInvite } from "../invites";

const mine: MyInvite = { code: "AB2CD3EF4G", used: 1, limit: 3, people: [] };

describe("convites", () => {
  it("lê o código digitado ou de um link colado", () => {
    expect(normalizeInviteCode(" ab2c-d3ef 4g ")).toBe("AB2CD3EF4G");
    expect(codeFromPaste("https://friendmeshhub.vercel.app/auth/criar?convite=ab2cd3ef4g")).toBe("AB2CD3EF4G");
    expect(codeFromPaste("olha: https://x.app/auth/criar?foo=1&convite=AB2CD3EF4G&y=2")).toBe("AB2CD3EF4G");
    expect(codeFromPaste("AB2CD3EF4G")).toBe("AB2CD3EF4G");
  });

  it("monta o link e a mensagem do WhatsApp", () => {
    const link = inviteLink("AB2CD3EF4G", "http://localhost:8081/");
    expect(link).toBe("http://localhost:8081/auth/criar?convite=AB2CD3EF4G");
    expect(inviteLink("AB2CD3EF4G")).toBe("https://friendmeshhub.vercel.app/auth/criar?convite=AB2CD3EF4G");
    const text = inviteMessage(link);
    expect(text).toContain(link);
    expect(text).toContain("cada pessoa só convida 3");
    expect(text).not.toMatch(/habitus|hábito/i);
    // O WhatsApp no computador troca por "?" os emojis de 4 bytes (como 🙂) que chegam pelo link.
    expect([...text].every((c) => (c.codePointAt(0) ?? 0) <= 0xffff)).toBe(true);
  });

  it("diz quantas pessoas ainda dá para convidar", () => {
    expect(inviteStatus(mine)).toBe("Você ainda pode convidar 2 de 3 pessoas.");
    expect(inviteStatus({ ...mine, used: 2 })).toBe("Você ainda pode convidar 1 de 3 pessoas.");
    expect(inviteStatus({ ...mine, code: null, used: 3 })).toBe("Você já convidou 3 pessoas. Seus convites acabaram.");
    expect(inviteStatus({ ...mine, used: 40, limit: null })).toBe("Você é da equipe: pode convidar quantas pessoas quiser.");
  });

  it("lê a resposta do servidor", () => {
    const data = parseMyInvite({ code: null, used: 3, limit: 3, people: [{ id: "u2", name: "Nova", username: null }, { name: "sem id" }] });
    expect(data).toEqual({ code: null, used: 3, limit: 3, people: [{ id: "u2", name: "Nova", username: null }] });
    expect(parseMyInvite({ code: "AB2CD3EF4G", used: 0, limit: 0 })).toBeNull();
    expect(parseMyInvite({ code: "AB2CD3EF4G", used: 9, limit: null })?.limit).toBeNull();
    expect(parseMyInvite(null)).toBeNull();
  });
});
