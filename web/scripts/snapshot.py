"""Create a read-only local snapshot of observed counts, not player or win-rate data."""
import json
from collections import Counter
from pathlib import Path


def read(path):
    return json.loads(path.read_text(encoding="utf8"))


def ensure(ok, detail):
    if not ok:
        raise ValueError(detail)


def count(row):
    n = row["sampleCount"]
    ensure(type(n) is int and n > 0, ("invalid sampleCount", n))
    return n


def combos(rows, size, valid):
    # IDs are not ordered by the time they were chosen. Keep the sources separate.
    seen, result = set(), []
    for row in rows:
        ids = tuple(sorted(row["augmentIds"]))
        n = row["games"] if size == 3 else count(row)
        ensure(ids not in seen and len(set(ids)) == len(ids) == size and set(ids) <= valid,
               ("invalid combination", ids))
        ensure(type(n) is int and n > 0, ("invalid count", n))
        seen.add(ids)
        result.append([*ids, n])
    return sorted(result, key=lambda row: -row[-1])


def read_band(d, valid_items, cards):
    def group(rows, field, n, allow_none=False):
        out = []
        seen = set()
        for row in rows:
            item = row["item"]["id"]
            ensure(item in valid_items or (item == 0 and allow_none), ("item unknown", item))
            ensure(item not in seen and count(row) <= n, ("inconsistent", field, row))
            seen.add(item)
            out.append([item, count(row)])
        return sorted(out, key=lambda e: -e[1])

    def starters(rows, n):
        out = []
        for row in rows:
            ids = [x["id"] for x in row["items"]]
            ensure(ids and set(ids) <= valid_items and count(row) <= n, ("invalid start", ids))
            # Starter kits can legitimately contain two of the same component.
            out.append([ids, count(row)])
        return sorted(out, key=lambda e: -e[1])

    profiles = []
    for family in d["builds"]["filtered"]["archetypes"]:
        for profile in family["profiles"]:
            ids = [x["id"] for x in profile["itemSet"]]
            ensure(len(set(ids)) == len(ids) == 3 and set(ids) <= valid_items, ("bad core", ids))
            orders = []
            for row in profile["routes"]:
                order = [x["id"] for x in row["purchaseOrder"]]
                n = count(row)
                ensure(sorted(order) == sorted(ids) and n <= count(profile), ("bad order", order))
                orders.append(dict(ids=order, n=n,
                                   start=starters(row["starters"], n),
                                   boots=group(row["boots"], "boots", n, True),
                                   later=group(row["laterItems"], "later", n)))
            ensure(orders and sum(o["n"] for o in orders) <= count(profile), ("bad total", ids))
            profiles.append(dict(kind=family["key"], familyN=count(family), n=count(profile),
                                 orders=sorted(orders, key=lambda o: -o["n"])))
    def rankings(rows):
        stage = [[x["id"], count(x), x["tier"]] for x in sorted(rows, key=lambda x: x["rank"])]
        ensure(all(x in cards and grade in ("S", "A", "B", "C", "D") for x, _, grade in stage)
               and len(set(row[0] for row in stage)) == len(stage),
               ("invalid rank or unknown augment", d["champion"]["id"]))
        return stage

    stages = [rankings(d["augments"]["stages"][str(i)]) for i in range(1, 5)]
    ensure(profiles, ("missing item profiles", d["champion"]["id"]))
    return dict(profiles=sorted(profiles, key=lambda p: -p["n"]), stages=stages,
                overall=rankings(d["augments"]["all"]),
                pairs=combos(d["augmentCombinations"], 2, cards))


def localize_tooltip(raw):
    parts = []
    for block in raw.get("blocks", []):
        spans = [s.get("text", "") for s in block.get("spans", [])]
        line = "".join(spans).strip()
        if line and "当前对局" not in line:
            parts.append(line)
    return " ".join(parts)


def generate(cache: Path, source: Path, catalog: dict):
    standard = read(source / "manifest.json")
    patch = standard["gamePatch"]
    kits = sorted((cache / "aramkit").glob("*/manifest.json"))
    matches = [(read(path), path.parent) for path in kits if read(path)["version"] == patch]
    ensure(matches, "Missing matching ARAMKit snapshot. Cannot mix different patches.")
    kit, base = max(matches, key=lambda entry: entry[0]["dataDate"])
    root = base / kit["dataPath"] / "stats"
    resources = base / kit["resourcePath"] / "zh-CN/resources"
    supplemental = read(resources / "items.json")
    roster = read(resources / "champions.json")
    known = {x["id"] for x in catalog["items"]}
    # Two shop items appear in build data but are absent from the smaller static catalog.
    for i in (3039, 124011):
        if i in known:
            continue
        x = supplemental[str(i)]
        ensure(x["purchasable"] and x["priceTotal"] > 0, ("bad supplemental item", i))
        catalog["items"].append(dict(id=i, name=x["name"], cost=x["priceTotal"],
                                     desc=localize_tooltip(x["tooltip"]), categories=x["categories"]))
        known.add(i)
    valid_cards = {c["id"] for c in catalog["augments"]}
    series, report = {}, Counter()
    for hero in catalog["champions"]:
        key = str(hero["id"])
        std = read(source / "champions" / (key + ".json"))
        ensure(str(std["championId"]) == key, ("standard hero mismatch", key))
        trios = combos(std.get("augmentTrios", []), 3, valid_cards)
        report["trios"] += len(trios)
        balance = roster[key].get("balance") or {}
        rec = {"trios": trios, "modifiers": balance.get("modifiers", [])}
        for band in ("all", "high"):
            d = read(root / band / "champion-details" / (key + ".json"))
            ensure(str(d["champion"]["id"]) == key, ("kit hero mismatch", key))
            rec[band] = data = read_band(d, known, valid_cards)
            report[band + "_pairs"] += len(data["pairs"])
            report[band + "_cores"] += len(data["profiles"])
            for p in data["profiles"]:
                report[band + "_orders"] += len(p["orders"])
                report[band + "_later"] += sum(len(order["later"]) for order in p["orders"])
        series[key] = rec
    print("Observed counts:", dict(report))
    rank_dates = {c["stats"]["date"] for c in read(source / "augments.json")["data"]}
    ensure(len(rank_dates) == 1, "global augment snapshot dates differ")
    return dict(schema=2, demo=False, patch=patch, kitDate=kit["dataDate"],
                rankDate=next(iter(rank_dates)), standardVersion=standard["dataVersion"].split("-")[0],
                kitVersion=kit["build"].split("-l10n")[0], series=series)
