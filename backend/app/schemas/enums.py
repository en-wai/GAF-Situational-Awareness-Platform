from enum import Enum


class IncidentType(str, Enum):
    ambush = "ambush"
    ied = "ied"
    armed_robbery = "armed_robbery"
    civil_unrest = "civil_unrest"
    smuggling = "smuggling"
    piracy = "piracy"
    arms_cache = "arms_cache"
    communal_conflict = "communal_conflict"
    other = "other"


class Priority(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"


class IncidentStatus(str, Enum):
    open = "open"
    under_review = "under_review"
    closed = "closed"


class VerificationStatus(str, Enum):
    unverified = "unverified"
    verified = "verified"
    false_report = "false_report"


class SourceReliability(str, Enum):
    A = "A"
    B = "B"
    C = "C"
    D = "D"
    E = "E"
    F = "F"


class PatrolType(str, Enum):
    foot = "foot"
    mobile = "mobile"
    riverine = "riverine"
    air = "air"


class PatrolStatus(str, Enum):
    planned = "planned"
    active = "active"
    completed = "completed"
    cancelled = "cancelled"


class FacilityType(str, Enum):
    military = "military"
    police = "police"
    hospital = "hospital"
    bridge = "bridge"
    airstrip = "airstrip"
    district_capital = "district_capital"
