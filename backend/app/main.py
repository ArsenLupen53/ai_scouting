"""AI Scouting API. Run: uvicorn app.main:app --reload --port 8000 (from backend/)."""
from __future__ import annotations

import json
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from .report import build_report, drivers
from .store import SORTS, Store, row_dict

store: Store | None = None


@asynccontextmanager
async def lifespan(_: FastAPI):
    global store
    store = Store.load()
    print(f"Veri yüklendi: {len(store.players)} oyuncu, sezon {store.meta['latest_season']}")
    yield


app = FastAPI(title="AI Scouting API", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:3000"], allow_methods=["GET"], allow_headers=["*"])


def _filters(q, league, role, age_min, age_max, value_min, value_max, min_minutes):
    return dict(q=q, league=league, role=role, age_min=age_min, age_max=age_max,
                value_min=value_min, value_max=value_max, min_minutes=min_minutes)


@app.get("/api/meta")
def meta():
    return {**store.meta, "model_metrics": store.metrics, "sorts": list(SORTS)}


@app.get("/api/players")
def players(
    q: Optional[str] = None, league: Optional[str] = None, role: Optional[str] = None,
    age_min: Optional[float] = None, age_max: Optional[float] = None,
    value_min: Optional[float] = None, value_max: Optional[float] = None, min_minutes: Optional[int] = None,
    sort: str = "value", order: Optional[str] = None,
    limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0),
):
    return store.search(sort=sort, order=order, limit=limit, offset=offset,
                        **_filters(q, league, role, age_min, age_max, value_min, value_max, min_minutes))


@app.get("/api/players/{player_id}")
def player(player_id: int):
    p = store.get(player_id)
    if p is None:
        raise HTTPException(404, "Oyuncu bulunamadı")
    labels = store.feature_labels
    names = {"league": store.meta.get("leagues", {}), "role": store.meta.get("roles", {}),
             "foot": {"right": "Sağ", "left": "Sol", "both": "İki ayak"}}
    percentiles = json.loads(p["percentiles"])
    fair = drivers(p.get("fair_value_contrib"), labels, names)
    growth = drivers(p.get("value_12m_contrib"), labels, names)
    potential = drivers(p.get("potential_contrib"), labels, names)
    detail_cols = [c for c in p.index if not c.endswith("_contrib") and c != "percentiles"]
    return {
        "player": row_dict(p, detail_cols),
        "percentiles": percentiles,
        "drivers": {"fair_value": fair, "value_12m": growth, "potential": potential},
        "report": build_report(p, percentiles, fair, growth, potential,
                               {**store.meta, "potential_max_age": store.metrics.get("potential_max_age", 23)}),
        "history": store.player_history(player_id),
        "valuations": store.value_history(player_id),
    }


@app.get("/api/players/{player_id}/similar")
def similar(
    player_id: int, limit: int = Query(10, ge=1, le=50), same_role: bool = False,
    league: Optional[str] = None, age_max: Optional[float] = None, value_max: Optional[float] = None,
    min_minutes: Optional[int] = 450,
):
    if store.get(player_id) is None:
        raise HTTPException(404, "Oyuncu bulunamadı")
    return {"items": store.similar(player_id, limit=limit, same_role=same_role, league=league, age_max=age_max,
                                   value_max=value_max, min_minutes=min_minutes)}
