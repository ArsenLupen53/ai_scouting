"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
import { api, type PlayerSummary } from "@/lib/api";
import { money, num } from "@/lib/format";

export default function SimilarPlayers({ player }: { player: PlayerSummary }) {
  const [sameRole, setSameRole] = useState(false);
  const [younger, setYounger] = useState(false);
  const [cheaper, setCheaper] = useState(false);
  const [items, setItems] = useState<PlayerSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setItems(null);
    api.similar(player.player_id, {
      limit: 12,
      same_role: sameRole || undefined,
      age_max: younger ? Math.floor(player.age) - 1 : undefined,
      value_max: cheaper && player.value_t ? player.value_t * 0.6 : undefined,
    }).then((d) => { setItems(d.items); setError(null); }).catch((e) => setError(e.message));
  }, [player, sameRole, younger, cheaper]);

  return (
    <section className="card">
      <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>Benzer oyuncular</h2>
        <label className="toggle"><input type="checkbox" checked={sameRole} onChange={(e) => setSameRole(e.target.checked)} /> Aynı rol</label>
        <label className="toggle"><input type="checkbox" checked={younger} onChange={(e) => setYounger(e.target.checked)} /> Daha genç</label>
        <label className="toggle"><input type="checkbox" checked={cheaper} onChange={(e) => setCheaper(e.target.checked)} /> En az %40 daha ucuz</label>
      </div>
      <p className="faint small" style={{ marginTop: -4 }}>
        Oynanan pozisyon dağılımı, 90 dk başına üretim, gol/asist tipi ve süre payına göre profil benzerliği (en az 450 dk oynayanlar).
      </p>
      {error && <div className="error">{error}</div>}
      {!items && !error && <div className="empty">Yükleniyor…</div>}
      {items && items.length === 0 && <div className="empty">Bu filtrelerle benzer oyuncu bulunamadı.</div>}
      {items && items.length > 0 && (
        <div className="sim-list">
          {items.map((s) => (
            <Link key={s.player_id} href={`/oyuncu/${s.player_id}`} className="sim-card">
              <Avatar src={s.image_url} name={s.name} />
              <div className="grow">
                <div className="name">{s.name}</div>
                <div className="faint small">{s.club_name} · {num(s.age)} yaş · {money(s.value_t)}</div>
              </div>
              <span className="score" title="Profil benzerliği">{Math.round(s.similarity ?? 0)}</span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
