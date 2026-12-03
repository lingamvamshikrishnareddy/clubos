import { formatMoney, formatNumber } from "@/lib/format";
import { getFinanceOverview, resolveOrganisation } from "@/lib/queries";
import { roleLabel } from "@/lib/sports";
import { parseUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function FinancePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedOrg = parseUuid(params.org);
  const { current } = await resolveOrganisation(requestedOrg);

  if (!current) {
    return <div className="card empty-state">No club organisations found.</div>;
  }

  const finance = await getFinanceOverview(current.id);

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Finance, Forecasts &amp; Performance ROI</h1>
          <p className="page-subtitle">
            {current.name} ({current.sport_name}) · Budgets, forecasts, recruitment scenarios, and player cost per performance point
          </p>
        </div>
      </div>

      <section className="card">
        <h2 className="section-title">Recruitment Budget Scenarios</h2>
        <p className="section-note">
          Evaluated using <code>evaluateScenario</code> from <code>@clubos/core</code> (fees, amortisation, and wage-bill impact).
        </p>
        {finance.scenarios.length === 0 ? (
          <div className="empty-state">No recruitment budget scenarios saved.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Scenario</th>
                  <th className="num">Year</th>
                  <th className="num">Moves</th>
                  <th className="num">Net Transfer Spend</th>
                  <th className="num">Transfer Remaining</th>
                  <th className="num">New Wage Bill</th>
                  <th className="num">Wage Remaining</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {finance.scenarios.map((sc) => (
                  <tr key={sc.id}>
                    <td>{sc.name}</td>
                    <td className="num">{sc.fiscal_year}</td>
                    <td className="num">{sc.movesCount}</td>
                    <td className="num">{formatMoney(sc.evaluation.netTransferSpend, sc.currency)}</td>
                    <td className="num">{formatMoney(sc.evaluation.transferBudgetRemaining, sc.currency)}</td>
                    <td className="num">{formatMoney(sc.evaluation.newWageBill, sc.currency)}</td>
                    <td className="num">{formatMoney(sc.evaluation.wageBudgetRemaining, sc.currency)}</td>
                    <td>
                      <span
                        className={
                          sc.evaluation.withinBudget ? "badge badge-good" : "badge badge-bad"
                        }
                      >
                        {sc.evaluation.withinBudget ? "Within budget" : "Over budget"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="two-col">
        <section className="card">
          <h2 className="section-title">Budget vs Actual</h2>
          {finance.budgets.length === 0 ? (
            <div className="empty-state">No budgets recorded.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Year</th>
                    <th>Category</th>
                    <th className="num">Budget</th>
                    <th className="num">Spent</th>
                    <th className="num">Remaining</th>
                  </tr>
                </thead>
                <tbody>
                  {finance.budgets.map((b) => (
                    <tr key={`${b.fiscal_year}-${b.category}`}>
                      <td>{b.fiscal_year}</td>
                      <td>{b.category.replace(/_/g, " ")}</td>
                      <td className="num">{formatMoney(b.budget, b.currency)}</td>
                      <td className="num">{formatMoney(b.spent, b.currency)}</td>
                      <td className="num">{formatMoney(b.remaining, b.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card">
          <h2 className="section-title">Full-Year Financial Forecasts</h2>
          {finance.forecasts.length === 0 ? (
            <div className="empty-state">No financial forecasts generated.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Basis</th>
                    <th className="num">Actual YTD</th>
                    <th className="num">Projected (Range)</th>
                  </tr>
                </thead>
                <tbody>
                  {finance.forecasts.map((f) => (
                    <tr key={`${f.fiscal_year}-${f.category}`}>
                      <td>
                        <div>{f.category.replace(/_/g, " ")}</div>
                        <div className="muted">FY {f.fiscal_year}</div>
                      </td>
                      <td>
                        <span className="badge">{f.basis}</span>
                      </td>
                      <td className="num">{formatMoney(f.actual_to_date, f.currency)}</td>
                      <td className="num">
                        <div>{formatMoney(f.projected_full_year, f.currency)}</div>
                        <div className="muted">
                          {formatMoney(f.projected_low, f.currency)} – {formatMoney(f.projected_high, f.currency)}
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

      <section className="card">
        <h2 className="section-title">Player Performance ROI</h2>
        <p className="section-note">
          Annualised contract cost compared against role performance score (0–100) and market valuation.
        </p>
        {finance.playerRoi.length === 0 ? (
          <div className="empty-state">No player ROI rows available.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Role</th>
                  <th className="num">Role Score</th>
                  <th className="num">Annual Cost</th>
                  <th className="num">Cost / Score Pt</th>
                  <th className="num">Market Value</th>
                </tr>
              </thead>
              <tbody>
                {finance.playerRoi.map((row) => (
                  <tr key={row.player_id}>
                    <td>{row.full_name}</td>
                    <td>{roleLabel(current.primary_sport, row.role_key)}</td>
                    <td className="num">
                      {row.performance_score ? (
                        <span className="badge badge-accent">
                          {formatNumber(row.performance_score, 1)}
                          {row.low_sample ? " (low)" : ""}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="num">{formatMoney(row.annual_cost, row.currency)}</td>
                    <td className="num">{formatMoney(row.cost_per_score_point, row.currency)}</td>
                    <td className="num">{formatMoney(row.market_value, row.currency)}</td>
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
