"""Trust Graph core package."""

from app.core.trust_graph.graph import (
    build_trust_graph,
    find_contacts_by_identity,
    find_contacts_by_number,
)
from app.core.trust_graph.identity_check import IdentitySignals, check_identity
from app.core.trust_graph.phone import (
    InvalidPhoneNumberError,
    is_valid_phone_number,
    normalize_phone_number,
)

__all__ = [
    "IdentitySignals",
    "InvalidPhoneNumberError",
    "build_trust_graph",
    "check_identity",
    "find_contacts_by_identity",
    "find_contacts_by_number",
    "is_valid_phone_number",
    "normalize_phone_number",
]
