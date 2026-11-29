import { useEffect } from "react";
import { MIN_COMMUNITY_N } from "@/lib/community/client";
import { COMMUNITY_URL } from "@/lib/community/config";
import { TROOP_LABEL, type TroopType } from "@/lib/strategy";
import { useCommunity } from "@/store/community";
import { useSettings } from "@/store/settings";

const pct = (v: number | null, d = 0) => (v == null ? "-" : `${(v * 100).toFixed(d)}%`);
const enemyLabel = (e: string) => (e === "mixed" ? "No majority" : `${TROOP_LABEL[e as TroopType] ?? e}-heavy`);

/** One line: how much community data there is and how far the closest group is from showing statistics. */
export function communityLine(stats: { samples: number; groups: { n: number }[] } | null): string {
  if (!stats || !stats.samples) return "No shared results yet. Yours count from your first analyzed fight with a recon.";
  const shown = stats.groups.filter((g) => g.n >= MIN_COMMUNITY_N).length;
  const best = Math.max(0, ...stats.groups.filter((g) => g.n < MIN_COMMUNITY_N).map((g) => g.n));
  const parts = [`${stats.samples} shared ${stats.samples === 1 ? "result" : "results"}`];
  if (shown) parts.push(`${shown} ${shown === 1 ? "matchup has" : "matchups have"} enough reports to show win rates (History tab)`);
  else if (best) parts.push(`the closest matchup has ${best} of ${MIN_COMMUNITY_N} reports needed to show win rates`);
  return parts.join(" · ");
}

/** A single line for the Analyzer tab, so people can see their fights are adding up. */
export function CommunityLine() {
  const stats = useCommunity((c) => c.stats);
  const load = useCommunity((c) => c.loadStats);
  const enabled = useSettings((x) => x.shareResults);
  useEffect(() => {
    void load();
  }, [load]);
  if (!COMMUNITY_URL) return null;
  return (
    <p className="text-xs text-zinc-500">
      Community data: {communityLine(stats)}
      {enabled ? "" : " · sharing is off, so your fights are not added"}
    </p>
  );
}

/** Win rates from everyone's shared results, per enemy type and the troop type you led with. */
export default function CommunityPanel() {
  const stats = useCommunity((c) => c.stats);
  const load = useCommunity((c) => c.loadStats);
  useEffect(() => {
    void load();
  }, [load]);
  if (!COMMUNITY_URL) return null;
  const groups = (stats?.groups ?? []).filter((g) => g.n >= MIN_COMMUNITY_N);
  return (
    <section className="card space-y-2">
      <h3 className="text-sm font-semibold">Community results</h3>
      {!stats || !stats.samples ? (
        <p className="text-xs text-zinc-400">No shared results yet. They appear here as players send them.</p>
      ) : !groups.length ? (
        <div className="space-y-1">
          <p className="text-xs text-zinc-400">
            {stats.samples} shared results so far. A row appears once {MIN_COMMUNITY_N} attacks share the same enemy type and lead
            troop. Closest so far:
          </p>
          {[...stats.groups]
            .sort((a, b) => b.n - a.n)
            .slice(0, 3)
            .map((g) => (
              <div key={`${g.enemy}${g.lead}`} className="flex items-center gap-2 text-xs text-zinc-300">
                <span className="w-56">
                  {enemyLabel(g.enemy)} enemy, led with {TROOP_LABEL[g.lead as TroopType] ?? g.lead}
                </span>
                <span className="h-1.5 w-32 overflow-hidden rounded bg-border">
                  <span className="block h-full bg-amber-500" style={{ width: `${Math.min(100, (g.n / MIN_COMMUNITY_N) * 100)}%` }} />
                </span>
                <span className="tabular-nums">
                  {g.n} / {MIN_COMMUNITY_N}
                </span>
              </div>
            ))}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-zinc-400">
              <tr>
                <th className="py-1">Enemy</th>
                <th>You led with</th>
                <th>Attacks</th>
                <th>Win rate</th>
                <th>Avg loss</th>
                <th>Force ratio for a cheap win</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => (
                <tr key={`${g.enemy}${g.lead}`} className="border-t border-border/60">
                  <td className="py-1">{enemyLabel(g.enemy)}</td>
                  <td>{TROOP_LABEL[g.lead as TroopType] ?? g.lead}</td>
                  <td className="tabular-nums">{g.n}</td>
                  <td className="tabular-nums">{pct(g.winRate)}</td>
                  <td className="tabular-nums">{pct(g.avgOurLoss, 1)}</td>
                  <td className="tabular-nums">{g.medianWinRatio != null ? `${g.medianWinRatio}x (${g.cheapWins} wins)` : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {stats?.generatedAt && <p className="text-xs text-zinc-500">Updated {stats.generatedAt.slice(0, 10)} · {stats.samples} shared results</p>}
    </section>
  );
}
