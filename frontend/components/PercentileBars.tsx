import type { Percentile } from "@/lib/api";
import { num } from "@/lib/format";

function displayValue(m: Percentile) {
  if (m.value === null) return "—";
  if (m.key.endsWith("_share")) return `%${Math.round(m.value * 100)}`;
  if (m.key === "height_in_cm") return `${Math.round(m.value)} cm`;
  if (m.key === "euro_minutes") return `${num(m.value)} dk`;
  return num(m.value, 2);
}

export default function PercentileBars({ items, roleLabel, poolMin }: { items: Percentile[]; roleLabel: string; poolMin: number }) {
  return (
    <div>
      <p className="faint small" style={{ marginTop: -6 }}>
        {roleLabel} rolündeki, en az {poolMin} dk oynamış oyuncularla kıyas (0–100). Çizgi = ortalama.
      </p>
      {items.map((m) => (
        <div key={m.key} className="pbar" title={`${m.label}: ${displayValue(m)}${m.higher_is_better ? "" : " (düşük olan daha iyi)"}`}>
          <span className="lab">
            {m.label} <span className="faint small">{displayValue(m)}</span>
          </span>
          <span className="track" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={m.pct ?? undefined} aria-label={m.label}>
            {m.pct !== null && <span className="fill" style={{ width: `${Math.max(m.pct, 1.5)}%` }} />}
            <span className="mid" />
          </span>
          <span className="right num" style={{ fontWeight: 600 }}>{m.pct === null ? "—" : Math.round(m.pct)}</span>
        </div>
      ))}
    </div>
  );
}
