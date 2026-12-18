import { canManage, displayName, firstName, matchesSearch, parseBrDate, parseCachedProfile, parseProfile, type Profile, roleLabel, whatsAppAppUrl } from "../access";

const now = new Date("2026-10-25T12:00:00Z");

function profile(patch: Partial<Profile>): Profile {
  return { id: "u1", name: "João Silva", email: "joao.silva@email.com", role: "user", owner: false, createdAt: now.toISOString(), username: null, searchable: true, avatarUrl: null, chatStatus: "online", birthDate: null, suspended: false, ...patch };
}

describe("parseBrDate", () => {
  it("turns a Brazilian date into an ISO day", () => {
    expect(parseBrDate(" 31/12/2026 ")).toBe("2026-12-31");
  });
  it("rejects days that do not exist and other formats", () => {
    expect(parseBrDate("31/02/2026")).toBeNull();
    expect(parseBrDate("2026-12-31")).toBeNull();
    expect(parseBrDate("1/2/2026")).toBeNull();
  });
});

describe("names and search", () => {
  it("falls back to the e-mail before @", () => {
    expect(displayName({ name: "", email: "maria123@x.com" })).toBe("maria123");
    expect(displayName({ name: "  Ana Paula ", email: "a@x.com" })).toBe("Ana Paula");
    expect(firstName({ name: "Ana Paula", email: "a@x.com" })).toBe("Ana");
  });

  it("finds names without accents or case and parts of the e-mail", () => {
    expect(matchesSearch(profile({}), "joao")).toBe(true);
    expect(matchesSearch(profile({}), "SILVA@")).toBe(true);
    expect(matchesSearch(profile({}), "maria")).toBe(false);
    expect(matchesSearch(profile({}), "  ")).toBe(true);
  });
});

describe("whatsAppAppUrl", () => {
  it("turns wa.me links into whatsapp://send, with or without a phone", () => {
    expect(whatsAppAppUrl("https://wa.me/5537999216351?text=Ol%C3%A1")).toBe("whatsapp://send?phone=5537999216351&text=Ol%C3%A1");
    expect(whatsAppAppUrl("https://wa.me/?text=oi")).toBe("whatsapp://send?text=oi");
  });
});

describe("parsing rows", () => {
  it("reads a profile row and rejects bad roles", () => {
    const row = { id: "u1", name: "A", email: "a@x.com", role: "admin", plan: "paid", access_until: null, unlimited: true, created_at: "2026-10-25T00:00:00Z" };
    expect(parseProfile(row)).toEqual({ id: "u1", name: "A", email: "a@x.com", role: "admin", owner: false, createdAt: "2026-10-25T00:00:00Z", username: undefined, searchable: true, avatarUrl: null, chatStatus: "online", birthDate: null, suspended: false });
    expect(parseProfile({ ...row, username: null })?.username).toBeNull();
    expect(parseProfile({ ...row, username: "ana", searchable: false })).toMatchObject({ username: "ana", searchable: false });
    expect(parseProfile({ ...row, chat_status: "away" })?.chatStatus).toBe("away");
    expect(parseProfile({ ...row, chat_status: "ocupado" })?.chatStatus).toBe("online");
    expect(parseProfile({ ...row, owner: true })?.owner).toBe(true);
    expect(parseProfile({ ...row, role: "root" })).toBeNull();
    expect(parseProfile(null)).toBeNull();
  });
});

describe("parseCachedProfile", () => {
  it("reads back a saved profile and rejects junk", () => {
    const p = profile({ role: "admin", owner: true, birthDate: "1990-03-21" });
    expect(parseCachedProfile(JSON.parse(JSON.stringify(p)))).toEqual(p);
    const social = profile({ username: "ana", searchable: false });
    expect(parseCachedProfile(JSON.parse(JSON.stringify(social)))).toEqual(social);
    const absent = parseCachedProfile(JSON.parse(JSON.stringify(profile({ username: undefined }))));
    expect(absent?.username).toBeUndefined();
    expect(parseCachedProfile(JSON.parse(JSON.stringify(profile({ username: null }))))?.username).toBeNull();
    expect(parseCachedProfile({ ...p, role: "gold" })).toBeNull();
  });
});


describe("dono e administradores", () => {
  const owner = profile({ id: "dono", role: "admin", owner: true });
  const admin = profile({ id: "chefe", role: "admin" });
  const user = profile({ id: "bia" });

  it("só o dono mexe na conta de um administrador", () => {
    expect(canManage(owner, admin)).toBe(true);
    expect(canManage(admin, owner)).toBe(false);
    expect(canManage(admin, profile({ id: "outro", role: "admin" }))).toBe(false);
  });
  it("administrador mexe em usuário e na própria conta; usuário, em ninguém", () => {
    expect(canManage(admin, user)).toBe(true);
    expect(canManage(admin, admin)).toBe(true);
    expect(canManage(user, user)).toBe(false);
  });
  it("dá nome ao cargo", () => {
    expect([owner, admin, user].map(roleLabel)).toEqual(["Dono", "Administrador", "Usuário"]);
  });
});
