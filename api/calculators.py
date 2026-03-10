def compute_frequency_level(value: float) -> str:
    if value > 30:
        return "Elite"
    elif value > 7:
        return "High"
    elif value > 1:
        return "Medium"
    else:
        return "Low"


def compute_lead_time_level(hours: float) -> str:
    if hours < 1:
        return "Elite"
    elif hours < 24:
        return "High"
    elif hours < 168:
        return "Medium"
    else:
        return "Low"


def compute_cfr_level(percent: float) -> str:
    if percent <= 5:
        return "Elite"
    elif percent <= 10:
        return "High"
    elif percent <= 15:
        return "Medium"
    else:
        return "Low"


def compute_ttr_level(minutes: float) -> str:
    if minutes < 60:
        return "Elite"
    elif minutes < 1440:
        return "High"
    elif minutes < 10080:
        return "Medium"
    else:
        return "Low"
