from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .calculators import (
    compute_cfr_level,
    compute_frequency_level,
    compute_lead_time_level,
    compute_ttr_level,
)
from .mock_data import MOCK_BASE, get_live_mock, generate_history
from .schemas import DoraMetricResponse, DoraHistoryPoint, TeamResponse

app = FastAPI(
    title="DORA Metrics API",
    description="Deployment Frequency, Lead Time, Change Failure Rate, Time to Restore",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok", "timestamp": datetime.now(timezone.utc).isoformat()}


@app.get("/teams", response_model=list[TeamResponse])
def get_teams():
    return [
        {"team": team, "region": data["region"]}
        for team, data in MOCK_BASE.items()
    ]


@app.get("/dora", response_model=list[DoraMetricResponse])
def get_all_dora():
    """Return DORA metrics for all teams."""
    now = datetime.now(timezone.utc).isoformat()
    results = []
    for team_name in MOCK_BASE:
        data = get_live_mock(team_name)
        results.append(DoraMetricResponse(
            team=team_name,
            region=data["region"],
            deployment_frequency_per_day=data["deployment_frequency_per_day"],
            deployment_frequency_level=compute_frequency_level(data["deployment_frequency_per_day"]),
            lead_time_in_hours=data["lead_time_in_hours"],
            lead_time_level=compute_lead_time_level(data["lead_time_in_hours"]),
            change_failure_rate_percent=data["change_failure_rate_percent"],
            change_failure_rate_level=compute_cfr_level(data["change_failure_rate_percent"]),
            time_to_restore_in_minutes=data["time_to_restore_in_minutes"],
            time_to_restore_level=compute_ttr_level(data["time_to_restore_in_minutes"]),
            measured_at=now,
        ))
    return results


@app.get("/dora/{team}/history", response_model=list[DoraHistoryPoint])
def get_dora_history(team: str, days: int = 30):
    """Return N-day mock history for a team."""
    if team not in MOCK_BASE:
        raise HTTPException(status_code=404, detail=f"Team '{team}' not found")
    clamped = max(1, min(days, 365))
    return generate_history(team, clamped)


@app.get("/dora/{team}", response_model=DoraMetricResponse)
def get_dora_by_team(team: str):
    if team not in MOCK_BASE:
        raise HTTPException(status_code=404, detail=f"Team '{team}' not found")

    data = get_live_mock(team)
    return DoraMetricResponse(
        team=team,
        region=data["region"],
        deployment_frequency_per_day=data["deployment_frequency_per_day"],
        deployment_frequency_level=compute_frequency_level(data["deployment_frequency_per_day"]),
        lead_time_in_hours=data["lead_time_in_hours"],
        lead_time_level=compute_lead_time_level(data["lead_time_in_hours"]),
        change_failure_rate_percent=data["change_failure_rate_percent"],
        change_failure_rate_level=compute_cfr_level(data["change_failure_rate_percent"]),
        time_to_restore_in_minutes=data["time_to_restore_in_minutes"],
        time_to_restore_level=compute_ttr_level(data["time_to_restore_in_minutes"]),
        measured_at=datetime.now(timezone.utc).isoformat(),
    )


@app.get("/dora/{team}/deployment-frequency")
def get_deployment_frequency(team: str):
    if team not in MOCK_BASE:
        raise HTTPException(status_code=404, detail=f"Team '{team}' not found")

    data = get_live_mock(team)
    return {
        "team": team,
        "value": data["deployment_frequency_per_day"],
        "unit": "deployments_per_day",
        "level": compute_frequency_level(data["deployment_frequency_per_day"]),
        "measured_at": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/dora/{team}/lead-time")
def get_lead_time(team: str):
    if team not in MOCK_BASE:
        raise HTTPException(status_code=404, detail=f"Team '{team}' not found")

    data = get_live_mock(team)
    return {
        "team": team,
        "value": data["lead_time_in_hours"],
        "unit": "hours",
        "level": compute_lead_time_level(data["lead_time_in_hours"]),
        "measured_at": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/dora/{team}/change-failure-rate")
def get_change_failure_rate(team: str):
    if team not in MOCK_BASE:
        raise HTTPException(status_code=404, detail=f"Team '{team}' not found")

    data = get_live_mock(team)
    return {
        "team": team,
        "value": data["change_failure_rate_percent"],
        "unit": "percent",
        "level": compute_cfr_level(data["change_failure_rate_percent"]),
        "measured_at": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/dora/{team}/time-to-restore")
def get_time_to_restore(team: str):
    if team not in MOCK_BASE:
        raise HTTPException(status_code=404, detail=f"Team '{team}' not found")

    data = get_live_mock(team)
    return {
        "team": team,
        "value": data["time_to_restore_in_minutes"],
        "unit": "minutes",
        "level": compute_ttr_level(data["time_to_restore_in_minutes"]),
        "measured_at": datetime.now(timezone.utc).isoformat(),
    }
