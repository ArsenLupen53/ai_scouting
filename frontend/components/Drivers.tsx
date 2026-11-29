import type { Driver } from "@/lib/api";
import { pct } from "@/lib/format";

/** Diverging bars: how much each feature pushed the model's prediction up or down. */
export default function Drivers({ items }: { items: Driver[] }) {
  if (!items.length) return <p className="faint small">Bu oyuncu için tahmin yok.</p>;
  const max = Math.max(...items.map((d) => Math.abs(d.effect)), 0.05);
  return (
    <div>
      {items.map((d) => {
        const w = (Math.abs(d.effect) / max) * 50;
        const up = d.effect >= 0;
        return (
          <div key={d.feature} className="driver" title={`${d.label} = ${d.value} → tahmini ${pct(d.effect, true)} etkiliyor`}>
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {d.label} <span className="faint small">{d.value}</span>
            </span>
            <span className="bar-area" aria-hidden>
              <span className="axis" />
              <span className={`bar ${up ? "up" : "down"}`} style={up ? { left: "50%", width: `${w}%` } : { right: "50%", width: `${w}%` }} />
            </span>
            <span className={`right num small ${up ? "delta-pos" : "delta-neg"}`}>{up ? "▲" : "▼"} {pct(Math.abs(d.effect))}</span>
          </div>
        );
      })}
    </div>
  );
}
