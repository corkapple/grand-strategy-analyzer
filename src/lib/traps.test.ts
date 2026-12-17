import { describe, expect, it } from "vitest";
import { parseCombatReport } from "./schema";
import { computeStrategy } from "./strategy";
import { TRAPS, trapInfo } from "./traps";

describe("trap table", () => {
  it("has three lines of four tiers, all weak against Bikers", () => {
    expect(TRAPS).toHaveLength(12);
    expect(TRAPS.every((t) => t.weakAgainst === "bikers")).toBe(true);
  });
  it("maps each line to the troop type it is strong against", () => {
    expect(trapInfo("Lacerator")?.strongAgainst).toBe("mortars");
    expect(trapInfo("napalm bomb")?.strongAgainst).toBe("hitmen");
    expect(trapInfo("Pineapple Grenade")?.strongAgainst).toBe("bruisers");
    expect(trapInfo("Rex-55 Grenade")?.tier).toBe(2);
    expect(trapInfo("nope")).toBeUndefined();
  });
});

const report = (traps: { lacerator: number; pineappleGrenade: number; napalmBomb: number }, assoc: object) =>
  parseCombatReport(
    JSON.stringify({
      wallDurability: { current: 1, max: 1 },
      traps: { ...traps, total: 100 },
      associates: { bruisers: 0, hitmen: 0, bikers: 0, mortars: 0, ...assoc, total: 0 },
    }),
  );

describe("trap heads-up in strategy notes", () => {
  it("warns when we lead with the troop type the main trap is strong against", () => {
    // Hitmen majority -> we send Bruisers; Grenades are strong against Bruisers.
    const s = computeStrategy(report({ lacerator: 0, pineappleGrenade: 90, napalmBomb: 10 }, { hitmen: 1000 }));
    expect(s.composition).toEqual({ bruisers: 100 });
    expect(s.notes.join(" ")).toMatch(/Pineapple Grenade traps.*strong against Bruisers.*extra trap losses/);
  });
  it("only states the matchup when it does not hit our lead type", () => {
    const s = computeStrategy(report({ lacerator: 0, pineappleGrenade: 0, napalmBomb: 90 }, { hitmen: 1000 }));
    const note = s.notes.find((n) => n.includes("Napalm Bomb")) ?? "";
    expect(note).toMatch(/strong against Hitmen and weak against Bikers/);
    expect(note).not.toMatch(/extra trap losses/);
  });
  it("stays quiet when no trap line dominates", () => {
    const s = computeStrategy(report({ lacerator: 34, pineappleGrenade: 33, napalmBomb: 33 }, { hitmen: 1000 }));
    expect(s.notes.join(" ")).not.toMatch(/traps \(/);
  });
});
