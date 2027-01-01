#!/usr/bin/env python3
"""Compare two local UTF-8 JSON files. Exit 0 match, 1 mismatch, 2 invalid.
Each is a nonempty map from scenario ID to rows, e.g.
{"none": [], "correction": [["order/line", "hold", "revision2"]]}.
Row = [stable target ID, outcome, decision/evidence revision], all strings.
Freeze expected separately. Derive actual from the output including duplicates.
No sorting by position. Log counts only. This cannot certify business value.
"""
import argparse
import json
from pathlib import Path


def unique(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError("duplicate scenario")
    return obj


def valid(s):
    return isinstance(s, str) and s and s.strip() == s


def index(data, expected=False):
    if not isinstance(data, dict) or not data:
        raise ValueError("scenario map required")
    rows = {}
    duplicates = 0
    for scenario, items in data.items():
        if not valid(scenario) or not isinstance(items, list):
            raise ValueError("invalid scenario")
        for item in items:
            if not isinstance(item, list) or len(item) != 3 or not all(map(valid, item)):
                raise ValueError("invalid row")
            key = scenario, item[0]
            if key in rows:
                duplicates += 1
            rows[key] = item[1:]
    if expected and duplicates:
        raise ValueError("ambiguous expectation")
    return rows, duplicates


def compare(expected, actual):
    left, _ = index(expected, True)
    right, duplicates = index(actual)
    common = left.keys() & right.keys()
    return dict(scenarios=len(expected.keys() ^ actual.keys()),
                missing=len(left.keys() - right.keys()),
                extra=len(right.keys() - left.keys()), duplicate=duplicates,
                outcome=sum(left[k][0] != right[k][0] for k in common),
                revision=sum(left[k][1] != right[k][1] for k in common))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("expected", type=Path, nargs="?", default="expected.json")
    parser.add_argument("actual", type=Path, nargs="?", default="actual.json")
    args = parser.parse_args()
    try:
        if args.expected.samefile(args.actual):
            raise ValueError("same file")
        counts = compare(*(json.loads(p.read_text(encoding="utf-8"), object_pairs_hook=unique)
                           for p in (args.expected, args.actual)))
    except (OSError, ValueError, RecursionError):
        parser.error("use two distinct readable files matching the documented schema")
    print(json.dumps(counts))
    return int(any(counts.values()))


if __name__ == "__main__":
    raise SystemExit(main())
