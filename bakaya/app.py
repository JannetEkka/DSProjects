"""One-page app: shows the last run, re-runs the agent, records Rekha's approvals."""

from __future__ import annotations

import json
from datetime import datetime
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from .agent import PILE, ROOT, Bakaya

RESULTS = ROOT / "results"
RUN = RESULTS / "run.json"
APPROVALS = RESULTS / "approvals.jsonl"
STATIC = Path(__file__).resolve().parent / "static"

app = FastAPI(title="Bakaya")
app.mount("/static", StaticFiles(directory=STATIC), name="static")


@app.get("/")
def index() -> FileResponse:
    return FileResponse(STATIC / "index.html")


@app.get("/api/run")
def last_run() -> JSONResponse:
    if not RUN.exists():
        raise HTTPException(404, "No run yet. POST /api/run first.")
    return JSONResponse(json.loads(RUN.read_text(encoding="utf-8")))


@app.post("/api/run")
def run_again() -> JSONResponse:
    out = Bakaya().run()
    RESULTS.mkdir(exist_ok=True)
    RUN.write_text(json.dumps(out, ensure_ascii=False, indent=2, default=str), encoding="utf-8")
    return JSONResponse(out)


@app.get("/pile/{name}")
def pile_file(name: str) -> FileResponse:
    path = (PILE / name).resolve()
    if path.parent != PILE.resolve() or not path.exists():
        raise HTTPException(404)
    return FileResponse(path)


class Approval(BaseModel):
    case_id: str
    approved: bool
    note: str = ""


@app.post("/api/approve")
def approve(a: Approval) -> dict:
    """Nothing that commits money goes out until Rekha approves it here. Every answer is logged."""
    RESULTS.mkdir(exist_ok=True)
    row = {"at": datetime.now().isoformat(timespec="seconds"), **a.model_dump()}
    with open(APPROVALS, "a", encoding="utf-8") as f:
        f.write(json.dumps(row, ensure_ascii=False) + "\n")
    return row
