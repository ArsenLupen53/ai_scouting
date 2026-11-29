export function money(v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  if (v >= 1e6) {
    const m = v / 1e6;
    return `${m < 10 ? m.toLocaleString("tr-TR", { maximumFractionDigits: 1 }) : Math.round(m)} M€`;
  }
  return `${Math.round(v / 1e3)} bin €`;
}

export function pct(v: number | null | undefined, signed = false): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  const n = Math.round(v * 100);
  const sign = signed && n > 0 ? "+" : n < 0 ? "−" : "";
  return `${sign}%${Math.abs(n)}`;
}

export function num(v: number | null | undefined, digits = 0): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  return v.toLocaleString("tr-TR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function seasonLabel(s: number): string {
  return `${s}/${String(s + 1).slice(2)}`;
}

export function initials(name: string): string {
  return name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
}

/** Render **bold** markers from the backend report as <strong>. */
export function boldParts(text: string): { text: string; bold: boolean }[] {
  return text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((t) =>
    t.startsWith("**") ? { text: t.slice(2, -2), bold: true } : { text: t, bold: false });
}
