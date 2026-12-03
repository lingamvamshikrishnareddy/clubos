import type { SportId, SportModule } from "@clubos/core";
import { americanFootball } from "@clubos/sport-american-football";
import { baseball } from "@clubos/sport-baseball";
import { basketball } from "@clubos/sport-basketball";
import { cricket } from "@clubos/sport-cricket";
import { iceHockey } from "@clubos/sport-ice-hockey";
import { soccer } from "@clubos/sport-soccer";

export const SPORT_MODULES: Readonly<Record<SportId, SportModule>> = {
  soccer,
  american_football: americanFootball,
  baseball,
  basketball,
  ice_hockey: iceHockey,
  cricket,
};

export function getSportModule(sportId: string): SportModule | null {
  if (sportId in SPORT_MODULES) {
    return SPORT_MODULES[sportId as SportId];
  }
  return null;
}

export function roleLabel(sportId: string, roleKey: string | null): string {
  if (!roleKey) return "Unassigned";
  const mod = getSportModule(sportId);
  const found = mod?.roles.find((r) => r.key === roleKey);
  return found ? found.label : roleKey.replace(/_/g, " ");
}

export function metricLabel(sportId: string, metricKey: string): string {
  const mod = getSportModule(sportId);
  const found = mod?.metrics.find((m) => m.key === metricKey);
  return found ? found.label : metricKey.replace(/_/g, " ");
}
