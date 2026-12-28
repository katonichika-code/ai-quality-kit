"""Check declared acceptance evidence consistency; does not run tests or prove claims."""
import argparse
import hashlib
import json
from pathlib import Path
import sys

KINDS = {"unit", "integration", "e2e", "visual", "ai", "manual", "security", "other"}

def nonempty(v):
    return isinstance(v, str) and bool(v.strip())

def records(value, label):
    if not isinstance(value, list) or not value:
        raise ValueError(f"{label}: nonempty list required")
    out = {}
    for item in value:
        if not isinstance(item, dict) or not nonempty(item.get("id")):
            raise ValueError(f"{label}: invalid id")
        key = item["id"]
        if key in out:
            raise ValueError(f"{label}: duplicate id {key}")
        out[key] = item
    return out

def check(contract_bytes, report, root):
    """Return unmet required check IDs. Raise ValueError for inconsistent inputs."""
    contract = json.loads(contract_bytes)
    if not isinstance(contract, dict) or contract.get("version") != 1 or not isinstance(report, dict) or report.get("version") != 1:
        raise ValueError("unsupported contract/report schema")
    if report.get("contract_sha256") != hashlib.sha256(contract_bytes).hexdigest():
        raise ValueError("contract hash mismatch")
    checks = records(contract.get("checks"), "checks")
    results = records(report.get("results"), "results")
    if set(checks) != set(results):
        raise ValueError("result IDs must match contract IDs exactly")
    root = Path(root).resolve(strict=True)
    if not root.is_dir():
        raise ValueError("evidence root must be a directory")
    required = []
    unmet = []
    for key, item in checks.items():
        if type(item.get("required")) is not bool or item.get("kind") not in KINDS or not nonempty(item.get("expected")):
            raise ValueError(f"{key}: invalid acceptance condition")
        r = results[key]
        status = r.get("status")
        if status not in ("pass", "fail", "not_run"):
            raise ValueError(f"{key}: invalid result status")
        if item["required"]:
            required.append(key)
            if status != "pass":
                unmet.append(key)
        if status == "not_run":
            if not nonempty(r.get("reason")):
                raise ValueError(f"{key}: not_run requires reason")
            continue
        if not nonempty(r.get("operation")) or not nonempty(r.get("observed")):
            raise ValueError(f"{key}: operation and observed evidence required")
        artifacts = r.get("artifacts")
        if not isinstance(artifacts, list) or not artifacts:
            raise ValueError(f"{key}: artifacts required")
        for name in artifacts:
            if not nonempty(name):
                raise ValueError(f"{key}: invalid artifact name")
            path = Path(name)
            if path.is_absolute() or ".." in path.parts:
                raise ValueError(f"{key}: artifact must be within evidence root")
            target = (root / path).resolve()
            if not target.is_relative_to(root) or not target.is_file() or target.stat().st_size == 0:
                raise ValueError(f"{key}: missing, empty, or escaped artifact")
    if not required:
        raise ValueError("at least one required condition is needed")
    return unmet

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("contract", type=Path)
    p.add_argument("report", type=Path)
    p.add_argument("--root", type=Path, required=True)
    a = p.parse_args()
    try:
        unmet = check(a.contract.read_bytes(), json.loads(a.report.read_text(encoding="utf-8")), a.root)
    except (ValueError, OSError, TypeError, RuntimeError) as exc:
        print(f"INVALID: {exc}", file=sys.stderr)
        return 2
    if unmet:
        print("UNMET REQUIRED: " + ", ".join(unmet))
        return 1
    print("DECLARED REQUIRED CONDITIONS SATISFIED; independent verification and approval still needed")
    return 0

if __name__ == "__main__":
    sys.exit(main())
