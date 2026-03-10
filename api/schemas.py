from pydantic import BaseModel
from typing import Literal

DoraLevel = Literal["Elite", "High", "Medium", "Low"]
DoraRegion = Literal["EMEA", "AMERICAS", "APAC"]


class DoraMetricResponse(BaseModel):
    team: str
    region: DoraRegion
    deployment_frequency_per_day: float
    deployment_frequency_level: DoraLevel
    lead_time_in_hours: float
    lead_time_level: DoraLevel
    change_failure_rate_percent: float
    change_failure_rate_level: DoraLevel
    time_to_restore_in_minutes: float
    time_to_restore_level: DoraLevel
    measured_at: str  # UTC ISO 8601


class TeamResponse(BaseModel):
    team: str
    region: DoraRegion


class DoraHistoryPoint(BaseModel):
    date: str
    deployment_frequency_per_day: float
    lead_time_in_hours: float
    change_failure_rate_percent: float
    time_to_restore_in_minutes: float
