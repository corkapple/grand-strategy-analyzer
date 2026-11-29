import { describe, expect, it } from "vitest";
import { communityLine } from "./CommunityPanel";

describe("communityLine", () => {
  it("says there is nothing yet", () => {
    expect(communityLine(null)).toMatch(/No shared results yet/);
  });
  it("shows how close the best matchup is", () => {
    expect(communityLine({ samples: 12, groups: [{ n: 3 }, { n: 1 }] })).toBe("12 shared results · the closest matchup has 3 of 10 reports needed to show win rates");
  });
  it("counts matchups that already show", () => {
    expect(communityLine({ samples: 40, groups: [{ n: 12 }, { n: 3 }] })).toMatch(/1 matchup has enough reports/);
  });
});
