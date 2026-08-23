import { LEVEL_META, type RiskLevel } from "@/lib/landslide-data";
import { cn } from "@/lib/utils";

const STYLES: Record<RiskLevel, string> = {
  low: "bg-risk-low/15 text-risk-low border-risk-low/35",
  moderate: "bg-risk-moderate/15 text-risk-moderate border-risk-moderate/35",
  high: "bg-risk-high/15 text-risk-high border-risk-high/35",
  critical: "bg-risk-critical/20 text-risk-critical border-risk-critical/45",
};

export function RiskBadge({ level, className }: { level: RiskLevel; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider",
        STYLES[level],
        className,
      )}
    >
      {LEVEL_META[level].label}
    </span>
  );
}
