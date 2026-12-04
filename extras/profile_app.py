"""The core API plus one endpoint: typed-in observer values saved to the same profile store. core/ is not changed.

  uvicorn extras.profile_app:app --port 8000      (instead of core.server:app)

POST /profiles/manual {kind, severity, k, channels?} -> a complete profile, usable as observer_id "profile:<id>".
channels = optional intensity of the OTHER two cone types; each must be below `severity`. They are stored, but
core.profiles.profile_observer keeps only the strongest channel, so they do not change the correction.
The values are stored as entered: no test was taken, so there is no uncertainty (lo = hi = mean, width null)."""
from __future__ import annotations
from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel, ConfigDict, Field, model_validator

from core.profiles import KINDS, profile_observer
from core.server import NOTE, create_app

CONFIG = {"source": "manual"}


class Channels(BaseModel):
    model_config = ConfigDict(extra="forbid")
    protan: float | None = Field(None, ge=0, le=1)
    deutan: float | None = Field(None, ge=0, le=1)
    tritan: float | None = Field(None, ge=0, le=1)


class ManualProfile(BaseModel):
    model_config = ConfigDict(extra="forbid")
    kind: Literal["protan", "deutan", "tritan"]
    severity: float = Field(ge=0, le=1)
    k: float = Field(1.0, ge=0.5, le=3.0, description="threshold scale: 1 typical, higher needs bigger differences")
    channels: Channels | None = None

    @model_validator(mode="after")
    def _strongest_is_kind(self):
        for name, v in (self.channels.model_dump() if self.channels else {}).items():
            if v is None:
                continue
            if name == self.kind:
                raise ValueError(f"channels.{name}: the intensity of the chosen type is `severity`")
            if v and v >= self.severity:
                raise ValueError(f"channels.{name} must be below severity: the chosen type is the strongest channel")
        return self


def manual_summary(m: ManualProfile) -> dict:
    other = m.channels.model_dump() if m.channels else {}
    values = {f"e_{k}": m.severity if k == m.kind else (other.get(k) or 0.0) for k in KINDS}
    values.update(severity=m.severity, k=m.k, s_L=1.0, s_C=1.0)
    return dict(source="manual", n_trials=0, width=None, dominant=m.kind,
                effective_severity=[values[f"e_{k}"] for k in KINDS], type_probs={},
                params={name: {"mean": v, "lo": v, "hi": v} for name, v in values.items()})


def typed_kind(summary: dict, derived: str) -> str:
    """manual profiles store the typed kind as `dominant`; calibrated ones keep core's argmax"""
    return summary.get("dominant", derived) if summary.get("source") == "manual" else derived


def add_manual_profiles(app: FastAPI) -> FastAPI:
    @app.post("/profiles/manual", status_code=201)
    def post_manual(m: ManualProfile):
        store, summary = app.state.profiles, manual_summary(m)
        pid = store.create(dict(CONFIG), {}, summary)
        store.finish(pid, summary, {})
        observer = profile_observer(pid, summary)
        return {"id": pid, "observer_id": observer.id, "kind": typed_kind(summary, observer.kind),
                "severity": observer.severity, "summary": summary, "note": NOTE}

    # core's argmax over the stored channels picks protan when all are 0 (severity 0): the typed kind is lost.
    # core/ is frozen, so GET /profiles is wrapped here: a manual profile reports the kind that was typed.
    listing = next(r for r in app.router.routes if getattr(r, "path", None) == "/profiles" and "GET" in getattr(r, "methods", ()))
    core_list = listing.endpoint

    def list_profiles():
        rows = core_list()
        sums = {p["id"]: p["summary"] for p in app.state.profiles.list_complete()}
        return [{**r, "kind": typed_kind(sums.get(r["id"], {}), r["kind"])} for r in rows]

    app.router.routes.remove(listing)
    app.add_api_route("/profiles", list_profiles, methods=["GET"])
    return app


def create(**kw) -> FastAPI:
    return add_manual_profiles(create_app(**kw))


app = create()
