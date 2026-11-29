"""Template-based Turkish scout report built from model outputs (no LLM / external API)."""
from __future__ import annotations

import json
import math

import pandas as pd

POS_NAMES = {
    "GK": "kaleci", "CB": "stoper", "LB": "sol bek", "RB": "sağ bek", "DM": "ön libero", "CM": "merkez orta saha",
    "AM": "on numara", "LM": "sol orta saha", "RM": "sağ orta saha", "LW": "sol kanat", "RW": "sağ kanat",
    "CF": "santrfor", "SS": "gizli forvet",
}
FOOT = {"right": "sağ ayaklı", "left": "sol ayaklı", "both": "iki ayağını da kullanan"}

STRONG, WEAK = 80, 30          # yüzdelik eşikleri
GAP_THRESHOLD = math.log(1.4)  # adil değer piyasanın %40 üstü/altı ise anlamlı


def money(v) -> str:
    if v is None or (isinstance(v, float) and math.isnan(v)):
        return "—"
    if v >= 1e6:
        m = v / 1e6
        return (f"{m:.1f}".rstrip("0").rstrip(".").replace(".", ",") + " M€") if m < 10 else f"{m:.0f} M€"
    return f"{v / 1e3:.0f} bin €"


def pct(v, signed=False) -> str:
    s = f"{v * 100:+.0f}" if signed else f"{v * 100:.0f}"
    return f"%{s}" if not s.startswith(("+", "-")) else f"{s[0]}%{s[1:]}"


def _isnum(v) -> bool:
    return v is not None and not (isinstance(v, float) and math.isnan(v))


def format_feature_value(feat: str, v):
    if v is None:
        return "—"
    if isinstance(v, str):
        return v
    if feat.startswith("log_"):
        return money(math.exp(v))
    if feat in ("value_growth_1y", "value_vs_peak"):
        return pct(math.exp(v) - 1, signed=True)
    if feat.startswith("pos_") or feat.endswith("_share") or feat in ("team_rank_pct",):
        return pct(v)
    if feat.endswith("_delta"):
        return f"{v:+.2f}".replace(".", ",")
    if feat.endswith("_p90") or feat in ("team_ppg", "team_gd_pg", "prev_team_ppg"):
        return f"{v:.2f}".replace(".", ",")
    if feat == "age":
        return f"{v:.1f}".replace(".", ",")
    if feat == "height_in_cm":
        return f"{v:.0f} cm"
    return f"{v:,.0f}".replace(",", ".")


def drivers(contrib_json, labels: dict, value_names: dict | None = None) -> list[dict]:
    """Model katkılarını okunur hale getirir. effect: tahmini yaklaşık yüzde kaç değiştirdiği.
    value_names: kategorik kodların görünen adları, ör. {"league": {"TR1": "Süper Lig"}}."""
    if not isinstance(contrib_json, str):
        return []
    value_names = value_names or {}
    out = []
    for feat, c, val in json.loads(contrib_json):
        shown = value_names.get(feat, {}).get(val, val) if isinstance(val, str) else val
        out.append({"feature": feat, "label": labels.get(feat, feat), "value": format_feature_value(feat, shown),
                    "effect": round(math.exp(c) - 1, 4)})
    return out


def _lower(label: str) -> str:
    """Cümle içi küçük harf: Türkçe İ/I kuralına uyar, 'CM', 'G+A' gibi kısaltmalara dokunmaz."""
    words = label.split(" ")
    out = []
    for w in words:
        if len(w) > 1 and sum(c.isupper() for c in w) > 1:
            out.append(w)  # kısaltma
        else:
            out.append(w.replace("İ", "i").replace("I", "ı").lower())
    return " ".join(out)


def _join(items: list[str]) -> str:
    if len(items) <= 1:
        return "".join(items)
    return ", ".join(items[:-1]) + " ve " + items[-1]


def build_report(p: pd.Series, percentiles: list[dict], fair: list[dict], growth: list[dict], potential: list[dict],
                 meta: dict) -> dict:
    season = int(meta["latest_season"])
    season_label = f"{season}/{str(season + 1)[2:]}"
    sections = []
    tags = []

    # --- Özet ---
    age = p.get("age")
    first = (f"{p['name']}, {age:.0f} yaşında, {p['club_name']} ({p['league_name']}) forması giyen "
             f"{FOOT.get(p.get('foot'), '')} {_lower(str(p.get('role_label') or ''))}.").replace("  ", " ")
    second = (f"{season_label} sezonunda {int(p['apps'])} lig maçında {int(p['minutes'])} dakika oynadı "
              f"(süre payı {pct(p['minutes_share'])}), {int(p['goals'])} gol ve {int(p['assists'])} asist üretti.")
    sections.append({"title": "Özet", "paragraphs": [first, second]})

    # --- Oyun profili ---
    prof = []
    pos = sorted(((k[4:], p[k]) for k in p.index if k.startswith("pos_") and _isnum(p[k]) and p[k] > 0.1),
                 key=lambda x: -x[1])
    if pos:
        prof.append("Sahada " + _join([f"{POS_NAMES.get(k, k)} ({pct(v)})" for k, v in pos[:3]]) + " olarak görev aldı.")
    goals = p.get("goals") or 0
    if goals >= 3:
        kinds = [(p.get("g_left", 0), "sol ayak"), (p.get("g_right", 0), "sağ ayak"), (p.get("g_header", 0), "kafa"),
                 (p.get("g_penalty", 0), "penaltı")]
        parts = [f"{int(n)} {k}" for n, k in kinds if n and n > 0]
        if parts:
            prof.append(f"Gol dağılımı: {_join(parts)}.")
        if (p.get("g_header", 0) or 0) / goals >= 0.3:
            prof.append("Hava topunda belirgin şekilde etkili, gollerinin önemli kısmı kafayla.")
    assists = p.get("assists") or 0
    if assists >= 3:
        kinds = [(p.get("a_cross", 0), "orta"), (p.get("a_pass", 0), "pas"), (p.get("a_corner", 0), "korner"),
                 (p.get("a_freekick", 0), "serbest vuruş")]
        parts = [f"{int(n)} {k}" for n, k in kinds if n and n > 0]
        if parts:
            prof.append(f"Asistlerinin kaynağı: {_join(parts)}.")
    if _isnum(p.get("captain_share")) and p["captain_share"] >= 0.5:
        prof.append(f"Takımın kaptanlarından: ilk 11'de başladığı maçlarda kaptanlık oranı {pct(p['captain_share'])}.")
    if _isnum(p.get("euro_minutes")) and p["euro_minutes"] >= 300:
        prof.append(f"Avrupa kupalarında {int(p['euro_minutes'])} dakika tecrübe kazandı.")
    if prof:
        sections.append({"title": "Oyun profili", "paragraphs": prof})

    # --- Güçlü / zayıf yönler ---
    valid = [m for m in percentiles if m.get("pct") is not None]
    strong = sorted([m for m in valid if m["pct"] >= STRONG], key=lambda m: -m["pct"])
    weak = sorted([m for m in valid if m["pct"] <= WEAK], key=lambda m: m["pct"])
    n_leagues = len(meta.get("leagues", {})) or 1
    pool = (f"Karşılaştırma havuzu: veri setindeki {n_leagues} ligde en az {meta.get('pool_min_minutes', 900)} dakika oynamış "
            f"{_lower(str(p.get('role_label') or ''))} oyuncular ({int(p.get('pool_size') or 0)} kişi).")
    if strong:
        sections.append({"title": "Güçlü yönler", "paragraphs": [pool], "bullets": [
            f"{m['label']}: üst %{max(1, round(100 - m['pct']))} dilimde" for m in strong[:5]]})
    if weak:
        sections.append({"title": "Gelişim alanları", "bullets": [
            f"{m['label']}: rolünde alt %{max(1, round(m['pct']))} dilimde" for m in weak[:4]]})

    # --- Değer ---
    val = []
    v, fv = p.get("value_t"), p.get("fair_value")
    if _isnum(v) and _isnum(fv):
        gap = p.get("value_gap")
        if gap is not None and gap > GAP_THRESHOLD:
            val.append(f"Güncel piyasa değeri {money(v)}; performans modeli {money(fv)} biçiyor. "
                       f"Sahadaki katkısına göre **değerinin altında** görünüyor.")
            tags.append("Değerinin altında")
        elif gap is not None and gap < -GAP_THRESHOLD:
            val.append(f"Güncel piyasa değeri {money(v)}; performans modeli {money(fv)} biçiyor. "
                       f"Fiyatı sezon performansının üzerinde; yaş, potansiyel ya da isim primi içeriyor olabilir.")
        else:
            val.append(f"Güncel piyasa değeri {money(v)}, performans modelinin tahminiyle ({money(fv)}) uyumlu.")
    if _isnum(p.get("value_12m_pred")):
        g = p["growth_12m_pct"]
        val.append(f"12 ay sonrası için model tahmini: {money(p['value_12m_pred'])} ({pct(g, signed=True)}).")
        ups = [_lower(d["label"]) for d in growth if d["effect"] > 0.02][:3]
        downs = [_lower(d["label"]) for d in growth if d["effect"] < -0.02][:3]
        if ups:
            val.append("Tahmini yukarı çeken etkenler: " + _join(ups) + ".")
        if downs:
            val.append("Aşağı çeken etkenler: " + _join(downs) + ".")
        if g >= 0.25:
            tags.append("Değeri yükselecek")
        elif g <= -0.2:
            tags.append("Değer kaybı riski")
    if val:
        sections.append({"title": "Değer değerlendirmesi", "paragraphs": val})

    # --- Potansiyel ---
    if _isnum(p.get("potential_score")):
        s = p["potential_score"]
        txt = [f"Potansiyel skoru **{s:.0f}/100** ({int(meta.get('potential_max_age', 23))} yaş altı oyuncular içinde, {len(meta.get('leagues', {}))} lig). "
               f"Önümüzdeki 2 yıl için beklenen zirve değer: {money(p['peak_2y_pred'])}."]
        ups = [_lower(d["label"]) for d in potential if d["effect"] > 0.02][:3]
        if ups:
            txt.append("Potansiyeli besleyen etkenler: " + _join(ups) + ".")
        sections.append({"title": "Potansiyel", "paragraphs": txt})
        if s >= 90:
            tags.append("Yüksek potansiyel")

    # --- Riskler ---
    risks = []
    if p.get("low_sample"):
        risks.append(f"Bu sezon sadece {int(p['minutes'])} dakika oynadı; istatistikler küçük örneklemden geliyor.")
    if _isnum(p.get("injury_off")) and p["injury_off"] >= 2:
        risks.append(f"Sezon içinde {int(p['injury_off'])} kez sakatlık nedeniyle oyundan çıktı.")
    red = (p.get("red") or 0) + (p.get("second_yellow") or 0)
    if red >= 2:
        risks.append(f"{int(red)} kez kırmızı kart gördü; disiplin riski.")
    if _isnum(age) and age >= 30:
        risks.append("30 yaş üstü: değer kaybı ve uzun sözleşme riski yüksek.")
    ce = p.get("contract_expiration_date")
    if ce is not None and not pd.isna(ce):
        months = (pd.Timestamp(ce) - pd.Timestamp(meta["data_end"])).days / 30.4
        if months <= 12:
            risks.append(f"Sözleşmesi {pd.Timestamp(ce).strftime('%m/%Y')} tarihinde bitiyor; pazarlıkta avantaj.")
            tags.append("Sözleşmesi bitiyor")
    if risks:
        sections.append({"title": "Riskler ve notlar", "bullets": risks})

    # --- Sonuç ---
    avg = sum(m["pct"] for m in valid) / len(valid) if valid else None
    if avg is not None and avg >= 70 and not p.get("low_sample"):
        tags.insert(0, "Kanıtlanmış performans")
    verdict = _verdict(tags, avg, p)
    sections.append({"title": "Sonuç", "paragraphs": [verdict]})
    return {"tags": tags, "sections": sections, "profile_score": None if avg is None else round(avg, 1)}


def _verdict(tags, avg, p) -> str:
    if "Değerinin altında" in tags and (avg or 0) >= 55:
        return "Fiyat/performans açısından güçlü bir fırsat. Canlı izleme ve detaylı video analizi önerilir."
    if "Yüksek potansiyel" in tags:
        return "Gelişim eğrisi çok güçlü. Değeri hızla artabileceği için erken hamle avantaj sağlar."
    if "Kanıtlanmış performans" in tags:
        return "Rolünde istikrarlı ve üst seviye bir oyuncu. Kısa vadede takıma doğrudan katkı verir."
    if p.get("low_sample"):
        return "Veri sınırlı. Karar vermeden önce daha fazla maç izlenmeli."
    if (avg or 0) >= 50:
        return "Rolünün ortalamasının üzerinde bir profil. Takım ihtiyacına göre değerlendirilebilir."
    return "Şu an için ilk tercih profil değil. Gelişimi takip listesinde izlenebilir."
