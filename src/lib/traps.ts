import type { TroopType } from "./strategy";

/**
 * Wall traps, read from the in-game trap Details screens.
 * There are three trap lines of four tiers each (grey, green, blue, purple). Every trap is strong
 * against one troop type and weak against Bikers (the car icon on all twelve screens).
 *   Spike line   -> strong against Mortars (mortar-car icon)
 *   Bomb line    -> strong against Hitmen (submachine-gun icon)
 *   Grenade line -> strong against Bruisers (blade icon)
 */
export type TrapLine = "spike" | "bomb" | "grenade";

export interface TrapInfo {
  name: string;
  line: TrapLine;
  /** 1 (grey) to 4 (purple, needs the Investment Center). */
  tier: 1 | 2 | 3 | 4;
  strongAgainst: TroopType;
  weakAgainst: TroopType;
}

const LINE_STRONG: Record<TrapLine, TroopType> = {
  spike: "mortars",
  bomb: "hitmen",
  grenade: "bruisers",
};

const LINE_LABEL: Record<TrapLine, string> = { spike: "Spike", bomb: "Bomb", grenade: "Grenade" };

const NAMES: Record<TrapLine, [string, string, string, string]> = {
  spike: ["Spike", "Talon Spike", "Tetraspike", "Lacerator"],
  bomb: ["Fire Bomb", "Phospho Bomb", "Thermite Bomb", "Napalm Bomb"],
  grenade: ["Frag Grenade", "Rex-55 Grenade", "Avocado Grenade", "Pineapple Grenade"],
};

export const TRAPS: TrapInfo[] = (Object.keys(NAMES) as TrapLine[]).flatMap((line) =>
  NAMES[line].map((name, i) => ({
    name,
    line,
    tier: (i + 1) as TrapInfo["tier"],
    strongAgainst: LINE_STRONG[line],
    weakAgainst: "bikers" as TroopType,
  })),
);

export function trapInfo(name: string): TrapInfo | undefined {
  const k = name.trim().toLowerCase();
  return TRAPS.find((t) => t.name.toLowerCase() === k);
}

export function trapLineLabel(line: TrapLine): string {
  return LINE_LABEL[line];
}
