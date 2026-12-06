from enum import Enum

class Decision(str, Enum):
    ALLOW = "ALLOW"
    WARN = "WARN"
    REFLECT = "REFLECT"
