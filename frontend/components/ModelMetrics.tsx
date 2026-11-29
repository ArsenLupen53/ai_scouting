import type { Meta, ModelResult } from "@/lib/api";
import { num, pct, seasonLabel } from "@/lib/format";

const MODELS: { key: "fair_value" | "value_12m" | "potential"; title: string; what: string; baseline: string }[] = [
  { key: "fair_value", title: "Adil değer", what: "Sadece saha verisiyle güncel piyasa değeri", baseline: "lig+rol medyanı" },
  { key: "value_12m", title: "12 ay değer", what: "1 yıl sonraki piyasa değeri", baseline: "değer aynı kalır" },
  { key: "potential", title: "Potansiyel", what: "23 yaş altı için sonraki 2 yılın zirve değeri", baseline: "bugünkü değer" },
];

function Row({ label, model, base, better }: { label: string; model: string; base?: string; better?: boolean }) {
  return (
    <tr>
      <td className="muted" style={{ padding: "4px 0", border: 0 }}>{label}</td>
      <td className="right num" style={{ padding: "4px 0", border: 0, fontWeight: 600 }}>{model}</td>
      <td className={`right num small ${better === undefined ? "faint" : better ? "delta-pos" : "delta-neg"}`} style={{ padding: "4px 0 4px 8px", border: 0 }}>
        {base ?? ""}
      </td>
    </tr>
  );
}

export default function ModelMetrics({ meta }: { meta: Meta }) {
  return (
    <section style={{ marginTop: 32 }}>
      <h2>Modellerin test başarısı</h2>
      <p className="muted small" style={{ marginTop: -6 }}>
        Modeller eski sezonlarla eğitildi ve hiç görmedikleri son sezonlarda test edildi. Sağdaki küçük değer, basit bir tahmin kuralının
        (baz çizgi) skorudur. Model eğitim zamanı: {meta.model_metrics.trained_at}.
      </p>
      <div className="metrics-grid">
        {MODELS.map((m) => {
          const r: ModelResult = meta.model_metrics[m.key];
          const b = r.baseline;
          return (
            <div key={m.key} className="card">
              <div style={{ fontWeight: 600 }}>{m.title}</div>
              <div className="faint small" style={{ marginBottom: 8 }}>{m.what}</div>
              <table>
                <tbody>
                  <Row label="Medyan hata" model={pct(r.model.median_ape)} base={b ? `baz ${pct(b.median_ape)}` : undefined}
                    better={b ? r.model.median_ape < b.median_ape : undefined} />
                  <Row label="Sıralama korelasyonu" model={num(r.model.spearman, 2)} base={b ? `baz ${num(b.spearman, 2)}` : undefined}
                    better={b ? r.model.spearman > b.spearman : undefined} />
                  <Row label="Test örneği" model={num(r.model.n)} />
                </tbody>
              </table>
              <div className="faint small" style={{ marginTop: 8 }}>
                Test: {r.test_seasons.map(seasonLabel).join(", ")} · baz: {m.baseline}
              </div>
              <div className="small" style={{ marginTop: 8 }}>
                <span className="faint">En etkili özellikler: </span>
                {r.top_features.slice(0, 4).map((f) => f[0]).join(", ")}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
