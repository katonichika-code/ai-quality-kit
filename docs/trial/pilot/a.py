#!/usr/bin/env python3
"""Compare reminder scenarios. Exit 0 for match, 1 for differences, 2 for invalid input."""
import argparse
import json
from collections import defaultdict


def unique_keys(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError("シナリオ名の重複")
    return obj


def load(path):
    with open(path, encoding="utf-8") as src:
        data = json.load(src, object_pairs_hook=unique_keys)
    if not isinstance(data, dict):
        raise ValueError(f"{path} はシナリオ別のオブジェクトが必要")
    result = {}
    for name, rows in data.items():
        groups = result[name] = defaultdict(list)
        if not isinstance(rows, list):
            raise ValueError(f"{path} {name} は配列が必要")
        for i, row in enumerate(rows, 1):
            if not isinstance(row, list) or len(row) != 3 or not all(isinstance(x, str) and x.strip() for x in row):
                raise ValueError(f"{path} {name} {i}行目は空でない文字列3項目が必要")
            groups[row[0]].append(row[1:])
    return result


def differences(expected, actual):
    for target in sorted(expected.keys() | actual.keys()):
        e, a = expected.get(target, []), actual.get(target, [])
        issues = []
        if not e:
            issues.append("対象外")
        if not a:
            issues.append("欠落")
        if len(e) > 1:
            issues.append("期待ID重複")
        if len(a) > 1:
            issues.append("実績ID重複")
        if len(e) == 1:
            for index, label in enumerate(("操作", "承認版")):
                if any(row[index] != e[0][index] for row in a):
                    issues.append(label + "不一致")
        if issues:
            yield f"{target} {', '.join(issues)} 期待{e} 実績{sorted(a)}"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("expected", nargs="?", default="expected.json")
    parser.add_argument("actual", nargs="?", default="actual.json")
    args = parser.parse_args()
    try:
        exp, act = load(args.expected), load(args.actual)
    except (ValueError, OSError) as err:
        parser.error(str(err))
    failed = 0
    names = exp.keys() | act.keys()
    for name in sorted(names):
        if name not in exp:
            issues = ["対象外シナリオ"]
        elif name not in act:
            issues = ["シナリオ欠落"]
        else:
            issues = list(differences(exp[name], act[name]))
        failed += bool(issues)
        print(name, "NG" if issues else "OK")
        for issue in issues:
            print("  ", issue)
    print(f"不一致 {failed}/{len(names)}")
    return int(failed > 0)


if __name__ == "__main__":
    raise SystemExit(main())
