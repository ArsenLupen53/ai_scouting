"use client";

import { useMemo, useRef, useState } from "react";
import { money } from "@/lib/format";

type Point = { date: string; value: number };

const W = 560, H = 220, M = { top: 16, right: 16, bottom: 26, left: 56 };

/** Single-series market value history with an optional dashed model forecast and a crosshair tooltip. */
export default function ValueChart({ points, forecast }: { points: Point[]; forecast?: Point | null }) {
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const data = useMemo(() => points.map((p) => ({ t: new Date(p.date).getTime(), v: p.value, date: p.date })), [points]);
  const fc = forecast ? { t: new Date(forecast.date).getTime(), v: forecast.value } : null;

  if (data.length < 2) return <p className="faint small">Yeterli değer geçmişi yok.</p>;

  const t0 = data[0].t, t1 = Math.max(data[data.length - 1].t, fc?.t ?? 0);
  const vMax = Math.max(...data.map((d) => d.v), fc?.v ?? 0) * 1.08;
  const x = (t: number) => M.left + ((t - t0) / (t1 - t0)) * (W - M.left - M.right);
  const y = (v: number) => H - M.bottom - (v / vMax) * (H - M.top - M.bottom);

  const step = niceStep(vMax / 4);
  const yTicks = Array.from({ length: Math.floor(vMax / step) + 1 }, (_, i) => i * step);
  const y0 = new Date(t0).getFullYear(), y1 = new Date(t1).getFullYear();
  const yearStep = Math.max(1, Math.ceil((y1 - y0) / 6));
  const xTicks: number[] = [];
  for (let yr = y0 + 1; yr <= y1; yr += yearStep) xTicks.push(new Date(`${yr}-01-01`).getTime());

  const path = data.map((d, i) => `${i ? "L" : "M"}${x(d.t).toFixed(1)},${y(d.v).toFixed(1)}`).join("");
  const last = data[data.length - 1];

  const onMove = (e: React.MouseEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    let best = 0;
    data.forEach((d, i) => { if (Math.abs(x(d.t) - px) < Math.abs(x(data[best].t) - px)) best = i; });
    setHover(best);
  };

  const h = hover !== null ? data[hover] : null;

  return (
    <div className="chart-wrap">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Piyasa değeri geçmişi"
        onMouseMove={onMove} onMouseLeave={() => setHover(null)} style={{ display: "block", overflow: "visible" }}>
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={M.left} x2={W - M.right} y1={y(v)} y2={y(v)} stroke="var(--grid)" />
            <text x={M.left - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--text-3)">{v === 0 ? "0" : money(v)}</text>
          </g>
        ))}
        {xTicks.map((t) => (
          <text key={t} x={x(t)} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--text-3)">{new Date(t).getFullYear()}</text>
        ))}
        <path d={path} fill="none" stroke="var(--series-1)" strokeWidth={2} strokeLinejoin="round" />
        {fc && (
          <>
            <line x1={x(last.t)} y1={y(last.v)} x2={x(fc.t)} y2={y(fc.v)} stroke="var(--series-1)" strokeWidth={2} strokeDasharray="4 4" />
            <circle cx={x(fc.t)} cy={y(fc.v)} r={4} fill="var(--surface)" stroke="var(--series-1)" strokeWidth={2} />
            <text x={x(fc.t)} y={fc.v < last.v ? y(fc.v) + 20 : y(fc.v) - 10} textAnchor="end" fontSize="11" fill="var(--text-2)">Tahmin {money(fc.v)}</text>
          </>
        )}
        <circle cx={x(last.t)} cy={y(last.v)} r={4} fill="var(--series-1)" stroke="var(--surface)" strokeWidth={2} />
        {h && (
          <>
            <line x1={x(h.t)} x2={x(h.t)} y1={M.top} y2={H - M.bottom} stroke="var(--text-3)" strokeDasharray="2 3" />
            <circle cx={x(h.t)} cy={y(h.v)} r={5} fill="var(--series-1)" stroke="var(--surface)" strokeWidth={2} />
          </>
        )}
      </svg>
      {h && (
        <div className="chart-tip" style={{ left: `${(x(h.t) / W) * 100}%`, top: `${(y(h.v) / H) * 100 - 4}%` }}>
          <strong>{money(h.v)}</strong> <span className="faint">· {new Date(h.t).toLocaleDateString("tr-TR", { month: "short", year: "numeric" })}</span>
        </div>
      )}
    </div>
  );
}

function niceStep(raw: number) {
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / p;
  return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * p;
}
