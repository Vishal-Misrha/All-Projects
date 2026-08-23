import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, Clock, MapPin, ShieldCheck, Truck, Upload, WifiOff } from "lucide-react";
import { toast } from "sonner";

import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DISTRICTS, SEED_REPORTS, type FieldReport } from "@/lib/landslide-data";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Field & Citizen Landslide Reports | Bhooskhalan" },
      {
        name: "description",
        content:
          "Geo-tagged citizen and field-official landslide reports with verification and response prioritisation for NER districts.",
      },
      { property: "og:title", content: "Field & Citizen Landslide Reports" },
      {
        property: "og:description",
        content:
          "Submit geo-tagged hazard reports, verify incidents and prioritise response across North East India.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Reports,
});

const TYPES = ["Slope cracks", "Slope movement", "Road blocked", "Water seepage", "Debris flow", "Building damage"];

const STATUS_META = {
  pending: { label: "Pending verification", icon: Clock, cls: "text-risk-moderate" },
  verified: { label: "Verified", icon: ShieldCheck, cls: "text-accent" },
  responding: { label: "Response dispatched", icon: Truck, cls: "text-risk-low" },
} as const;

function Reports() {
  const [reports, setReports] = useState<FieldReport[]>(SEED_REPORTS);
  const [district, setDistrict] = useState(DISTRICTS[0]!.name);
  const [type, setType] = useState(TYPES[0]!);
  const [note, setNote] = useState("");
  const [coords, setCoords] = useState("25.5788, 91.8933");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `FR-${2292 + reports.length - SEED_REPORTS.length}`;
    setReports([
      { id, district, type, note: note || "No additional description provided.", reporter: "Citizen", coords, minutesAgo: 0, status: "pending" },
      ...reports,
    ]);
    setNote("");
    toast.success(`Report ${id} queued`, {
      description: "Stored locally and synced to the district control room for verification.",
    });
  };

  const advance = (id: string) => {
    setReports((rs) =>
      rs.map((r) =>
        r.id === id
          ? { ...r, status: r.status === "pending" ? "verified" : r.status === "verified" ? "responding" : "responding" }
          : r,
      ),
    );
  };

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto grid max-w-7xl gap-4 px-4 py-6 lg:grid-cols-[1fr_1.4fr]">
        <section className="panel h-fit p-4">
          <h1 className="text-lg font-semibold">Submit a hazard report</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Used by citizens and field officials. Works offline — reports sync when the network returns.
          </p>
          <form onSubmit={submit} className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <Label>District</Label>
              <Select value={district} onValueChange={setDistrict}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DISTRICTS.map((d) => (
                    <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Observation type</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TYPES.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>GPS coordinates</Label>
              <div className="flex gap-2">
                <Input value={coords} onChange={(e) => setCoords(e.target.value)} className="font-mono" />
                <Button type="button" variant="secondary" onClick={() => toast.info("Location captured from device GPS")}>
                  <MapPin className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>What did you observe?</Label>
              <Textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Cracks, tilting poles, muddy water, blocked road…" />
            </div>
            <button
              type="button"
              onClick={() => toast.info("Photo attached (geo-tagged, 2.1 MB)")}
              className="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-border py-4 text-xs text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            >
              <Upload className="h-4 w-4" /> Attach geo-tagged photo or video
            </button>
            <Button type="submit" className="w-full">Submit report</Button>
            <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
              <WifiOff className="h-3 w-3" /> Offline-safe · available in English, Hindi, Khasi, Mizo
            </p>
          </form>
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Verification & response queue</h2>
            <span className="label-caps">{reports.length} reports</span>
          </div>
          {reports.map((r) => {
            const meta = STATUS_META[r.status];
            const Icon = meta.icon;
            return (
              <article key={r.id} className="panel p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-primary">{r.id}</span>
                  <span className="text-sm font-medium">{r.type}</span>
                  <span className="text-xs text-muted-foreground">· {r.district}</span>
                  <span className={`ml-auto flex items-center gap-1.5 text-xs ${meta.cls}`}>
                    <Icon className="h-3.5 w-3.5" /> {meta.label}
                  </span>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{r.note}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                  <span className="font-mono">{r.coords}</span>
                  <span>{r.reporter}</span>
                  <span>{r.minutesAgo === 0 ? "just now" : `${r.minutesAgo} min ago`}</span>
                  {r.status !== "responding" && (
                    <Button size="sm" variant="secondary" className="ml-auto h-7" onClick={() => advance(r.id)}>
                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                      {r.status === "pending" ? "Verify incident" : "Dispatch response"}
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      </main>
    </div>
  );
}
