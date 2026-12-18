import { readFileSync } from "node:fs";
import { join } from "node:path";

import { BADGES, badgeHint, badgesOf, canClaim, type MyBadge, nextGoal, parseMyBadges, parseShownBadge } from "../badges";

const sql = readFileSync(join(__dirname, "../../../supabase/selos.sql"), "utf8");

describe("selos", () => {
  it("as metas são as mesmas do servidor", () => {
    for (const key of ["convites", "amigos", "scraps", "depoimentos", "fas", "comunidades", "fotos", "forum", "visitas", "tempo"] as const) {
      const goals = new RegExp(`when '${key}' then array\\[([^\\]]+)\\]`).exec(sql)?.[1];
      expect(goals?.split(",").map(Number)).toEqual(BADGES[key].goals);
    }
  });

  it("diz o que cada selo quer dizer", () => {
    expect(badgeHint({ badge: "staff", level: 1 })).toBe("Faz parte da staff do Kutuko");
    expect(badgeHint({ badge: "convites", level: 1 })).toBe("Convidou 3 amigos para o Kutuko");
    expect(badgeHint({ badge: "scraps", level: 2 })).toBe("Recebeu 1.000 scraps (prata)");
  });

  it("põe a staff primeiro e ignora selos que não conhece", () => {
    const badges = [parseShownBadge({ badge: "scraps", level: 3 }), parseShownBadge({ badge: "nada", level: 1 }), parseShownBadge({ badge: "staff", level: 1 })];
    expect(badges).toEqual([{ badge: "scraps", level: 3 }, null, null]);
    expect(badgesOf({ isAdmin: true, badges: [{ badge: "scraps", level: 3 }] }).map((b) => b.badge)).toEqual(["staff", "scraps"]);
    expect(badgesOf({ isAdmin: false, badges: [] })).toEqual([]);
  });

  it("sabe quando dá para resgatar e qual a próxima meta", () => {
    const scraps: MyBadge = { badge: "scraps", goals: [100, 1000, 10000], progress: 1500, level: 1, shown: true };
    expect(canClaim(scraps)).toBe(true);
    expect(nextGoal(scraps)).toBe(1000);
    expect(canClaim({ ...scraps, level: 2 })).toBe(false);
    expect(nextGoal({ ...scraps, level: 3 })).toBeNull();
    const data = parseMyBadges({ staff: true, items: [{ badge: "convites", goals: [3], progress: 1, level: 0, shown: false }, { badge: "x" }] });
    expect(data).toEqual({ staff: true, items: [{ badge: "convites", goals: [3], progress: 1, level: 0, shown: false }] });
  });
});
