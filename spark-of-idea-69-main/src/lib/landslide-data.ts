// Simulated NER landslide monitoring data + rule-based "AI" risk engine.
// Prototype only: risk scores are estimates, not guaranteed forecasts.

export type RiskLevel = "low" | "moderate" | "high" | "critical";

export interface District {
  id: string;
  name: string;
  state: string;
  /** projected map position 0-100 */
  x: number;
  y: number;
  population: number;
  slope: number; // mean terrain slope in degrees
  historical: number; // past landslide events (10y)
  rainfall24h: number; // mm
  rainfall72h: number; // mm
  soilMoisture: number; // % saturation
  ndviDrop: number; // satellite vegetation loss index 0-1
  sensors: number;
}

export const DISTRICTS: District[] = [
  { id: "eks", name: "East Khasi Hills", state: "Meghalaya", x: 30, y: 62, population: 825000, slope: 34, historical: 41, rainfall24h: 188, rainfall72h: 402, soilMoisture: 91, ndviDrop: 0.42, sensors: 12 },
  { id: "aiz", name: "Aizawl", state: "Mizoram", x: 41, y: 82, population: 400000, slope: 39, historical: 33, rainfall24h: 142, rainfall72h: 351, soilMoisture: 86, ndviDrop: 0.35, sensors: 9 },
  { id: "kal", name: "Kalimpong Corridor", state: "West Bengal", x: 8, y: 22, population: 251000, slope: 41, historical: 28, rainfall24h: 96, rainfall72h: 244, soilMoisture: 74, ndviDrop: 0.28, sensors: 7 },
  { id: "pap", name: "Papum Pare", state: "Arunachal Pradesh", x: 62, y: 24, population: 176000, slope: 31, historical: 19, rainfall24h: 74, rainfall72h: 190, soilMoisture: 68, ndviDrop: 0.19, sensors: 6 },
  { id: "tws", name: "Tawang", state: "Arunachal Pradesh", x: 40, y: 12, population: 49000, slope: 44, historical: 14, rainfall24h: 38, rainfall72h: 96, soilMoisture: 52, ndviDrop: 0.12, sensors: 4 },
  { id: "koh", name: "Kohima", state: "Nagaland", x: 74, y: 47, population: 267000, slope: 36, historical: 22, rainfall24h: 61, rainfall72h: 168, soilMoisture: 63, ndviDrop: 0.22, sensors: 8 },
  { id: "chu", name: "Churachandpur", state: "Manipur", x: 71, y: 68, population: 274000, slope: 33, historical: 17, rainfall24h: 44, rainfall72h: 121, soilMoisture: 57, ndviDrop: 0.16, sensors: 5 },
  { id: "dhl", name: "Dhalai", state: "Tripura", x: 44, y: 72, population: 378000, slope: 18, historical: 6, rainfall24h: 22, rainfall72h: 61, soilMoisture: 41, ndviDrop: 0.08, sensors: 4 },
  { id: "gng", name: "Gangtok", state: "Sikkim", x: 14, y: 12, population: 100000, slope: 43, historical: 25, rainfall24h: 118, rainfall72h: 288, soilMoisture: 81, ndviDrop: 0.31, sensors: 10 },
  { id: "dim", name: "Dima Hasao", state: "Assam", x: 55, y: 55, population: 214000, slope: 27, historical: 24, rainfall24h: 103, rainfall72h: 262, soilMoisture: 78, ndviDrop: 0.26, sensors: 7 },
  { id: "kmr", name: "Kamrup Metro", state: "Assam", x: 40, y: 41, population: 1260000, slope: 12, historical: 9, rainfall24h: 57, rainfall72h: 133, soilMoisture: 49, ndviDrop: 0.09, sensors: 6 },
  { id: "moh", name: "Mokokchung", state: "Nagaland", x: 78, y: 34, population: 194000, slope: 29, historical: 11, rainfall24h: 31, rainfall72h: 88, soilMoisture: 45, ndviDrop: 0.11, sensors: 3 },
];

/** Feature weights of the trained gradient-boosted model (prototype surrogate). */
export const MODEL_WEIGHTS = [
  { key: "rainfall72h", label: "72h Rainfall", weight: 0.31 },
  { key: "soilMoisture", label: "Soil Moisture", weight: 0.24 },
  { key: "slope", label: "Terrain Slope", weight: 0.18 },
  { key: "historical", label: "Landslide History", weight: 0.15 },
  { key: "ndviDrop", label: "Vegetation Loss (Sat.)", weight: 0.12 },
] as const;

const clamp = (v: number) => Math.max(0, Math.min(100, v));

export function featureContributions(d: District, rainfallFactor = 1) {
  return {
    rainfall72h: clamp((d.rainfall72h * rainfallFactor) / 4.5) * 0.31,
    soilMoisture: clamp(d.soilMoisture * (rainfallFactor > 1 ? 1.06 : 1)) * 0.24,
    slope: clamp((d.slope / 45) * 100) * 0.18,
    historical: clamp((d.historical / 45) * 100) * 0.15,
    ndviDrop: clamp(d.ndviDrop * 100 * 2) * 0.12,
  };
}

export function riskScore(d: District, rainfallFactor = 1): number {
  const c = featureContributions(d, rainfallFactor);
  const raw = Object.values(c).reduce((a, b) => a + b, 0);
  return Math.round(clamp(raw));
}

export function riskLevel(score: number): RiskLevel {
  if (score >= 81) return "critical";
  if (score >= 61) return "high";
  if (score >= 31) return "moderate";
  return "low";
}

export const LEVEL_META: Record<RiskLevel, { label: string; action: string; token: string }> = {
  low: { label: "Low", action: "Normal monitoring", token: "risk-low" },
  moderate: { label: "Moderate", action: "Increase monitoring", token: "risk-moderate" },
  high: { label: "High", action: "Alert responsible authorities", token: "risk-high" },
  critical: { label: "Critical", action: "Immediate warning & response", token: "risk-critical" },
};

export interface FieldReport {
  id: string;
  district: string;
  type: string;
  note: string;
  reporter: "Citizen" | "Field Official";
  coords: string;
  minutesAgo: number;
  status: "pending" | "verified" | "responding";
}

export const SEED_REPORTS: FieldReport[] = [
  { id: "FR-2291", district: "East Khasi Hills", type: "Slope cracks", note: "Fresh 12 m tension crack above NH-6 near Sohra bypass.", reporter: "Field Official", coords: "25.2841, 91.7218", minutesAgo: 14, status: "verified" },
  { id: "FR-2290", district: "Aizawl", type: "Road blocked", note: "Debris flow covering both lanes, Chaltlang link road.", reporter: "Citizen", coords: "23.7412, 92.7189", minutesAgo: 37, status: "responding" },
  { id: "FR-2288", district: "Gangtok", type: "Slope movement", note: "Retaining wall bulging behind ward 4 community hall.", reporter: "Citizen", coords: "27.3389, 88.6065", minutesAgo: 82, status: "pending" },
  { id: "FR-2285", district: "Dima Hasao", type: "Water seepage", note: "Continuous seepage on cut slope along railway km 42.", reporter: "Field Official", coords: "25.1804, 93.0212", minutesAgo: 146, status: "verified" },
];

export const RAINFALL_TREND = [
  { hour: "18h", rain: 14, moisture: 62 },
  { hour: "15h", rain: 21, moisture: 65 },
  { hour: "12h", rain: 38, moisture: 71 },
  { hour: "09h", rain: 52, moisture: 78 },
  { hour: "06h", rain: 47, moisture: 83 },
  { hour: "03h", rain: 66, moisture: 88 },
  { hour: "now", rain: 71, moisture: 91 },
].reverse();
