import { DISTRICTS, riskLevel, riskScore, type District } from "@/lib/landslide-data";

const LEVEL_FILL: Record<string, string> = {
  low: "var(--risk-low)",
  moderate: "var(--risk-moderate)",
  high: "var(--risk-high)",
  critical: "var(--risk-critical)",
};

interface Props {
  rainfallFactor: number;
  selectedId: string;
  onSelect: (id: string) => void;
}

export function RiskMap({ rainfallFactor, selectedId, onSelect }: Props) {
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-terrain">
      <svg viewBox="0 0 100 75" className="h-full w-full" role="img" aria-label="Landslide risk heatmap of the North Eastern Region">
        <defs>
          <pattern id="grid" width="5" height="5" patternUnits="userSpaceOnUse">
            <path d="M5 0H0V5" fill="none" stroke="var(--grid)" strokeWidth="0.15" />
          </pattern>
          {DISTRICTS.map((d) => {
            const level = riskLevel(riskScore(d, rainfallFactor));
            return (
              <radialGradient id={`heat-${d.id}`} key={d.id}>
                <stop offset="0%" stopColor={LEVEL_FILL[level]} stopOpacity="0.75" />
                <stop offset="100%" stopColor={LEVEL_FILL[level]} stopOpacity="0" />
              </radialGradient>
            );
          })}
        </defs>

        <rect width="100" height="75" fill="url(#grid)" />
        {/* Stylised NER ridge lines / river */}
        <path d="M2 30 Q20 18 34 26 T62 20 T96 12" fill="none" stroke="var(--grid)" strokeWidth="0.5" />
        <path d="M4 46 Q26 40 44 48 T88 44" fill="none" stroke="var(--grid)" strokeWidth="0.5" />
        <path d="M10 66 Q34 58 52 66 T94 62" fill="none" stroke="var(--grid)" strokeWidth="0.5" />
        <path d="M6 40 Q30 47 50 42 T98 50" fill="none" stroke="var(--accent)" strokeWidth="0.6" strokeOpacity="0.35" />

        {DISTRICTS.map((d) => {
          const score = riskScore(d, rainfallFactor);
          return <circle key={d.id} cx={d.x} cy={d.y * 0.75} r={4 + score / 8} fill={`url(#heat-${d.id})`} />;
        })}

        {DISTRICTS.map((d) => {
          const score = riskScore(d, rainfallFactor);
          const level = riskLevel(score);
          const selected = d.id === selectedId;
          return (
            <g
              key={d.id}
              transform={`translate(${d.x} ${d.y * 0.75})`}
              className="cursor-pointer"
              onClick={() => onSelect(d.id)}
            >
              <circle r={selected ? 1.9 : 1.3} fill={LEVEL_FILL[level]} stroke="var(--background)" strokeWidth="0.35" />
              {level === "critical" && (
                <circle r="1.6" fill="none" stroke={LEVEL_FILL[level]} strokeWidth="0.35" style={{ animation: "pulse-ring 1.8s ease-out infinite", transformOrigin: "center" }} />
              )}
              {selected && <circle r="3.4" fill="none" stroke="var(--primary)" strokeWidth="0.3" strokeDasharray="1 0.8" />}
              <text x="0" y="-2.6" textAnchor="middle" fontSize="1.9" fill="var(--foreground)" opacity={selected ? 1 : 0.65}>
                {d.name}
              </text>
              <text x="0" y="3.6" textAnchor="middle" fontSize="1.8" fill={LEVEL_FILL[level]} fontWeight="600">
                {score}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-primary/5" style={{ animation: "sweep 7s linear infinite" }} />

      <div className="absolute bottom-3 left-3 flex flex-wrap gap-3 rounded-md bg-background/80 px-3 py-2 backdrop-blur">
        {(["low", "moderate", "high", "critical"] as const).map((l) => (
          <span key={l} className="flex items-center gap-1.5 text-[11px] capitalize text-muted-foreground">
            <span className="h-2 w-2 rounded-full" style={{ background: LEVEL_FILL[l] }} />
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}

export type { District };
