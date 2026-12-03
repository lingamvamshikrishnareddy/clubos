import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { getSquadAndDepth, resolveOrganisation } from "@/lib/queries";
import { roleLabel } from "@/lib/sports";
import { parseUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function availabilityBadgeClass(status: string | null): string {
  if (status === "available") return "badge badge-good";
  if (status === "modified_training") return "badge badge-warn";
  return "badge badge-bad";
}

export default async function SquadPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedOrg = parseUuid(params.org);
  const { current } = await resolveOrganisation(requestedOrg);

  if (!current) {
    return <div className="card empty-state">No club organisations found.</div>;
  }

  const { roster, depth } = await getSquadAndDepth(current.id, current.primary_sport);

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Squad Depth, Availability &amp; Workload</h1>
          <p className="page-subtitle">
            {current.name} ({current.sport_name}) · Depth evaluated with <code>@clubos/core</code>; clinical medical details stay excluded
          </p>
        </div>
      </div>

      <section className="card">
        <h2 className="section-title">Role Depth Analysis</h2>
        <p className="section-note">
          Flags roles below minimum senior depth, reliant on unavailable players, ageing groups, or expiring contracts.
        </p>
        {depth.length === 0 ? (
          <div className="empty-state">No role depth data available.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Role</th>
                  <th className="num">Senior</th>
                  <th className="num">Available</th>
                  <th className="num">Min</th>
                  <th className="num">Ageing</th>
                  <th className="num">Expiring (12m)</th>
                  <th>Issues</th>
                </tr>
              </thead>
              <tbody>
                {depth.map((d) => (
                  <tr key={d.roleKey}>
                    <td>{d.label}</td>
                    <td className="num">{d.senior}</td>
                    <td className="num">{d.available}</td>
                    <td className="num">{d.minimum}</td>
                    <td className="num">{d.ageing}</td>
                    <td className="num">{d.expiring}</td>
                    <td>
                      {d.issues.length === 0 ? (
                        <span className="badge badge-good">Healthy</span>
                      ) : (
                        <div className="pill-list">
                          {d.issues.map((issue) => (
                            <span
                              key={issue}
                              className={
                                issue === "below_minimum_depth" ? "badge badge-bad" : "badge badge-warn"
                              }
                            >
                              {issue.replace(/_/g, " ")}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="section-title">Squad Roster &amp; Workload Indicators ({roster.length})</h2>
        <p className="section-note">
          Workload indicators (ACWR, monotony, wellness) support qualified performance and medical staff and are never injury diagnoses.
        </p>
        {roster.length === 0 ? (
          <div className="empty-state">No active squad members recorded.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Tier</th>
                  <th>Role</th>
                  <th>Availability</th>
                  <th>Contract Until</th>
                  <th className="num">Annual Salary</th>
                  <th className="num">ACWR</th>
                  <th className="num">Wellness</th>
                  <th>Workload Flags</th>
                </tr>
              </thead>
              <tbody>
                {roster.map((row) => (
                  <tr key={row.player_id}>
                    <td>
                      <div>{row.full_name}</div>
                      <div className="muted">{row.nationality ?? "—"}</div>
                    </td>
                    <td>
                      <span className="badge">{row.status.replace(/_/g, " ")}</span>
                    </td>
                    <td>{roleLabel(current.primary_sport, row.role_key)}</td>
                    <td>
                      <span className={availabilityBadgeClass(row.availability)}>
                        {(row.availability ?? "available").replace(/_/g, " ")}
                      </span>
                      {row.reason_category && (
                        <div className="muted">{row.reason_category.replace(/_/g, " ")}</div>
                      )}
                    </td>
                    <td>{formatDate(row.contract_expires_on)}</td>
                    <td className="num">
                      {row.annual_salary && row.currency
                        ? formatMoney(row.annual_salary, row.currency)
                        : "—"}
                    </td>
                    <td className="num">{formatNumber(row.acwr, 2)}</td>
                    <td className="num">{formatNumber(row.wellness_score, 1)}</td>
                    <td>
                      {row.flags && row.flags.length > 0 ? (
                        <div className="pill-list">
                          {row.flags.map((flag) => (
                            <span key={flag} className="badge badge-warn">
                              {flag.replace(/_/g, " ")}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="muted">Normal</span>
                      )}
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
