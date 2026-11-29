export type PlayerSummary = {
  player_id: number;
  name: string;
  image_url: string | null;
  age: number;
  role: string;
  role_label: string;
  sub_position: string | null;
  foot: string | null;
  country_of_citizenship: string | null;
  club_name: string;
  league: string;
  league_name: string;
  apps: number;
  starts: number;
  minutes: number;
  minutes_share: number;
  goals: number;
  assists: number;
  ga_p90: number;
  value_t: number | null;
  fair_value: number | null;
  value_12m_pred: number | null;
  growth_12m_pct: number | null;
  value_gap: number | null;
  peak_2y_pred: number | null;
  potential_score: number | null;
  contract_expiration_date: string | null;
  low_sample: boolean;
  similarity?: number;
};

export type Percentile = { key: string; label: string; value: number | null; pct: number | null; higher_is_better: boolean };
export type Driver = { feature: string; label: string; value: string; effect: number };
export type ReportSection = { title: string; paragraphs?: string[]; bullets?: string[] };
export type Report = { tags: string[]; sections: ReportSection[]; profile_score: number | null };
export type SeasonRow = {
  season: number; club_name: string; league: string; age: number; apps: number; starts: number; minutes: number;
  goals: number; assists: number; minutes_share: number; ga_p90: number; team_rank: number; euro_minutes: number; value_t: number | null;
};

export type PlayerDetail = {
  player: PlayerSummary & Record<string, unknown>;
  percentiles: Percentile[];
  drivers: { fair_value: Driver[]; value_12m: Driver[]; potential: Driver[] };
  report: Report;
  history: SeasonRow[];
  valuations: { date: string; value: number }[];
};

type Metric = { mae_log: number; median_ape: number; spearman: number; n: number };
export type ModelResult = { model: Metric; baseline?: Metric; test_seasons: number[]; top_features: [string, number][] };

export type Meta = {
  latest_season: number;
  data_end: string;
  leagues: Record<string, string>;
  roles: Record<string, string>;
  n_players: number;
  pool_min_minutes: number;
  model_metrics: { fair_value: ModelResult; value_12m: ModelResult; potential: ModelResult; trained_at: string; potential_max_age: number };
};

export type SearchParams = Partial<{
  q: string; league: string; role: string; age_min: number; age_max: number; value_min: number; value_max: number;
  min_minutes: number; sort: string; order: string; limit: number; offset: number; same_role: boolean;
}>;

function qs(params: SearchParams) {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "" && !(typeof v === "number" && Number.isNaN(v))) s.set(k, String(v));
  }
  const str = s.toString();
  return str ? `?${str}` : "";
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`/api${path}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail ?? `İstek başarısız (${res.status}). Backend çalışıyor mu?`);
  }
  return res.json();
}

export const api = {
  meta: () => get<Meta>("/meta"),
  players: (p: SearchParams) => get<{ total: number; items: PlayerSummary[] }>(`/players${qs(p)}`),
  player: (id: number | string) => get<PlayerDetail>(`/players/${id}`),
  similar: (id: number | string, p: SearchParams) => get<{ items: PlayerSummary[] }>(`/players/${id}/similar${qs(p)}`),
};
