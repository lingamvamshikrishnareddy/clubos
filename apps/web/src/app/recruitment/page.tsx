import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { getRecommendations, resolveOrganisation, searchPlayers } from "@/lib/queries";
import { getSportModule, metricLabel, roleLabel } from "@/lib/sports";
import { parseSafeKey, parseSearchQuery, parseUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function RecruitmentPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedOrg = parseUuid(params.org);
  const roleFilter = parseSafeKey(params.role);
  const searchTerm = parseSearchQuery(params.q);

  const { current } = await resolveOrganisation(requestedOrg);

  if (!current) {
    return <div className="card empty-state">No club organisations found.</div>;
  }

  const sportModule = getSportModule(current.primary_sport);
  const [recommendations, players] = await Promise.all([
    getRecommendations(current.id, roleFilter, 30),
    searchPlayers(current.primary_sport, searchTerm, roleFilter, 40),
  ]);

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Recruitment &amp; Player Discovery</h1>
          <p className="page-subtitle">
            {current.name} ({current.sport_name}) · Tactical-fit recommendations and like-for-like role pool
          </p>
        </div>
      </div>

      <form className="card filter-bar" method="get" action="/recruitment">
        <input type="hidden" name="org" value={current.id} />
        <input
          type="search"
          name="q"
          className="input"
          placeholder="Search player name or nationality..."
          defaultValue={searchTerm}
          aria-label="Search players"
        />
        <select name="role" className="select" defaultValue={roleFilter ?? ""} aria-label="Filter by role">
          <option value="">All roles</option>
          {sportModule?.roles.map((role) => (
            <option key={role.key} value={role.key}>
              {role.label}
            </option>
          ))}
        </select>
        <button type="submit" className="button">
          Apply Filters
        </button>
      </form>

      <section className="card">
        <h2 className="section-title">Tactical-Fit Recommendations ({recommendations.length})</h2>
        <p className="section-note">
          Model recommendations weighted by club style profile, paired with 80% valuation intervals.
        </p>
        {recommendations.length === 0 ? (
          <div className="empty-state">No recommendations match this filter.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Role</th>
                  <th>Style Profile</th>
                  <th className="num">Fit Score</th>
                  <th className="num">Estimated Valuation (80% Range)</th>
                  <th>Metric Percentiles</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recommendations.map((rec) => (
                  <tr key={rec.id}>
                    <td>
                      <div>{rec.full_name}</div>
                      <div className="muted">
                        {rec.nationality ?? "Unknown"} · Born {formatDate(rec.birth_date)}
                      </div>
                    </td>
                    <td>{roleLabel(current.primary_sport, rec.role_key)}</td>
                    <td>{rec.style_name ?? "Default"}</td>
                    <td className="num">
                      <span className="badge badge-accent">{formatNumber(rec.fit_score, 1)}</span>
                      {rec.low_sample && <div className="muted">Low sample</div>}
                    </td>
                    <td className="num">
                      {rec.value && rec.valuation_currency ? (
                        <>
                          <div>{formatMoney(rec.value, rec.valuation_currency)}</div>
                          <div className="muted">
                            {formatMoney(rec.value_low, rec.valuation_currency)} –{" "}
                            {formatMoney(rec.value_high, rec.valuation_currency)}
                          </div>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      <div className="pill-list">
                        {rec.reasons.slice(0, 3).map((r) => (
                          <span key={r.metric} className="badge">
                            {metricLabel(current.primary_sport, r.metric)}: {r.percentile}th
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <span className={rec.status === "shortlisted" ? "badge badge-good" : "badge"}>
                        {rec.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="section-title">League Player Pool ({players.length})</h2>
        {players.length === 0 ? (
          <div className="empty-state">No players found matching your search criteria.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Role</th>
                  <th>Nationality</th>
                  <th className="num">Role Score</th>
                  <th className="num">Latest Valuation</th>
                </tr>
              </thead>
              <tbody>
                {players.map((p) => (
                  <tr key={p.id}>
                    <td>{p.full_name}</td>
                    <td>{roleLabel(p.sport_id, p.primary_role)}</td>
                    <td>{p.nationality ?? "—"}</td>
                    <td className="num">
                      {p.performance_score ? (
                        <span className="badge badge-accent">
                          {formatNumber(p.performance_score, 1)}
                          {p.low_sample ? " (low)" : ""}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="num">
                      {p.value && p.currency
                        ? `${formatMoney(p.value, p.currency)} (${formatMoney(p.value_low, p.currency)}–${formatMoney(p.value_high, p.currency)})`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
