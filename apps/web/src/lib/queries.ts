import { analyseSquad, evaluateScenario, type RoleDepth, type ScenarioMove, type ScenarioResult, type SquadPlayer, type SquadStatus } from "@clubos/core";
import { query } from "./db";
import { toNumber } from "./format";
import { getSportModule } from "./sports";

export interface OrganisationRow {
  id: string;
  name: string;
  primary_sport: string;
  sport_name: string;
}

export interface OverviewMetrics {
  squadValue: {
    currency: string;
    valued_players: number;
    squad_value: string;
    squad_value_low: string;
    squad_value_high: string;
  } | null;
  wageBill: {
    currency: string;
    players: number;
    annual_wages: string;
    annual_cost_incl_amortisation: string;
  } | null;
  clubRoi: {
    season_label: string;
    games: number;
    wins: number;
    draws: number;
    losses: number;
    win_rate: string;
    score_difference: number;
    currency: string;
    cost_per_win: string | null;
  } | null;
  availabilityCounts: {
    available: number;
    modified_training: number;
    unavailable: number;
  };
  workloadAlerts: Array<{
    player_id: string;
    full_name: string;
    primary_role: string | null;
    acwr: string | null;
    monotony: string | null;
    wellness_score: string | null;
    flags: string[];
    as_of: string;
  }>;
  topRecommendations: RecommendationRow[];
  recentDecisions: Array<{
    id: string;
    kind: string;
    title: string;
    decided_on: string;
    rationale: string;
    status: string;
    player_name: string | null;
  }>;
  modelRuns: Array<{
    id: string;
    model_name: string;
    model_version: string;
    sport_id: string | null;
    trained_at: string;
    metrics: Record<string, unknown>;
  }>;
}

export interface RecommendationReason {
  metric: string;
  percentile: number;
  weight: number;
}

export interface ValuationDriver {
  feature: string;
  effect: number;
}

export interface RecommendationRow {
  id: string;
  player_id: string;
  full_name: string;
  nationality: string | null;
  birth_date: string | null;
  role_key: string;
  fit_score: string;
  low_sample: boolean;
  status: string;
  reasons: RecommendationReason[];
  style_name: string | null;
  valuation_currency: string | null;
  valuation_basis: string | null;
  value: string | null;
  value_low: string | null;
  value_high: string | null;
  drivers: ValuationDriver[];
}

export interface PlayerDirectoryRow {
  id: string;
  full_name: string;
  sport_id: string;
  nationality: string | null;
  birth_date: string | null;
  primary_role: string | null;
  performance_score: string | null;
  season_label: string | null;
  low_sample: boolean | null;
  value: string | null;
  value_low: string | null;
  value_high: string | null;
  currency: string | null;
}

export interface SquadRosterRow {
  player_id: string;
  full_name: string;
  nationality: string | null;
  birth_date: string | null;
  role_key: string | null;
  status: SquadStatus;
  contract_expires_on: string | null;
  annual_salary: string | null;
  currency: string | null;
  availability: string | null;
  reason_category: string | null;
  expected_return_on: string | null;
  acwr: string | null;
  monotony: string | null;
  wellness_score: string | null;
  flags: string[] | null;
}

export interface BudgetVsActualRow {
  fiscal_year: number;
  category: string;
  currency: string;
  budget: string;
  spent: string;
  remaining: string;
}

export interface FinancialForecastRow {
  fiscal_year: number;
  category: string;
  currency: string;
  actual_to_date: string;
  projected_full_year: string;
  projected_low: string;
  projected_high: string;
  budget: string | null;
  basis: string;
}

export interface PlayerRoiRow {
  player_id: string;
  full_name: string;
  role_key: string | null;
  season_label: string | null;
  performance_score: string | null;
  low_sample: boolean | null;
  currency: string;
  annual_cost: string;
  cost_per_score_point: string | null;
  market_value: string | null;
}

export interface EvaluatedScenario {
  id: string;
  name: string;
  fiscal_year: number;
  currency: string;
  transfer_budget: string;
  wage_budget: string;
  movesCount: number;
  evaluation: ScenarioResult;
}

export interface CompetitionSummary {
  id: string;
  sport_id: string;
  name: string;
  country: string | null;
  tier: number | null;
  reference_key: string | null;
  pyramid: string | null;
  rules: Record<string, unknown>;
  latest_season_id: string | null;
  latest_season_label: string | null;
  has_standings: boolean;
}

export interface LeagueTableRow {
  position: number;
  group_position: number | null;
  group_name: string | null;
  team_id: string;
  team: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  no_results: number;
  scored: number;
  conceded: number;
  difference: number;
  points: number;
  win_percentage: string | null;
}

export async function getOrganisations(): Promise<OrganisationRow[]> {
  return query<OrganisationRow>(
    `SELECT o.id, o.name, o.primary_sport, s.name AS sport_name
     FROM organisations o
     JOIN sports s ON s.id = o.primary_sport
     ORDER BY o.name ASC`,
  );
}

export async function resolveOrganisation(
  requestedOrgId: string | null,
): Promise<{ orgs: OrganisationRow[]; current: OrganisationRow | null }> {
  const orgs = await getOrganisations();
  if (orgs.length === 0) {
    return { orgs: [], current: null };
  }
  const matched = requestedOrgId ? orgs.find((o) => o.id === requestedOrgId) : undefined;
  return { orgs, current: matched ?? orgs[0] ?? null };
}

export async function getOverviewMetrics(orgId: string, sportId: string): Promise<OverviewMetrics> {
  const [
    squadValueRows,
    wageBillRows,
    clubRoiRows,
    availRows,
    workloadAlerts,
    topRecommendations,
    recentDecisions,
    modelRuns,
  ] = await Promise.all([
    query<NonNullable<OverviewMetrics["squadValue"]>>(
      `SELECT currency, valued_players::int, squad_value::text, squad_value_low::text, squad_value_high::text
       FROM v_squad_value WHERE organisation_id = $1 LIMIT 1`,
      [orgId],
    ),
    query<NonNullable<OverviewMetrics["wageBill"]>>(
      `SELECT currency, players::int, annual_wages::text, annual_cost_incl_amortisation::text
       FROM v_wage_bill WHERE organisation_id = $1 LIMIT 1`,
      [orgId],
    ),
    query<NonNullable<OverviewMetrics["clubRoi"]>>(
      `SELECT season_label, games::int, wins::int, draws::int, losses::int, win_rate::text,
              score_difference::int, currency, cost_per_win::text
       FROM v_club_performance_roi WHERE organisation_id = $1
       ORDER BY season_label DESC LIMIT 1`,
      [orgId],
    ),
    query<{ status: string; count: number }>(
      `WITH latest_avail AS (
         SELECT DISTINCT ON (a.player_id) a.player_id, a.status
         FROM availability_status a
         WHERE a.organisation_id = $1
         ORDER BY a.player_id, a.starts_on DESC, a.created_at DESC
       )
       SELECT COALESCE(la.status, 'available') AS status, count(*)::int AS count
       FROM squad_members sm
       LEFT JOIN latest_avail la ON la.player_id = sm.player_id
       WHERE sm.organisation_id = $1 AND sm.left_on IS NULL AND sm.status IN ('first_team', 'reserve')
       GROUP BY COALESCE(la.status, 'available')`,
      [orgId],
    ),
    query<OverviewMetrics["workloadAlerts"][number]>(
      `SELECT DISTINCT ON (w.player_id)
              w.player_id, p.full_name, p.primary_role,
              w.acwr::text, w.monotony::text, w.wellness_score::text,
              w.flags, w.as_of::text
       FROM workload_indicators w
       JOIN squad_members sm ON sm.player_id = w.player_id AND sm.organisation_id = $1 AND sm.left_on IS NULL
       JOIN players p ON p.id = w.player_id
       WHERE cardinality(w.flags) > 0
       ORDER BY w.player_id, w.as_of DESC`,
      [orgId],
    ),
    getRecommendations(orgId, null, 6),
    query<OverviewMetrics["recentDecisions"][number]>(
      `SELECT d.id, d.kind, d.title, d.decided_on::text, d.rationale, d.status, p.full_name AS player_name
       FROM decisions d
       LEFT JOIN players p ON p.id = d.player_id
       WHERE d.organisation_id = $1
       ORDER BY d.decided_on DESC
       LIMIT 5`,
      [orgId],
    ),
    query<OverviewMetrics["modelRuns"][number]>(
      `SELECT DISTINCT ON (model_name) id, model_name, model_version, sport_id, trained_at::text, metrics
       FROM model_runs
       WHERE sport_id IS NULL OR sport_id = $1
       ORDER BY model_name, trained_at DESC`,
      [sportId],
    ),
  ]);

  const availabilityCounts = { available: 0, modified_training: 0, unavailable: 0 };
  for (const row of availRows) {
    if (row.status === "available") availabilityCounts.available = row.count;
    else if (row.status === "modified_training") availabilityCounts.modified_training = row.count;
    else if (row.status === "unavailable") availabilityCounts.unavailable = row.count;
  }

  return {
    squadValue: squadValueRows[0] ?? null,
    wageBill: wageBillRows[0] ?? null,
    clubRoi: clubRoiRows[0] ?? null,
    availabilityCounts,
    workloadAlerts,
    topRecommendations,
    recentDecisions,
    modelRuns,
  };
}

export async function getRecommendations(
  orgId: string,
  roleKey: string | null,
  limit = 30,
): Promise<RecommendationRow[]> {
  return query<RecommendationRow>(
    `SELECT r.id, r.player_id, p.full_name, p.nationality, p.birth_date::text,
            r.role_key, r.fit_score::text, r.low_sample, r.status, r.reasons,
            sp.name AS style_name,
            pv.currency AS valuation_currency, pv.basis AS valuation_basis,
            pv.value::text, pv.value_low::text, pv.value_high::text,
            COALESCE(pv.drivers, '[]'::jsonb) AS drivers
     FROM recommendations r
     JOIN players p ON p.id = r.player_id
     LEFT JOIN club_style_profiles sp ON sp.id = r.style_profile_id
     LEFT JOIN player_valuations pv ON pv.id = r.valuation_id
     WHERE r.organisation_id = $1
       AND ($2::text IS NULL OR r.role_key = $2)
     ORDER BY r.fit_score DESC
     LIMIT $3`,
    [orgId, roleKey, limit],
  );
}

export async function searchPlayers(
  sportId: string,
  searchTerm: string,
  roleKey: string | null,
  limit = 40,
): Promise<PlayerDirectoryRow[]> {
  const pattern = searchTerm ? `%${searchTerm}%` : null;
  return query<PlayerDirectoryRow>(
    `SELECT p.id, p.full_name, p.sport_id, p.nationality, p.birth_date::text, p.primary_role,
            ps.score::text AS performance_score, ps.season_label, ps.low_sample,
            lv.value::text, lv.value_low::text, lv.value_high::text, lv.currency
     FROM players p
     LEFT JOIN v_latest_performance_scores ps ON ps.player_id = p.id
     LEFT JOIN v_latest_valuations lv ON lv.player_id = p.id
     WHERE p.sport_id = $1
       AND ($2::text IS NULL OR p.full_name ILIKE $2 OR p.nationality ILIKE $2)
       AND ($3::text IS NULL OR p.primary_role = $3)
     ORDER BY ps.score DESC NULLS LAST, p.full_name ASC
     LIMIT $4`,
    [sportId, pattern, roleKey, limit],
  );
}

export async function getSquadAndDepth(
  orgId: string,
  sportId: string,
): Promise<{ roster: SquadRosterRow[]; depth: RoleDepth[] }> {
  const roster = await query<SquadRosterRow>(
    `WITH latest_avail AS (
       SELECT DISTINCT ON (a.player_id) a.player_id, a.status, a.reason_category, a.expected_return_on::text
       FROM availability_status a
       WHERE a.organisation_id = $1
       ORDER BY a.player_id, a.starts_on DESC, a.created_at DESC
     ),
     latest_workload AS (
       SELECT DISTINCT ON (w.player_id) w.player_id, w.acwr::text, w.monotony::text, w.wellness_score::text, w.flags
       FROM workload_indicators w
       ORDER BY w.player_id, w.as_of DESC
     ),
     active_contract AS (
       SELECT DISTINCT ON (c.player_id) c.player_id, c.annual_salary::text, c.currency, c.ends_on::text
       FROM contracts c
       WHERE c.organisation_id = $1 AND c.status = 'active'
       ORDER BY c.player_id, c.ends_on DESC
     )
     SELECT sm.player_id, p.full_name, p.nationality, p.birth_date::text,
            COALESCE(sm.role_key, p.primary_role) AS role_key,
            sm.status,
            COALESCE(ac.ends_on, sm.contract_expires_on::text) AS contract_expires_on,
            ac.annual_salary,
            ac.currency,
            COALESCE(la.status, 'available') AS availability,
            la.reason_category,
            la.expected_return_on,
            lw.acwr,
            lw.monotony,
            lw.wellness_score,
            lw.flags
     FROM squad_members sm
     JOIN players p ON p.id = sm.player_id
     LEFT JOIN active_contract ac ON ac.player_id = sm.player_id
     LEFT JOIN latest_avail la ON la.player_id = sm.player_id
     LEFT JOIN latest_workload lw ON lw.player_id = sm.player_id
     WHERE sm.organisation_id = $1 AND sm.left_on IS NULL
     ORDER BY
       CASE sm.status WHEN 'first_team' THEN 1 WHEN 'reserve' THEN 2 WHEN 'loaned_out' THEN 3 ELSE 4 END,
       COALESCE(sm.role_key, p.primary_role),
       p.full_name`,
    [orgId],
  );

  const sportModule = getSportModule(sportId);
  const todayIso = new Date().toISOString().slice(0, 10);
  const nowYear = new Date().getUTCFullYear();

  const depth: RoleDepth[] = sportModule
    ? analyseSquad(
        sportModule,
        roster.map((row): SquadPlayer => {
          const birthYear = row.birth_date ? Number(row.birth_date.slice(0, 4)) : NaN;
          const age = Number.isFinite(birthYear) ? nowYear - birthYear : null;
          return {
            playerId: row.player_id,
            roleKey: row.role_key,
            age,
            status: row.status,
            contractEndsOn: row.contract_expires_on,
            unavailable: row.availability === "unavailable",
          };
        }),
        { asOf: todayIso },
      )
    : [];

  return { roster, depth };
}

export async function getFinanceOverview(orgId: string): Promise<{
  budgets: BudgetVsActualRow[];
  forecasts: FinancialForecastRow[];
  revenueStreams: Array<{ fiscal_year: number; currency: string; category: string; revenue: string }>;
  playerRoi: PlayerRoiRow[];
  scenarios: EvaluatedScenario[];
}> {
  const [budgets, forecasts, revenueStreams, playerRoi, scenarioRows, moveRows, wageRows] = await Promise.all([
    query<BudgetVsActualRow>(
      `SELECT fiscal_year::int, category, currency, budget::text, spent::text, remaining::text
       FROM v_budget_vs_actual
       WHERE organisation_id = $1
       ORDER BY fiscal_year DESC, budget DESC`,
      [orgId],
    ),
    query<FinancialForecastRow>(
      `SELECT DISTINCT ON (fiscal_year, category)
              fiscal_year::int, category, currency, actual_to_date::text,
              projected_full_year::text, projected_low::text, projected_high::text,
              budget::text, basis
       FROM financial_forecasts
       WHERE organisation_id = $1
       ORDER BY fiscal_year DESC, category, as_of DESC`,
      [orgId],
    ),
    query<{ fiscal_year: number; currency: string; category: string; revenue: string }>(
      `SELECT fiscal_year::int, currency, category, revenue::text
       FROM v_revenue_by_stream
       WHERE organisation_id = $1
       ORDER BY fiscal_year DESC, revenue DESC`,
      [orgId],
    ),
    query<PlayerRoiRow>(
      `SELECT player_id, full_name, role_key, season_label, performance_score::text,
              low_sample, currency, annual_cost::text, cost_per_score_point::text, market_value::text
       FROM v_player_performance_roi
       WHERE organisation_id = $1
       ORDER BY performance_score DESC NULLS LAST, annual_cost DESC
       LIMIT 20`,
      [orgId],
    ),
    query<{
      id: string;
      name: string;
      fiscal_year: number;
      currency: string;
      transfer_budget: string;
      wage_budget: string;
    }>(
      `SELECT id, name, fiscal_year::int, currency, transfer_budget::text, wage_budget::text
       FROM budget_scenarios
       WHERE organisation_id = $1
       ORDER BY created_at DESC`,
      [orgId],
    ),
    query<{
      scenario_id: string;
      player_id: string;
      direction: "in" | "out" | "renew";
      transfer_fee: string;
      annual_salary: string;
      contract_years: number;
      current_salary: string | null;
    }>(
      `SELECT m.scenario_id, m.player_id, m.direction, m.transfer_fee::text, m.annual_salary::text,
              m.contract_years::int, c.annual_salary::text AS current_salary
       FROM budget_scenario_moves m
       JOIN budget_scenarios s ON s.id = m.scenario_id
       LEFT JOIN contracts c ON c.player_id = m.player_id AND c.organisation_id = s.organisation_id AND c.status = 'active'
       WHERE s.organisation_id = $1`,
      [orgId],
    ),
    query<{ annual_wages: string }>(
      `SELECT annual_wages::text FROM v_wage_bill WHERE organisation_id = $1 LIMIT 1`,
      [orgId],
    ),
  ]);

  const currentWageBill = toNumber(wageRows[0]?.annual_wages) ?? 0;

  const scenarios: EvaluatedScenario[] = scenarioRows.map((sc) => {
    const movesForScenario = moveRows
      .filter((m) => m.scenario_id === sc.id)
      .map((m): ScenarioMove => {
        if (m.direction === "in") {
          return {
            playerId: m.player_id,
            direction: "in",
            transferFee: toNumber(m.transfer_fee) ?? 0,
            annualSalary: toNumber(m.annual_salary) ?? 0,
            contractYears: m.contract_years,
          };
        }
        if (m.direction === "out") {
          return {
            playerId: m.player_id,
            direction: "out",
            transferFee: toNumber(m.transfer_fee) ?? 0,
            currentAnnualSalary: toNumber(m.current_salary) ?? toNumber(m.annual_salary) ?? 0,
          };
        }
        return {
          playerId: m.player_id,
          direction: "renew",
          annualSalary: toNumber(m.annual_salary) ?? 0,
          currentAnnualSalary: toNumber(m.current_salary) ?? 0,
          contractYears: m.contract_years,
        };
      });

    const evaluation = evaluateScenario(
      {
        transferBudget: toNumber(sc.transfer_budget) ?? 0,
        wageBudget: toNumber(sc.wage_budget) ?? 0,
        currentWageBill,
      },
      movesForScenario,
    );

    return {
      id: sc.id,
      name: sc.name,
      fiscal_year: sc.fiscal_year,
      currency: sc.currency,
      transfer_budget: sc.transfer_budget,
      wage_budget: sc.wage_budget,
      movesCount: movesForScenario.length,
      evaluation,
    };
  });

  return { budgets, forecasts, revenueStreams, playerRoi, scenarios };
}

export async function getCompetitionsWithStandings(): Promise<CompetitionSummary[]> {
  return query<CompetitionSummary>(
    `SELECT c.id, c.sport_id, c.name, c.country, c.tier::int, c.reference_key, c.pyramid, c.rules,
            ls.id AS latest_season_id, ls.label AS latest_season_label,
            EXISTS (SELECT 1 FROM v_league_table lt WHERE lt.competition_id = c.id) AS has_standings
     FROM competitions c
     LEFT JOIN LATERAL (
       SELECT s.id, s.label
       FROM seasons s
       WHERE s.competition_id = c.id
       ORDER BY s.starts_on DESC NULLS LAST, s.label DESC
       LIMIT 1
     ) ls ON true
     ORDER BY has_standings DESC, c.tier ASC NULLS LAST, c.name ASC`,
  );
}

export async function getLeagueStandings(competitionId: string): Promise<LeagueTableRow[]> {
  return query<LeagueTableRow>(
    `WITH latest_season AS (
       SELECT season_id
       FROM v_league_table
       WHERE competition_id = $1
       ORDER BY season_label DESC
       LIMIT 1
     )
     SELECT lt.position::int, lt.group_position::int, lt.group_name,
            lt.team_id, lt.team, lt.played::int, lt.won::int, lt.drawn::int, lt.lost::int,
            lt.no_results::int, lt.scored::int, lt.conceded::int, lt.difference::int,
            lt.points::int, lt.win_percentage::text
     FROM v_league_table lt
     JOIN latest_season ls ON ls.season_id = lt.season_id
     WHERE lt.competition_id = $1
     ORDER BY lt.position ASC, lt.team ASC`,
    [competitionId],
  );
}
