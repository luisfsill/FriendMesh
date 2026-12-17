import { codeFromPaste, inviteLine, inviteLink, inviteMessage, type MyInvite, normalizeInviteCode, openInvites, parseMyInvites } from "../invites";

const open: MyInvite = { code: "AB2CD3EF4G", createdAt: "2026-12-17T12:00:00Z", expiresAt: "2026-12-24T12:00:00Z", status: "open", usedAt: null, person: null };

describe("convites", () => {
  it("lê o código digitado ou de um link colado", () => {
    expect(normalizeInviteCode(" ab2c-d3ef 4g ")).toBe("AB2CD3EF4G");
    expect(codeFromPaste("https://habitushub.vercel.app/auth/criar?convite=ab2cd3ef4g")).toBe("AB2CD3EF4G");
    expect(codeFromPaste("olha: https://x.app/auth/criar?foo=1&convite=AB2CD3EF4G&y=2")).toBe("AB2CD3EF4G");
    expect(codeFromPaste("AB2CD3EF4G")).toBe("AB2CD3EF4G");
  });

  it("monta o link e a mensagem do WhatsApp", () => {
    const link = inviteLink("AB2CD3EF4G", "http://localhost:8081/");
    expect(link).toBe("http://localhost:8081/auth/criar?convite=AB2CD3EF4G");
    expect(inviteLink("AB2CD3EF4G")).toBe("https://habitushub.vercel.app/auth/criar?convite=AB2CD3EF4G");
    const text = inviteMessage(link, open.expiresAt);
    expect(text).toContain(link);
    expect(text).toContain("vale até 24/12, para uma pessoa");
    expect(text).not.toMatch(/habitus|hábito/i);
  });

  it("descreve cada situação", () => {
    expect(inviteLine(open)).toBe("aberto · vale até 24/12");
    expect(inviteLine({ ...open, status: "used", usedAt: "2026-12-18T15:00:00Z" })).toBe("usado em 18/12");
    expect(inviteLine({ ...open, status: "expired" })).toBe("venceu em 24/12");
  });

  it("lê a resposta do servidor e conta os abertos", () => {
    const data = parseMyInvites({
      limit: 5,
      items: [
        { code: "AB2CD3EF4G", created_at: "2026-12-17T12:00:00Z", expires_at: "2026-12-24T12:00:00Z", status: "open", used_at: null, person: null },
        { code: "ZZ2CD3EF4G", created_at: "2026-12-16T12:00:00Z", expires_at: "2026-12-23T12:00:00Z", status: "used", used_at: "2026-12-17T10:00:00Z", person: { id: "u2", name: "Nova", username: null } },
        { code: "", status: "open" },
      ],
    });
    expect(data?.items).toHaveLength(2);
    expect(data?.items[1].person).toEqual({ id: "u2", name: "Nova", username: null });
    expect(openInvites(data?.items ?? [])).toBe(1);
    expect(parseMyInvites({ limit: null, items: [] })?.limit).toBeNull();
    expect(parseMyInvites(null)).toBeNull();
  });
});
