import type { CombatReport } from "./schema";

/** Made-up recon for the "Try with an example" button. No real target, server or coordinates. */
export const EXAMPLE_RECON: CombatReport = {
  reportType: "recon",
  timestamp: null,
  location: null,
  building: { name: "Example Station", level: 8 },
  enforcers: { count: 3, names: [] },
  wallDurability: { current: 400_000, max: 400_000 },
  traps: { lacerator: 2_000, pineappleGrenade: 14_000, napalmBomb: 4_000, total: 25_000 },
  associates: { bruisers: 60_000, hitmen: 320_000, bikers: 70_000, mortars: 0, total: 450_000 },
  confidence: "high",
  notes: null,
};
