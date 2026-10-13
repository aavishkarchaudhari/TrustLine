"""Unit tests for NetworkX trust graph construction (core/trust_graph/graph.py)."""

from app.core.trust_graph.graph import (
    build_trust_graph,
    find_contacts_by_identity,
    find_contacts_by_number,
)


def test_build_trust_graph_nodes_and_edges():
    """Graph properly builds user, contact, phone, and channel nodes."""
    user_id = "user-123"
    contacts = [
        {
            "contact_id": "c-1",
            "display_name": "Rohan Sharma",
            "relationship": "Brother",
            "verified_numbers": ["+919876543210"],
            "preferred_channels": ["cellular_call", "whatsapp"],
        },
        {
            "contact_id": "c-2",
            "display_name": "Meera Sharma",
            "relationship": "Mother",
            "verified_numbers": ["+919876543211"],
            "preferred_channels": ["cellular_call"],
        },
    ]

    g = build_trust_graph(user_id=user_id, contacts=contacts)

    # User node
    assert g.has_node("user:user-123")

    # Contact nodes
    assert g.has_node("contact:c-1")
    assert g.has_node("contact:c-2")

    # Phone nodes
    assert g.has_node("phone:+919876543210")
    assert g.has_node("phone:+919876543211")

    # Channel nodes
    assert g.has_node("channel:cellular_call")
    assert g.has_node("channel:whatsapp")

    # Edges
    assert g.has_edge("user:user-123", "contact:c-1")
    assert g.has_edge("contact:c-1", "phone:+919876543210")
    assert g.has_edge("contact:c-1", "channel:whatsapp")


def test_find_contacts_by_number():
    """Contacts can be located via their verified phone numbers."""
    contacts = [
        {
            "contact_id": "c-1",
            "display_name": "Rohan Sharma",
            "relationship": "Brother",
            "verified_numbers": ["+919876543210"],
            "preferred_channels": ["cellular_call"],
        }
    ]
    g = build_trust_graph("user-1", contacts)

    found = find_contacts_by_number(g, "+919876543210")
    assert len(found) == 1
    assert found[0]["display_name"] == "Rohan Sharma"

    not_found = find_contacts_by_number(g, "+919999999999")
    assert len(not_found) == 0


def test_find_contacts_by_identity():
    """Contacts can be looked up by name or relationship."""
    contacts = [
        {
            "contact_id": "c-1",
            "display_name": "Rohan Sharma",
            "relationship": "Brother",
            "verified_numbers": ["+919876543210"],
            "preferred_channels": ["cellular_call"],
        }
    ]
    g = build_trust_graph("user-1", contacts)

    by_name = find_contacts_by_identity(g, "Rohan Sharma")
    assert len(by_name) == 1

    by_rel = find_contacts_by_identity(g, "brother")
    assert len(by_rel) == 1

    by_unknown = find_contacts_by_identity(g, "Bank Manager")
    assert len(by_unknown) == 0
