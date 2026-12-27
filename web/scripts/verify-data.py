"""Check the generated snapshot against original input rows before a local build.

This independent verifier reads only aggregate JSON. It never logs the raw rows,
loads executables or requests network resources.
"""
import json
from collections import Counter
from pathlib import Path

from data import CACHE, SOURCE, WEB


def read(path):
    return json.loads(Path(path).read_text(encoding="utf8"))


def require(condition, label):
    if not condition:
        raise ValueError(label)


def rank_rows(rows):
    return [[row["id"], row["sampleCount"], row["tier"]]
            for row in sorted(rows, key=lambda row: row["rank"])]


def combo_rows(rows, field):
    return sorted([*sorted(row["augmentIds"]), row[field]] for row in rows)


def check():
    snapshot = read(WEB / "src/statistics.stats")
    catalog = read(WEB / "src/catalog.json")
    require(not snapshot["demo"] and snapshot["schema"] == 2, "expected a complete local snapshot")
    require(set(snapshot["series"]) == {str(h["id"]) for h in catalog["champions"]}, "roster mismatch")
    forbidden = ("winrate", '"wins"', "puuid", "summonername", "accountid", "matchid", "playerid")
    for obj in (snapshot, catalog):
        serialized = json.dumps(obj, ensure_ascii=False).lower()
        require(not any(word in serialized for word in forbidden), "unexpected player or outcome field")
    totals = Counter()
    paths = [p for p in (CACHE / "aramkit").glob("*/manifest.json")
             if read(p)["build"].split("-l10n")[0] == snapshot["kitVersion"]]
    require(bool(paths), "current ARAMKit version not found")
    base = paths[0].parent / read(paths[0])["dataPath"] / "stats"
    for hero, rec in snapshot["series"].items():
        standard = read(SOURCE / "champions" / (hero + ".json"))
        require(sorted(rec["trios"]) == combo_rows(standard.get("augmentTrios", []), "games"),
                "trio mismatch " + hero)
        totals["trios"] += len(rec["trios"])
        for band in ("all", "high"):
            raw = read(base / band / "champion-details" / (hero + ".json"))
            group = rec[band]
            require(group["overall"] == rank_rows(raw["augments"]["all"]), "overall rank " + hero)
            for i in range(4):
                require(group["stages"][i] == rank_rows(raw["augments"]["stages"][str(i+1)]),
                        "round " + hero)
                totals[band + "_rounds"] += len(group["stages"][i])
            require(sorted(group["pairs"]) == combo_rows(raw["augmentCombinations"], "sampleCount"),
                    "pair mismatch " + hero)
            totals[band + "_pairs"] += len(group["pairs"])
            source = {}
            for family in raw["builds"]["filtered"]["archetypes"]:
                for core in family["profiles"]:
                    for route in core["routes"]:
                        key = (family["key"], tuple(row["id"] for row in route["purchaseOrder"]))
                        require(key not in source, "duplicate route " + hero)
                        source[key] = (family["sampleCount"], core["sampleCount"], route)
            for profile in group["profiles"]:
                for order in profile["orders"]:
                    fam_n, core_n, row = source.pop((profile["kind"], tuple(order["ids"])))
                    require((fam_n, core_n, row["sampleCount"]) ==
                            (profile["familyN"], profile["n"], order["n"]), "route counts " + hero)
                    for label, field in (("boots", "boots"), ("later", "laterItems")):
                        flat = [[r["item"]["id"], r["sampleCount"]] for r in row[field]]
                        require(sorted(order[label]) == sorted(flat), label + " " + hero)
                        totals[band + "_" + label] += len(flat)
                    start = [[[x["id"] for x in record["items"]], record["sampleCount"]]
                             for record in row["starters"]]
                    require(sorted(order["start"]) == sorted(start), "starters " + hero)
                    totals[band + "_orders"] += 1
            require(not source, "missing routes " + hero)
    print("Verified", len(snapshot["series"]), "heroes", dict(totals))


if __name__ == "__main__":
    check()
