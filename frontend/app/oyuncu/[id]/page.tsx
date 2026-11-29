"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
import Drivers from "@/components/Drivers";
import PercentileBars from "@/components/PercentileBars";
import SimilarPlayers from "@/components/SimilarPlayers";
import ValueChart from "@/components/ValueChart";
import { api, type Meta, type PlayerDetail } from "@/lib/api";
import { boldParts, money, num, pct, seasonLabel } from "@/lib/format";

const FOOT: Record<string, string> = { right: "Sağ ayak", left: "Sol ayak", both: "İki ayak" };

function Rich({ text }: { text: string }) {
  return <>{boldParts(text).map((p, i) => (p.bold ? <strong key={i}>{p.text}</strong> : <span key={i}>{p.text}</span>))}</>;
}

export default function PlayerPage() {
  const { id } = useParams<{ id: string }>();
  const [d, setD] = useState<PlayerDetail | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [driverTab, setDriverTab] = useState<"value_12m" | "fair_value" | "potential">("value_12m");

  useEffect(() => {
    setD(null);
    window.scrollTo(0, 0);
    api.player(id).then(setD).catch((e) => setError(e.message));
  }, [id]);
  useEffect(() => { api.meta().then(setMeta).catch(() => {}); }, []);

  if (error) return <div className="error">{error}</div>;
  if (!d) return <div className="empty">Yükleniyor…</div>;

  const p = d.player;
  // Tahmin referansı: sezon sonu (1 Temmuz) + 12 ay
  const forecast = p.value_12m_pred && meta
    ? { date: `${meta.latest_season + 2}-07-01`, value: p.value_12m_pred }
    : null;
  const gap = p.value_gap;

  return (
    <div className="stack">
      <div>
        <Link href="/" className="back">← Keşfe dön</Link>
        <div className="hero">
          <Avatar src={p.image_url} name={p.name} large />
          <div>
            <h1>{p.name}</h1>
            <div className="muted">{p.club_name} · {p.league_name}</div>
            <div className="hero-meta small muted">
              <span>{num(p.age)} yaş</span>
              <span>{p.role_label}{p.sub_position ? ` (${p.sub_position})` : ""}</span>
              {p.foot && <span>{FOOT[p.foot] ?? p.foot}</span>}
              {typeof p.height_in_cm === "number" && <span>{p.height_in_cm} cm</span>}
              {p.country_of_citizenship && <span>{p.country_of_citizenship}</span>}
              {p.contract_expiration_date && <span>Sözleşme: {p.contract_expiration_date}</span>}
            </div>
            {d.report.tags.length > 0 && (
              <div className="tags" style={{ marginTop: 10 }}>
                {d.report.tags.map((t) => <span key={t} className="tag">{t}</span>)}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="tiles">
        <div className="card tile">
          <div className="label">Piyasa değeri</div>
          <div className="value">{money(p.value_t)}</div>
          <div className="sub">Transfermarkt, sezon sonu</div>
        </div>
        <div className="card tile">
          <div className="label">Adil değer (performans modeli)</div>
          <div className="value">{money(p.fair_value)}</div>
          <div className={`sub ${gap === null ? "" : gap > 0.34 ? "delta-pos" : gap < -0.34 ? "delta-neg" : ""}`}>
            {gap === null ? "—" : gap > 0.34 ? "Performansına göre ucuz" : gap < -0.34 ? "Performansına göre pahalı" : "Fiyatıyla uyumlu"}
          </div>
        </div>
        <div className="card tile">
          <div className="label">12 ay sonra (tahmin)</div>
          <div className="value">{money(p.value_12m_pred)}</div>
          <div className={`sub ${(p.growth_12m_pct ?? 0) >= 0 ? "delta-pos" : "delta-neg"}`}>{pct(p.growth_12m_pct, true)}</div>
        </div>
        <div className="card tile">
          <div className="label">Potansiyel skoru</div>
          <div className="value">{p.potential_score !== null ? `${Math.round(p.potential_score)}/100` : "—"}</div>
          <div className="sub">{p.potential_score !== null ? `2 yıl zirve: ${money(p.peak_2y_pred)}` : "Sadece 23 yaş ve altı"}</div>
        </div>
      </div>

      <div className="grid-2">
        <section className="card report">
          <h2>Scout raporu</h2>
          {d.report.sections.map((s) => (
            <div key={s.title}>
              <h3>{s.title}</h3>
              {s.paragraphs?.map((t, i) => <p key={i}><Rich text={t} /></p>)}
              {s.bullets && <ul>{s.bullets.map((t, i) => <li key={i}><Rich text={t} /></li>)}</ul>}
            </div>
          ))}
          <p className="faint small" style={{ marginTop: 16 }}>
            Rapor, eğitilen modellerin çıktılarından ve yüzdelik dilimlerden şablonla üretilir. Dış API veya dil modeli kullanılmaz.
          </p>
        </section>

        <div className="stack">
          <section className="card">
            <h2>Rol içi yüzdelik dilimler</h2>
            <PercentileBars items={d.percentiles} roleLabel={p.role_label} poolMin={meta?.pool_min_minutes ?? 900} />
          </section>

          <section className="card">
            <h2>Piyasa değeri geçmişi</h2>
            <ValueChart points={d.valuations} forecast={forecast} />
          </section>

          <section className="card">
            <h2>Model neden böyle düşünüyor?</h2>
            <div className="presets" style={{ margin: "0 0 10px" }}>
              {([["value_12m", "12 ay değer"], ["fair_value", "Adil değer"], ["potential", "Potansiyel"]] as const).map(([k, label]) => (
                <button key={k} className={`chip${driverTab === k ? " active" : ""}`} onClick={() => setDriverTab(k)}>{label}</button>
              ))}
            </div>
            <Drivers items={d.drivers[driverTab]} />
            <p className="faint small" style={{ marginBottom: 0 }}>Her özelliğin tahmini yaklaşık yüzde kaç yukarı (▲) veya aşağı (▼) ittiği (SHAP katkısı).</p>
          </section>
        </div>
      </div>

      <section className="card">
        <h2>Sezon geçmişi (Top 5 lig)</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Sezon</th><th>Kulüp</th><th className="right">Yaş</th><th className="right">Maç</th><th className="right">İlk 11</th>
                <th className="right">Dakika</th><th className="right">Süre payı</th><th className="right">Gol</th><th className="right">Asist</th>
                <th className="right">G+A /90</th><th className="right">Takım sırası</th><th className="right">Değer</th>
              </tr>
            </thead>
            <tbody>
              {[...d.history].reverse().map((h) => (
                <tr key={h.season} style={{ cursor: "default" }}>
                  <td>{seasonLabel(h.season)}</td>
                  <td>{h.club_name} <span className="faint small">{meta?.leagues[h.league] ?? h.league}</span></td>
                  <td className="right num">{num(h.age)}</td>
                  <td className="right num">{h.apps}</td>
                  <td className="right num">{num(h.starts)}</td>
                  <td className="right num">{num(h.minutes)}</td>
                  <td className="right num">{pct(h.minutes_share)}</td>
                  <td className="right num">{h.goals}</td>
                  <td className="right num">{h.assists}</td>
                  <td className="right num">{num(h.ga_p90, 2)}</td>
                  <td className="right num">{num(h.team_rank)}.</td>
                  <td className="right num">{money(h.value_t)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <SimilarPlayers player={p} />
    </div>
  );
}
