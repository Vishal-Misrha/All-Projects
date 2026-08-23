import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BellRing,
  CloudRain,
  Droplets,
  Mountain,
  Radio,
  Satellite,
  Send,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { AppHeader } from "@/components/AppHeader";
import { RiskBadge } from "@/components/RiskBadge";
import { RiskMap } from "@/components/RiskMap";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  DISTRICTS,
  LEVEL_META,
  MODEL_WEIGHTS,
  RAINFALL_TREND,
  SEED_REPORTS,
  featureContributions,
  riskLevel,
  riskScore,
} from "@/lib/landslide-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NER Landslide Early Warning Dashboard | Bhooskhalan" },
      {
        name: "description",
        content:
          "AI risk scoring, GIS heatmap and alerting for landslide-prone districts across India's North Eastern Region.",
      },
      { property: "og:title", content: "NER Landslide Early Warning Dashboard" },
      {
        property: "og:description",
        content:
          "Rainfall, soil moisture, terrain and satellite data turned into 0-100 landslide risk scores and district alerts.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const [rainfall, setRainfall] = useState(100);
  const [selectedId, setSelectedId] = useState("eks");
  const factor = rainfall / 100;

  const scored = useMemo(
    () =>
      DISTRICTS.map((d) => ({ d, score: riskScore(d, factor) })).sort((a, b) => b.score - a.score),
    [factor],
  );
  const selected = scored.find((s) => s.d.id === selectedId) ?? scored[0]!;
  const contributions = featureContributions(selected.d, factor);
  const counts = scored.reduce<Record<string, number>>((acc, s) => {
    const l = riskLevel(s.score);
    acc[l] = (acc[l] ?? 0) + 1;
    return acc;
  }, {});

  const trend = RAINFALL_TREND.map((t) => ({
    ...t,
    rain: Math.round(t.rain * factor),
    moisture: Math.min(100, Math.round(t.moisture * (factor > 1 ? 1.05 : 1))),
  }));

  const alerts = scored.filter((s) => s.score >= 61);

  return (
    <div className="min-h-screen">
      <AppHeader />

      <main className="mx-auto max-w-7xl space-y-4 px-4 py-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Regional Risk Overview</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Model run 14 min ago · IMD rainfall + 81 ground sensors + Sentinel-2 vegetation delta.
              Scores are AI risk estimates, not guaranteed forecasts.
            </p>
          </div>
          <div className="w-full max-w-xs">
            <div className="mb-2 flex items-center justify-between">
              <span className="label-caps">Rainfall scenario</span>
              <span className="font-mono text-sm text-primary">{rainfall}%</span>
            </div>
            <Slider value={[rainfall]} min={40} max={180} step={5} onValueChange={(v) => setRainfall(v[0] ?? 100)} />
          </div>
        </div>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat icon={AlertTriangle} label="Districts at High+" value={String(alerts.length)} sub={`of ${DISTRICTS.length} monitored`} tone="high" />
          <Stat icon={Droplets} label="Peak soil moisture" value={`${Math.min(100, Math.round(91 * (factor > 1 ? 1.05 : 1)))}%`} sub="East Khasi Hills" tone="critical" />
          <Stat icon={Radio} label="Sensors reporting" value="78/81" sub="3 offline · Tawang cluster" tone="moderate" />
          <Stat icon={Send} label="Alerts dispatched (24h)" value="1,284" sub="SMS + push, 4 languages" tone="low" />
        </section>

        <section className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
          <div className="panel p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Mountain className="h-4 w-4 text-primary" /> GIS Risk Heatmap — North Eastern Region
              </h2>
              <span className="label-caps">Tap a district</span>
            </div>
            <RiskMap rainfallFactor={factor} selectedId={selected.d.id} onSelect={setSelectedId} />
          </div>

          <div className="panel flex flex-col p-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="label-caps">Selected district</span>
                <h2 className="text-lg font-semibold">{selected.d.name}</h2>
                <p className="text-xs text-muted-foreground">
                  {selected.d.state} · {(selected.d.population / 1000).toFixed(0)}k people · {selected.d.sensors} sensors
                </p>
              </div>
              <div className="text-right">
                <div className="font-mono text-4xl font-semibold" style={{ color: `var(--${LEVEL_META[riskLevel(selected.score)].token})` }}>
                  {selected.score}
                </div>
                <RiskBadge level={riskLevel(selected.score)} />
              </div>
            </div>

            <p className="mt-3 rounded-md bg-secondary/60 px-3 py-2 text-xs text-muted-foreground">
              Recommended action: {LEVEL_META[riskLevel(selected.score)].action}
            </p>

            <div className="mt-4 space-y-2.5">
              <span className="label-caps">Model feature contribution</span>
              {MODEL_WEIGHTS.map((f) => {
                const val = contributions[f.key as keyof typeof contributions];
                return (
                  <div key={f.key}>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{f.label}</span>
                      <span className="font-mono">+{val.toFixed(1)}</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-secondary">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${(val / (f.weight * 100)) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
              <Metric icon={CloudRain} label="72h rain" value={`${Math.round(selected.d.rainfall72h * factor)} mm`} />
              <Metric icon={Droplets} label="Soil moisture" value={`${selected.d.soilMoisture}%`} />
              <Metric icon={TrendingUp} label="Mean slope" value={`${selected.d.slope}°`} />
              <Metric icon={Satellite} label="NDVI drop" value={selected.d.ndviDrop.toFixed(2)} />
            </div>

            <Button
              className="mt-4 w-full"
              onClick={() =>
                toast.success(`Warning dispatched for ${selected.d.name}`, {
                  description: "SMS + push sent to DM office, field teams and 3 community networks.",
                })
              }
            >
              <BellRing className="mr-2 h-4 w-4" /> Dispatch warning
            </Button>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-[1fr_1fr]">
          <div className="panel p-4">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Activity className="h-4 w-4 text-accent" /> Rainfall & soil saturation — last 21h
            </h2>
            <ResponsiveContainer width="100%" height={210}>
              <AreaChart data={trend} margin={{ left: -20, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="rainFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="hour" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    fontSize: 12,
                    color: "var(--popover-foreground)",
                  }}
                />
                <Area dataKey="rain" name="Rain (mm)" stroke="var(--accent)" fill="url(#rainFill)" strokeWidth={2} />
                <Line dataKey="moisture" name="Soil moisture (%)" stroke="var(--primary)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="panel p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <AlertTriangle className="h-4 w-4 text-risk-high" /> Active alert queue
              </h2>
              <span className="label-caps">
                {counts['critical'] ?? 0} critical · {counts['high'] ?? 0} high
              </span>
            </div>
            <ul className="space-y-2">
              {alerts.length === 0 && (
                <li className="rounded-md border border-border px-3 py-6 text-center text-sm text-muted-foreground">
                  No district above the high threshold in this scenario.
                </li>
              )}
              {alerts.map(({ d, score }) => (
                <li key={d.id}>
                  <button
                    onClick={() => setSelectedId(d.id)}
                    className="flex w-full items-center gap-3 rounded-md border border-border px-3 py-2.5 text-left transition-colors hover:bg-secondary/60"
                  >
                    <span className="font-mono text-lg font-semibold" style={{ color: `var(--${LEVEL_META[riskLevel(score)].token})` }}>
                      {score}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{d.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {d.state} · {LEVEL_META[riskLevel(score)].action}
                      </span>
                    </span>
                    <RiskBadge level={riskLevel(score)} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="panel p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">District risk register</h2>
            <span className="label-caps">Latest field reports: {SEED_REPORTS.length}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  {["District", "State", "Score", "Level", "72h rain", "Moisture", "Slope", "History"].map((h) => (
                    <th key={h} className="label-caps py-2 pr-4 font-normal">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {scored.map(({ d, score }) => (
                  <tr
                    key={d.id}
                    onClick={() => setSelectedId(d.id)}
                    className="cursor-pointer border-b border-border/60 last:border-0 hover:bg-secondary/40"
                  >
                    <td className="py-2 pr-4 font-medium">{d.name}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{d.state}</td>
                    <td className="py-2 pr-4 font-mono" style={{ color: `var(--${LEVEL_META[riskLevel(score)].token})` }}>
                      {score}
                    </td>
                    <td className="py-2 pr-4"><RiskBadge level={riskLevel(score)} /></td>
                    <td className="py-2 pr-4 font-mono text-muted-foreground">{Math.round(d.rainfall72h * factor)} mm</td>
                    <td className="py-2 pr-4 font-mono text-muted-foreground">{d.soilMoisture}%</td>
                    <td className="py-2 pr-4 font-mono text-muted-foreground">{d.slope}°</td>
                    <td className="py-2 pr-4 font-mono text-muted-foreground">{d.historical}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <p className="pb-6 text-center text-xs text-muted-foreground">
          Prototype for SIH · simulated data pipeline: sources → preprocessing → model → risk score →
          heatmap → alert → field report → response.
        </p>
      </main>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  sub,
  tone,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  sub: string;
  tone: "low" | "moderate" | "high" | "critical";
}) {
  return (
    <div className="panel p-4">
      <div className="flex items-center justify-between">
        <span className="label-caps">{label}</span>
        <Icon className="h-4 w-4" style={{ color: `var(--risk-${tone})` }} />
      </div>
      <div className="mt-2 font-mono text-3xl font-semibold">{value}</div>
      <div className="mt-1 text-xs text-muted-foreground">{sub}</div>
    </div>
  );
}

function Metric({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 rounded-md border border-border px-2.5 py-2">
      <Icon className="h-3.5 w-3.5 text-muted-foreground" />
      <span className="text-muted-foreground">{label}</span>
      <span className="ml-auto font-mono">{value}</span>
    </div>
  );
}
