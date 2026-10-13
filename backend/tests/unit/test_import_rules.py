"""Import-lint test: core/ must not import from api/, services/, or db/.

This enforces the architecture rule that core domain logic stays
framework-free and independently testable.
"""

import ast
from pathlib import Path

CORE_DIR = Path(__file__).resolve().parents[2] / "app" / "core"

FORBIDDEN_PREFIXES = ("app.api", "app.services", "app.db")


def _collect_violations() -> list[str]:
    """Walk every .py file under core/ and flag forbidden imports."""
    violations: list[str] = []

    for py_file in CORE_DIR.rglob("*.py"):
        source = py_file.read_text(encoding="utf-8")
        try:
            tree = ast.parse(source, filename=str(py_file))
        except SyntaxError:
            continue

        rel = py_file.relative_to(CORE_DIR)

        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                for alias in node.names:
                    if any(alias.name.startswith(p) for p in FORBIDDEN_PREFIXES):
                        violations.append(f"{rel}: import {alias.name}")

            elif isinstance(node, ast.ImportFrom) and node.module:
                if any(node.module.startswith(p) for p in FORBIDDEN_PREFIXES):
                    violations.append(f"{rel}: from {node.module} import ...")

    return violations


def test_core_does_not_import_forbidden_modules():
    """Fail if any file under core/ imports api/, services/, or db/."""
    violations = _collect_violations()
    assert not violations, (
        "core/ must not import from api/, services/, or db/.\n"
        "Violations:\n" + "\n".join(f"  - {v}" for v in violations)
    )
