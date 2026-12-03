import Link from "next/link";
import { formatMoney } from "@/lib/format";
import { getCompetitionsWithStandings, getLeagueStandings } from "@/lib/queries";
import { parseUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function describeRules(rules: Record<string, unknown>): string[] {
  const summary: string[] = [];
  const salaryCap = rules.salaryCap as
    | { kind?: string; amount?: number; currency?: string }
    | undefined;
  if (salaryCap?.amount && salaryCap.currency) {
    summary.push(`${salaryCap.kind ?? "cap"} cap: ${formatMoney(salaryCap.amount, salaryCap.currency)}`);
  }
  const auctionPurse = rules.auctionPurse as { amount?: number; currency?: string } | undefined;
  if (auctionPurse?.amount && auctionPurse.currency) {
    summary.push(`Auction purse: ${formatMoney(auctionPurse.amount, auctionPurse.currency)}`);
  }
  const squadSize = rules.squadSize as { min?: number; max?: number } | undefined;
  if (squadSize?.max) {
    summary.push(
      squadSize.min ? `Squad: ${squadSize.min}–${squadSize.max}` : `Max squad: ${squadSize.max}`,
    );
  }
  const foreignPlayers = rules.foreignPlayers as { maxInSquad?: number; label?: string } | undefined;
  if (foreignPlayers?.maxInSquad !== undefined) {
    summary.push(`Max ${foreignPlayers.label ?? "foreign"}: ${foreignPlayers.maxInSquad}`);
  }
  return summary;
}

export default async function LeaguesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedCompId = parseUuid(params.competition);

  const competitions = await getCompetitionsWithStandings();
  const activeComp =
    (requestedCompId ? competitions.find((c) => c.id === requestedCompId) : undefined) ??
    competitions.find((c) => c.has_standings) ??
    competitions[0] ??
    null;

  const standings = activeComp ? await getLeagueStandings(activeComp.id) : [];

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Competitions &amp; League Tables</h1>
          <p className="page-subtitle">
            Real competition structures and rules alongside seeded league standings from <code>v_league_table</code>
          </p>
        </div>
      </div>

      <section className="card">
        <h2 className="section-title">Select Competition</h2>
        {competitions.length === 0 ? (
          <div className="empty-state">No competitions found.</div>
        ) : (
          <div className="pill-list">
            {competitions.map((comp) => {
              const isSelected = activeComp?.id === comp.id;
              return (
                <Link
                  key={comp.id}
                  href={`/leagues?competition=${encodeURIComponent(comp.id)}`}
                  className={isSelected ? "badge badge-accent" : "badge"}
                >
                  {comp.name} ({comp.sport_id.replace(/_/g, " ")})
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {activeComp && (
        <section className="card">
          <h2 className="section-title">
            {activeComp.name}
            {activeComp.latest_season_label ? ` — ${activeComp.latest_season_label}` : ""}
          </h2>
          <p className="section-note">
            {activeComp.country ?? "International"} · Sport: {activeComp.sport_id.replace(/_/g, " ")}
            {activeComp.tier ? ` · Tier ${activeComp.tier}` : ""}
          </p>
          <div className="pill-list">
            {describeRules(activeComp.rules).map((ruleText) => (
              <span key={ruleText} className="badge">
                {ruleText}
              </span>
            ))}
          </div>

          {standings.length === 0 ? (
            <div className="empty-state">
              No regular-season match results loaded for this competition yet (reference structure &amp; rules are loaded).
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th className="num">#</th>
                    <th>Team</th>
                    <th className="num">P</th>
                    <th className="num">W</th>
                    <th className="num">D</th>
                    <th className="num">L</th>
                    <th className="num">For</th>
                    <th className="num">Against</th>
                    <th className="num">Diff</th>
                    <th className="num">Pts</th>
                    <th className="num">Win %</th>
                  </tr>
                </thead>
                <tbody>
                  {standings.map((row) => (
                    <tr key={row.team_id}>
                      <td className="num">{row.position}</td>
                      <td>
                        <div>{row.team}</div>
                        {row.group_name && <div className="muted">{row.group_name}</div>}
                      </td>
                      <td className="num">{row.played}</td>
                      <td className="num">{row.won}</td>
                      <td className="num">{row.drawn}</td>
                      <td className="num">{row.lost}</td>
                      <td className="num">{row.scored}</td>
                      <td className="num">{row.conceded}</td>
                      <td className="num">{row.difference}</td>
                      <td className="num">{row.points}</td>
                      <td className="num">{row.win_percentage ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </>
  );
}
