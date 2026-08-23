import { Link } from "@tanstack/react-router";
import { Mountain } from "lucide-react";

const NAV = [
  { to: "/", label: "Dashboard" },
  { to: "/reports", label: "Field Reports" },
];

export function AppHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/15 text-primary">
            <Mountain className="h-4 w-4" />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold">BHOOSKHALAN</span>
            <span className="label-caps block">NER Landslide EWS</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              activeProps={{ className: "rounded-md px-3 py-1.5 text-sm bg-secondary text-foreground" }}
              activeOptions={{ exact: n.to === "/" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <span className="hidden items-center gap-2 sm:flex">
            <span className="h-2 w-2 animate-pulse rounded-full bg-risk-low" />
            <span className="label-caps">Live feed · 12 districts</span>
          </span>
          <span className="rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground">
            DM Officer · Shillong
          </span>
        </div>
      </div>
    </header>
  );
}
