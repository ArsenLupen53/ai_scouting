"""Loads the artifacts exported by notebook 03 and answers queries over them (in memory)."""
from __future__ import annotations

import json
import math
import os
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pandas as pd

DATA_DIR = Path(os.environ.get("AI_SCOUTING_DATA", Path(__file__).resolve().parents[1] / "data"))

REQUIRED = ["players.parquet", "history.parquet", "valuations.parquet", "similarity.parquet",
            "meta.json", "metrics.json", "feature_labels.json"]

SUMMARY_COLS = [
    "player_id", "name", "image_url", "age", "role", "role_label", "sub_position", "foot", "country_of_citizenship",
    "club_name", "league", "league_name", "apps", "starts", "minutes", "minutes_share", "goals", "assists", "ga_p90",
    "value_t", "fair_value", "value_12m_pred", "growth_12m_pct", "value_gap", "peak_2y_pred", "potential_score",
    "contract_expiration_date", "low_sample",
]

SORTS = {
    "value": ("value_t", False),
    "potential": ("potential_score", False),
    "growth": ("growth_12m_pct", False),
    "undervalued": ("value_gap", False),
    "fair_value": ("fair_value", False),
    "ga_p90": ("ga_p90", False),
    "minutes": ("minutes", False),
    "age": ("age", True),
    "name": ("name", True),
}


def clean(v):
    """Make pandas/numpy values JSON-safe."""
    if v is None:
        return None
    if isinstance(v, (np.integer,)):
        return int(v)
    if isinstance(v, (np.floating, float)):
        return None if math.isnan(v) or math.isinf(v) else float(v)
    if isinstance(v, (np.bool_,)):
        return bool(v)
    if isinstance(v, pd.Timestamp):
        return None if pd.isna(v) else v.date().isoformat()
    if v is pd.NaT:
        return None
    return v


def row_dict(row: pd.Series, cols=None) -> dict:
    cols = cols or row.index
    return {c: clean(row[c]) for c in cols if c in row.index}


@dataclass
class Store:
    players: pd.DataFrame
    history: pd.DataFrame
    valuations: pd.DataFrame
    vectors: np.ndarray
    vec_index: dict[int, int]
    meta: dict
    metrics: dict
    feature_labels: dict

    @classmethod
    def load(cls, data_dir: Path = DATA_DIR) -> "Store":
        missing = [f for f in REQUIRED if not (data_dir / f).exists()]
        if missing:
            raise FileNotFoundError(
                f"{data_dir} içinde eksik dosyalar: {missing}. Colab'deki 03 notebook'unun ürettiği "
                f"ai_scouting_artifacts.zip dosyasını bu klasöre aç."
            )
        players = pd.read_parquet(data_dir / "players.parquet")
        for c in ("date_of_birth", "contract_expiration_date"):
            if c in players:
                players[c] = pd.to_datetime(players[c], errors="coerce")
        sim = pd.read_parquet(data_dir / "similarity.parquet")
        vectors = sim.drop(columns="player_id").to_numpy(dtype=np.float32)
        return cls(
            players=players.set_index("player_id", drop=False),
            history=pd.read_parquet(data_dir / "history.parquet"),
            valuations=pd.read_parquet(data_dir / "valuations.parquet"),
            vectors=vectors,
            vec_index={int(pid): i for i, pid in enumerate(sim.player_id)},
            meta=json.loads((data_dir / "meta.json").read_text(encoding="utf-8")),
            metrics=json.loads((data_dir / "metrics.json").read_text(encoding="utf-8")),
            feature_labels=json.loads((data_dir / "feature_labels.json").read_text(encoding="utf-8")),
        )

    # ---------- queries ----------
    def filter(self, q=None, league=None, role=None, age_min=None, age_max=None, value_min=None, value_max=None,
               min_minutes=None, exclude_ids=()) -> pd.DataFrame:
        df = self.players
        if q:
            df = df[df.name.str.contains(q, case=False, na=False, regex=False)
                    | df.club_name.str.contains(q, case=False, na=False, regex=False)]
        if league:
            df = df[df.league.isin(league.split(","))]
        if role:
            df = df[df.role.isin(role.split(","))]
        if age_min is not None:
            df = df[df.age >= age_min]
        if age_max is not None:
            df = df[df.age <= age_max]
        if value_min is not None:
            df = df[df.value_t >= value_min]
        if value_max is not None:
            df = df[df.value_t <= value_max]
        if min_minutes is not None:
            df = df[df.minutes >= min_minutes]
        if exclude_ids:
            df = df[~df.player_id.isin(exclude_ids)]
        return df

    def search(self, sort="value", order=None, limit=50, offset=0, **filters) -> dict:
        df = self.filter(**filters)
        col, asc = SORTS.get(sort, SORTS["value"])
        if order in ("asc", "desc"):
            asc = order == "asc"
        df = df.sort_values(col, ascending=asc, na_position="last")
        page = df.iloc[offset: offset + limit]
        return {"total": int(len(df)), "items": [self.summary(r) for _, r in page.iterrows()]}

    def summary(self, row: pd.Series) -> dict:
        return row_dict(row, SUMMARY_COLS)

    def get(self, player_id: int) -> pd.Series | None:
        if player_id not in self.players.index:
            return None
        return self.players.loc[player_id]

    def similar(self, player_id: int, limit=10, same_role=False, **filters) -> list[dict]:
        i = self.vec_index.get(player_id)
        if i is None:
            return []
        scores = self.vectors @ self.vectors[i]
        cand = self.filter(exclude_ids=(player_id,), **filters)
        if same_role:
            cand = cand[cand.role == self.players.at[player_id, "role"]]
        idx = [self.vec_index[p] for p in cand.player_id if p in self.vec_index]
        if not idx:
            return []
        idx = np.array(idx)
        best = idx[np.argsort(-scores[idx])[:limit]]
        pid_by_idx = {v: k for k, v in self.vec_index.items()}
        out = []
        for j in best:
            s = self.summary(self.players.loc[pid_by_idx[int(j)]])
            s["similarity"] = round(float(scores[j]) * 100, 1)
            out.append(s)
        return out

    def player_history(self, player_id: int) -> list[dict]:
        h = self.history[self.history.player_id == player_id].sort_values("season")
        return [row_dict(r) for _, r in h.iterrows()]

    def value_history(self, player_id: int) -> list[dict]:
        v = self.valuations[self.valuations.player_id == player_id].sort_values("date")
        return [{"date": clean(r.date), "value": clean(r.market_value_in_eur)} for r in v.itertuples()]
