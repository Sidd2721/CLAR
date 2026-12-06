from enum import Enum


class Persona(str, Enum):
    SENIOR = "senior"
    ASPIRANT = "aspirant"
    FAMILY = "family"


class DecisionType(str, Enum):
    ALLOW = "ALLOW"
    WARN = "WARN"
    REFLECT = "REFLECT"


class Category(str, Enum):
    FOOD = "food"
    SHOPPING = "shopping"
    TRAVEL = "travel"
    ENTERTAINMENT = "entertainment"
    UTILITIES = "utilities"
    OTHER = "other"
    TRANSPORT = "transport"
    HEALTH = "health"
