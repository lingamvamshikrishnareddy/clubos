import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { OrgNav } from "@/components/OrgNav";
import { getOrganisations } from "@/lib/queries";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClubOS — Sports Intelligence & Club Operating System",
  description:
    "Multi-sport club operating system for recruitment, tactical fit, squad depth, workload indicators, and financial planning.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: ReactNode }) {
  let orgs: Awaited<ReturnType<typeof getOrganisations>> = [];
  try {
    orgs = await getOrganisations();
  } catch {
    orgs = [];
  }

  return (
    <html lang="en">
      <body>
        <Suspense fallback={<header className="topbar"><div className="topbar-inner"><span className="brand">ClubOS</span></div></header>}>
          <OrgNav orgs={orgs} currentOrgId={orgs[0]?.id ?? null} />
        </Suspense>
        <main className="container">{children}</main>
        <footer className="footer">
          ClubOS Demo Workspace · Fictional club data and real league reference structures (no clinical medical records exposed)
        </footer>
      </body>
    </html>
  );
}
