"""Trust Graph representation using NetworkX.

Constructs an in-memory directed graph of relationships,
numbers, and preferred channels. Pure Python, framework-free.
"""

from typing import Any

import networkx as nx


def build_trust_graph(user_id: str, contacts: list[dict[str, Any]]) -> nx.DiGraph:
    """Build a directed graph for the user and their trusted contacts.

    Nodes:
        - user:<user_id>
        - contact:<contact_id>
        - phone:<e164_number>
        - channel:<channel_name>

    Edges:
        - (user, contact): relation='trusts', relationship=contact['relationship']
        - (contact, phone): relation='has_number'
        - (contact, channel): relation='prefers_channel'
    """
    g = nx.DiGraph()
    user_node = f"user:{user_id}"
    g.add_node(user_node, type="user", id=user_id)

    for c in contacts:
        contact_id = c.get("contact_id") or str(c.get("_id", ""))
        display_name = c.get("display_name", "")
        relationship = c.get("relationship", "")
        last_verified_at = c.get("last_verified_at")
        verification_method = c.get("verification_method")

        contact_node = f"contact:{contact_id}"
        g.add_node(
            contact_node,
            type="contact",
            id=contact_id,
            display_name=display_name,
            relationship=relationship,
            last_verified_at=last_verified_at,
            verification_method=verification_method,
        )
        g.add_edge(
            user_node,
            contact_node,
            relation="trusts",
            relationship=relationship,
        )

        for num in c.get("verified_numbers", []):
            phone_node = f"phone:{num}"
            if not g.has_node(phone_node):
                g.add_node(phone_node, type="phone", number=num)
            g.add_edge(contact_node, phone_node, relation="has_number")

        for ch in c.get("preferred_channels", []):
            channel_node = f"channel:{ch.lower()}"
            if not g.has_node(channel_node):
                g.add_node(channel_node, type="channel", name=ch.lower())
            g.add_edge(contact_node, channel_node, relation="prefers_channel")

    return g


def find_contacts_by_number(
    graph: nx.DiGraph, normalized_number: str
) -> list[dict[str, Any]]:
    """Return all contact nodes associated with a phone number."""
    phone_node = f"phone:{normalized_number}"
    if not graph.has_node(phone_node):
        return []

    # In our graph, Contact -> Phone, so predecessors of phone are contacts
    contacts = []
    for pred in graph.predecessors(phone_node):
        data = graph.nodes[pred]
        if data.get("type") == "contact":
            contacts.append(data)
    return contacts


def find_contacts_by_identity(
    graph: nx.DiGraph, claimed_identity: str
) -> list[dict[str, Any]]:
    """Return contact nodes matching claimed name or relationship."""
    if not claimed_identity or not claimed_identity.strip():
        return []

    query = claimed_identity.strip().lower()
    matches = []
    for node, data in graph.nodes(data=True):
        if data.get("type") == "contact":
            name = (data.get("display_name") or "").lower()
            rel = (data.get("relationship") or "").lower()
            if query == name or query == rel or query in name:
                matches.append(data)
    return matches
