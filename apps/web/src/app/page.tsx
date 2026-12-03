import Link from "next/link";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { getOverviewMetrics, resolveOrganisation } from "@/lib/queries";
import { metricLabel, roleLabel } from "@/lib/sports";
import { parseUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function OverviewPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedOrg = parseUuid(params.org);
  const { current } = await resolveOrganisation(requestedOrg);

  if (!current) {
    return (
      <div className="card empty-state">
        No club organisations found. Verify <code>DATABASE_URL</code> points to a migrated and seeded ClubOS database.
      </div>
    );
  }

  const data = await getOverviewMetrics(current.id, current.primary_sport);
  const totalRoster =
    data.availabilityCounts.available +
    data.availabilityCounts.modified_training +
    data.availabilityCounts.unavailable;

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">{current.name}</h1>
          <p className="page-subtitle">
            {current.sport_name} · Connected sporting intelligence, squad operations, and financial overview
          </p>
        </div>
        <div className="pill-list">
          <Link href={`/recruitment?org=${encodeURIComponent(current.id)}`} className="button">
            Explore Recruitment
          </Link>
        </div>
      </div>

      <section className="kpi-grid" aria-label="Key club metrics">
        <div className="kpi-card">
          <div className="kpi-label">Squad Valuation</div>
          <div className="kpi-value">
            {data.squadValue ? formatMoney(data.squadValue.squad_value, data.squadValue.currency) : "—"}
          </div>
          <div className="kpi-meta">
            {data.squadValue
              ? `80% range ${formatMoney(data.squadValue.squad_value_low, data.squadValue.currency)} – ${formatMoney(data.squadValue.squad_value_high, data.squadValue.currency)} (${data.squadValue.valued_players} players)`
              : "No valuation run available"}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Annual Wage Bill</div>
          <div className="kpi-value">
            {data.wageBill ? formatMoney(data.wageBill.annual_wages, data.wageBill.currency) : "—"}
          </div>
          <div className="kpi-meta">
            {data.wageBill
              ? `Incl. amortisation: ${formatMoney(data.wageBill.annual_cost_incl_amortisation, data.wageBill.currency)} (${data.wageBill.players} contracts)`
              : "No active contracts"}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Latest Season Record</div>
          <div className="kpi-value">
            {data.clubRoi
              ? `${data.clubRoi.wins}W–${data.clubRoi.draws}D–${data.clubRoi.losses}L`
              : "—"}
          </div>
          <div className="kpi-meta">
            {data.clubRoi
              ? `${data.clubRoi.season_label} · Cost/win ${formatMoney(data.clubRoi.cost_per_win, data.clubRoi.currency)}`
              : "No season results recorded"}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Senior Availability</div>
          <div className="kpi-value">
            {data.availabilityCounts.available}/{totalRoster}
          </div>
          <div className="kpi-meta">
            {data.availabilityCounts.modified_training} modified · {data.availabilityCounts.unavailable} unavailable
          </div>
        </div>
      </section>

      <div className="two-col">
        <section className="card">
          <h2 className="section-title">Who Should We Sign? Top Tactical-Fit Targets</h2>
          <p className="section-note">
            Ranked by club style profile weights; valuations show 80% prediction intervals.
          </p>
          {data.topRecommendations.length === 0 ? (
            <div className="empty-state">No recommendations generated yet for this club.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Player</th>
                    <th>Role</th>
                    <th className="num">Fit</th>
                    <th className="num">Value Range</th>
                    <th>Top Drivers</th>
                  </tr>
                </thead>
                <tbody>
                  {data.topRecommendations.map((rec) => (
                    <tr key={rec.id}>
                      <td>
                        <div>{rec.full_name}</div>
                        <div className="muted">{rec.nationality ?? "Unknown"}</div>
                      </td>
                      <td>{roleLabel(current.primary_sport, rec.role_key)}</td>
                      <td className="num">
                        <span className="badge badge-accent">{formatNumber(rec.fit_score, 1)}</span>
                        {rec.low_sample && <div className="muted">Low sample</div>}
                      </td>
                      <td className="num">
                        {rec.value && rec.valuation_currency
                          ? `${formatMoney(rec.value_low, rec.valuation_currency)} – ${formatMoney(rec.value_high, rec.valuation_currency)}`
                          : "—"}
                      </td>
                      <td>
                        <div className="pill-list">
                          {rec.reasons.slice(0, 2).map((reason) => (
                            <span key={reason.metric} className="badge">
                              {metricLabel(current.primary_sport, reason.metric)} ({reason.percentile}th)
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card">
          <h2 className="section-title">Workload Indicators Requiring Staff Review</h2>
          <p className="section-note">
            Monitoring indicators for qualified performance &amp; medical staff (ACWR, monotony, and wellness inputs; not injury diagnoses).
          </p>
          {data.workloadAlerts.length === 0 ? (
            <div className="empty-state">No flagged workload indicators for current squad members.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Player</th>
                    <th className="num">ACWR</th>
                    <th className="num">Monotony</th>
                    <th className="num">Wellness</th>
                    <th>Flags</th>
                  </tr>
                </thead>
                <tbody>
                  {data.workloadAlerts.map((alert) => (
                    <tr key={alert.player_id}>
                      <td>
                        <div>{alert.full_name}</div>
                        <div className="muted">{roleLabel(current.primary_sport, alert.primary_role)}</div>
                      </td>
                      <td className="num">{formatNumber(alert.acwr, 2)}</td>
                      <td className="num">{formatNumber(alert.monotony, 2)}</td>
                      <td className="num">{formatNumber(alert.wellness_score, 1)}</td>
                      <td>
                        <div className="pill-list">
                          {alert.flags.map((flag) => (
                            <span key={flag} className="badge badge-warn">
                              {flag.replace(/_/g, " ")}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <div className="two-col">
        <section className="card">
          <h2 className="section-title">Recent Club Decisions</h2>
          {data.recentDecisions.length === 0 ? (
            <div className="empty-state">No decisions recorded yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Decision</th>
                    <th>Kind</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentDecisions.map((d) => (
                    <tr key={d.id}>
                      <td>{formatDate(d.decided_on)}</td>
                      <td>
                        <div>{d.title}</div>
                        <div className="muted">{d.rationale}</div>
                      </td>
                      <td>
                        <span className="badge">{d.kind.replace(/_/g, " ")}</span>
                      </td>
                      <td>
                        <span className={d.status === "reviewed" ? "badge badge-good" : "badge"}>
                          {d.status}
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
          <h2 className="section-title">Latest ML Model Runs</h2>
          <p className="section-note">
            Explainable baselines from <code>services/ml</code> linked to model cards and validation coverage.
          </p>
          {data.modelRuns.length === 0 ? (
            <div className="empty-state">No model runs recorded.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Model</th>
                    <th>Version</th>
                    <th>Trained</th>
                    <th>Validation</th>
                  </tr>
                </thead>
                <tbody>
                  {data.modelRuns.map((run) => {
                    const coverage =
                      typeof run.metrics.cv_interval_coverage_80 === "number"
                        ? `80% coverage: ${Math.round(run.metrics.cv_interval_coverage_80 * 100)}%`
                        : null;
                    return (
                      <tr key={run.id}>
                        <td>{run.model_name}</td>
                        <td>{run.model_version}</td>
                        <td>{formatDate(run.trained_at)}</td>
                        <td>{coverage ?? "Baseline output recorded"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
