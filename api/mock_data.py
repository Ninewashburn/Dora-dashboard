import random

MOCK_BASE: dict[str, dict] = {
    "DOTI-Paris": {
        "region": "EMEA",
        "deployment_frequency_per_day": 42.0,
        "lead_time_in_hours": 0.8,
        "change_failure_rate_percent": 2.5,
        "time_to_restore_in_minutes": 45.0,
    },
    "DOTI-Chennai": {
        "region": "APAC",
        "deployment_frequency_per_day": 5.0,
        "lead_time_in_hours": 18.0,
        "change_failure_rate_percent": 8.0,
        "time_to_restore_in_minutes": 360.0,
    },
    "DOTI-Tokyo": {
        "region": "APAC",
        "deployment_frequency_per_day": 3.0,
        "lead_time_in_hours": 100.0,
        "change_failure_rate_percent": 12.0,
        "time_to_restore_in_minutes": 5000.0,
    },
    "DOTI-Atlanta": {
        "region": "AMERICAS",
        "deployment_frequency_per_day": 0.5,
        "lead_time_in_hours": 720.0,
        "change_failure_rate_percent": 20.0,
        "time_to_restore_in_minutes": 4320.0,
    },
}


def simulate_value(base: float, variation: float = 0.1) -> float:
    """Add +-10% random noise to simulate live data."""
    noise = random.uniform(-variation, variation)
    return round(base * (1 + noise), 2)


def generate_history(team: str, days: int = 30) -> list[dict]:
    """Generate mock historical data for the last N days."""
    from datetime import datetime, timedelta, timezone

    base = MOCK_BASE[team]
    today = datetime.now(timezone.utc).date()
    history = []
    for i in range(days, 0, -1):
        date = today - timedelta(days=i)
        history.append({
            "date": date.isoformat(),
            "deployment_frequency_per_day": simulate_value(base["deployment_frequency_per_day"], 0.2),
            "lead_time_in_hours": simulate_value(base["lead_time_in_hours"], 0.2),
            "change_failure_rate_percent": simulate_value(base["change_failure_rate_percent"], 0.2),
            "time_to_restore_in_minutes": simulate_value(base["time_to_restore_in_minutes"], 0.2),
        })
    return history


def get_live_mock(team: str) -> dict:
    """Return team metrics with simulated variation."""
    base = MOCK_BASE[team]
    return {
        "region": base["region"],
        "deployment_frequency_per_day": simulate_value(base["deployment_frequency_per_day"]),
        "lead_time_in_hours": simulate_value(base["lead_time_in_hours"]),
        "change_failure_rate_percent": simulate_value(base["change_failure_rate_percent"]),
        "time_to_restore_in_minutes": simulate_value(base["time_to_restore_in_minutes"]),
    }
