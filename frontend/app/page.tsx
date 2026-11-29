"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Avatar from "@/components/Avatar";
import ModelMetrics from "@/components/ModelMetrics";
import { api, type Meta, type PlayerSummary, type SearchParams } from "@/lib/api";
import { money, num, pct, seasonLabel } from "@/lib/format";

type Preset = { key: string; label: string; hint: string; params: SearchParams };

const PRESETS: Preset[] = [
  { key: "value", label: "En değerliler", hint: "Güncel piyasa değerine göre", params: { sort: "value" } },
  { key: "growth", label: "Değeri yükselecekler", hint: "12 aylık model tahminine göre, en az 3 M€", params: { sort: "growth", value_min: 3e6 } },
  { key: "potential", label: "Yüksek potansiyel", hint: "23 yaş altı, 2 yıllık zirve değer tahmini", params: { sort: "potential", age_max: 23 } },
  { key: "undervalued", label: "Değerinin altında", hint: "Performans modeline göre ucuz, en az 1500 dk, 30 yaş altı", params: { sort: "undervalued", min_minutes: 1500, age_max: 30 } },
  { key: "ga", label: "Skor katkısı", hint: "90 dk başına gol+asist, en az 900 dk", params: { sort: "ga_p90", min_minutes: 900 } },
];

const COLUMNS: { key: string; label: string; sort?: string; right?: boolean }[] = [
  { key: "player", label: "Oyuncu", sort: "name" },
  { key: "age", label: "Yaş", sort: "age", right: true },
  { key: "role", label: "Rol" },
  { key: "minutes", label: "Dakika", sort: "minutes", right: true },
  { key: "ga", label: "G / A", right: true },
  { key: "ga_p90", label: "G+A /90", sort: "ga_p90", right: true },
  { key: "value", label: "Piyasa değeri", sort: "value", right: true },
  { key: "fair", label: "Adil değer", sort: "undervalued", right: true },
  { key: "growth", label: "12 ay tahmini", sort: "growth", right: true },
  { key: "potential", label: "Potansiyel", sort: "potential", right: true },
];

const PAGE = 50;

export default function Home() {
  const router = useRouter();
  const [meta, setMeta] = useState<Meta | null>(null);
  const [preset, setPreset] = useState<Preset>(PRESETS[0]);
  const [q, setQ] = useState("");
  const [league, setLeague] = useState("");
  const [role, setRole] = useState("");
  const [ageMax, setAgeMax] = useState("");
  const [valueMax, setValueMax] = useState("");
  const [minMinutes, setMinMinutes] = useState("");
  const [sort, setSort] = useState<string>("value");
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<{ total: number; items: PlayerSummary[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { api.meta().then(setMeta).catch((e) => setError(e.message)); }, []);

  const params: SearchParams = useMemo(() => {
    const p: SearchParams = { ...preset.params, sort, limit: PAGE, offset };
    if (q.trim()) p.q = q.trim();
    if (league) p.league = league;
    if (role) p.role = role;
    if (ageMax) p.age_max = Number(ageMax);
    if (valueMax) p.value_max = Number(valueMax) * 1e6;
    if (minMinutes) p.min_minutes = Number(minMinutes);
    return p;
  }, [preset, q, league, role, ageMax, valueMax, minMinutes, sort, offset]);

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      api.players(params)
        .then((d) => { setData(d); setError(null); })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }, 200);
    return () => clearTimeout(t);
  }, [params]);

  const choosePreset = (p: Preset) => {
    setPreset(p); setSort(p.params.sort ?? "value"); setOffset(0);
    setAgeMax(""); setMinMinutes("");
  };
  const reset = (fn: (v: string) => void) => (e: { target: { value: string } }) => { fn(e.target.value); setOffset(0); };

  return (
    <>
      <h1>Oyuncu keşfi</h1>
      <p className="muted" style={{ margin: 0 }}>
        {meta ? <>{seasonLabel(meta.latest_season)} sezonu · {num(meta.n_players)} oyuncu · veri tarihi {meta.data_end}</> : " "}
      </p>

      <div className="presets" role="tablist">
        {PRESETS.map((p) => (
          <button key={p.key} role="tab" aria-selected={preset.key === p.key}
            className={`chip${preset.key === p.key ? " active" : ""}`} onClick={() => choosePreset(p)} title={p.hint}>
            {p.label}
          </button>
        ))}
      </div>
      <p className="faint small" style={{ margin: "0 0 12px" }}>{preset.hint}</p>

      <div className="filters">
        <div className="field">
          <label htmlFor="q">Ara</label>
          <input id="q" className="input search" placeholder="Oyuncu veya kulüp" value={q} onChange={reset(setQ)} />
        </div>
        <div className="field">
          <label htmlFor="league">Lig</label>
          <select id="league" className="input" value={league} onChange={reset(setLeague)}>
            <option value="">Tümü</option>
            {meta && Object.entries(meta.leagues).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="role">Rol</label>
          <select id="role" className="input" value={role} onChange={reset(setRole)}>
            <option value="">Tümü</option>
            {meta && Object.entries(meta.roles).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="age">Maks. yaş</label>
          <input id="age" className="input narrow" type="number" min={15} max={45} placeholder={preset.params.age_max ? String(preset.params.age_max) : "—"} value={ageMax} onChange={reset(setAgeMax)} />
        </div>
        <div className="field">
          <label htmlFor="val">Maks. değer (M€)</label>
          <input id="val" className="input narrow" type="number" min={0} placeholder="—" value={valueMax} onChange={reset(setValueMax)} />
        </div>
        <div className="field">
          <label htmlFor="min">Min. dakika</label>
          <input id="min" className="input narrow" type="number" min={0} step={100} placeholder={preset.params.min_minutes ? String(preset.params.min_minutes) : "—"} value={minMinutes} onChange={reset(setMinMinutes)} />
        </div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        {error && <div className="error">{error}</div>}
        {!error && data && data.items.length === 0 && <div className="empty">Bu filtrelerle oyuncu bulunamadı.</div>}
        {!error && data && data.items.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {COLUMNS.map((c) => (
                    <th key={c.key} className={`${c.right ? "right " : ""}${c.sort ? "sortable " : ""}${c.sort === sort ? "sorted" : ""}`}
                      onClick={() => { if (c.sort) { setSort(c.sort); setOffset(0); } }}
                      aria-sort={c.sort === sort ? (c.sort === "age" || c.sort === "name" ? "ascending" : "descending") : undefined}>
                      {c.label}{c.sort === sort ? (c.sort === "age" || c.sort === "name" ? " ↑" : " ↓") : ""}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody style={{ opacity: loading ? 0.6 : 1 }}>
                {data.items.map((p) => (
                  <tr key={p.player_id} onClick={() => router.push(`/oyuncu/${p.player_id}`)}>
                    <td>
                      <div className="player-cell">
                        <Avatar src={p.image_url} name={p.name} />
                        <div>
                          <div className="name">{p.name}</div>
                          <div className="faint small">{p.club_name} · {p.league_name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="right num">{num(p.age, 0)}</td>
                    <td className="muted">{p.role_label}</td>
                    <td className="right num">{num(p.minutes)}{p.low_sample && <span className="faint" title="900 dakikanın altında"> *</span>}</td>
                    <td className="right num">{p.goals} / {p.assists}</td>
                    <td className="right num">{num(p.ga_p90, 2)}</td>
                    <td className="right num">{money(p.value_t)}</td>
                    <td className="right num">
                      {money(p.fair_value)}
                      {p.value_gap !== null && Math.abs(p.value_gap) > 0.34 && (
                        <div className={`small ${p.value_gap > 0 ? "delta-pos" : "delta-neg"}`}>{p.value_gap > 0 ? "ucuz" : "pahalı"}</div>
                      )}
                    </td>
                    <td className="right num">
                      {money(p.value_12m_pred)}
                      {p.growth_12m_pct !== null && (
                        <div className={`small ${p.growth_12m_pct >= 0 ? "delta-pos" : "delta-neg"}`}>{pct(p.growth_12m_pct, true)}</div>
                      )}
                    </td>
                    <td className="right">{p.potential_score !== null ? <span className="score">{Math.round(p.potential_score)}</span> : <span className="faint">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && data.total > PAGE && (
          <div className="pager" style={{ padding: "12px 16px" }}>
            <span className="muted small">{offset + 1}–{Math.min(offset + PAGE, data.total)} / {num(data.total)}</span>
            <span style={{ display: "flex", gap: 8 }}>
              <button className="btn" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE))}>← Önceki</button>
              <button className="btn" disabled={offset + PAGE >= data.total} onClick={() => setOffset(offset + PAGE)}>Sonraki →</button>
            </span>
          </div>
        )}
      </div>
      <p className="faint small">* 900 dakikanın altında: istatistikler küçük örneklemden geliyor.</p>

      {meta && <ModelMetrics meta={meta} />}
    </>
  );
}
