"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { OrganisationRow } from "@/lib/queries";

const NAV_ITEMS = [
  { href: "/", label: "Overview" },
  { href: "/recruitment", label: "Recruitment" },
  { href: "/squad", label: "Squad & Load" },
  { href: "/finance", label: "Finance & ROI" },
  { href: "/leagues", label: "Leagues" },
] as const;

interface OrgNavProps {
  orgs: readonly OrganisationRow[];
  currentOrgId: string | null;
}

export function OrgNav({ orgs, currentOrgId }: OrgNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeOrgId = searchParams.get("org") ?? currentOrgId ?? orgs[0]?.id ?? null;

  const handleOrgChange = (nextOrgId: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("org", nextOrgId);
    // Reset role/search filters when switching sports/organisations.
    params.delete("role");
    params.delete("q");
    router.push(`${pathname}?${params.toString()}`);
  };

  const withOrg = (href: string): string => {
    if (!activeOrgId || href === "/leagues") return href;
    return `${href}?org=${encodeURIComponent(activeOrgId)}`;
  };

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand-group">
          <Link href={withOrg("/")} className="brand">
            <span className="brand-mark">C</span>
            <span>ClubOS</span>
          </Link>
          <nav className="nav-links" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={withOrg(item.href)}
                  className={active ? "nav-link nav-link-active" : "nav-link"}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {orgs.length > 0 && (
          <div className="org-switcher">
            <label htmlFor="clubos-org-select" className="org-label">
              Club
            </label>
            <select
              id="clubos-org-select"
              className="select"
              value={activeOrgId ?? ""}
              onChange={(e) => handleOrgChange(e.target.value)}
            >
              {orgs.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name} ({org.sport_name})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </header>
  );
}
