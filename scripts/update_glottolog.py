#!/usr/bin/env python3
"""Refresh the names and endangerment statuses in scripts/glottolog.json from a Glottolog edition.

    python3 scripts/update_glottolog.py 5.4

Codes, places on the map and Russian titles in the file are chosen by hand and stay as they are. The script reports
the codes that the edition no longer has: find their successors on glottolog.org and correct the file.
Where the status of a node's own code does not describe the node, "statusFrom" names the code whose status does, or is
null if there is none: Glottolog keeps the status of Tofa at kara1462, a unit that also holds Soyot and Dukha.
Then run export_web_data.py. Data: Glottolog, CC BY 4.0, https://glottolog.org.
"""
import csv
import io
import json
import os
import sys
import urllib.request

PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "glottolog.json")
SOURCE = "https://raw.githubusercontent.com/glottolog/glottolog-cldf/v{edition}/cldf/{table}.csv"


def rows(edition, table):
    with urllib.request.urlopen(SOURCE.format(edition=edition, table=table), timeout=120) as response:
        return csv.DictReader(io.StringIO(response.read().decode("utf-8")))


def write(data):
    """One record per line, so that a change of one language is a change of one line."""
    def line(value):
        return json.dumps(value, ensure_ascii=False)

    nodes = ",\n".join(f"    {line(tid)}: {line(record)}" for tid, record in data["nodes"].items())
    lists = "".join(f',\n  "{key}": [\n' + ",\n".join(f"    {line(r)}" for r in data[key]) + "\n  ]" for key in ("added", "notOnMap"))
    with open(PATH, "w", encoding="utf-8") as f:
        f.write(f'{{\n  "edition": {line(data["edition"])},\n  "nodes": {{\n{nodes}\n  }}{lists}\n}}\n')


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    edition = sys.argv[1]
    names = {row["ID"]: row["Name"] for row in rows(edition, "languages")}
    statuses = {row["Language_ID"]: row["Code_ID"].removeprefix("aes-") for row in rows(edition, "values") if row["Parameter_ID"] == "aes"}

    with open(PATH, encoding="utf-8") as f:
        data = json.load(f)
    gone = []
    for record in [*data["nodes"].values(), *data["added"], *data["notOnMap"]]:
        code = record.get("code")
        if code is None:
            continue  # a group that Glottolog does not have
        if code not in names:
            gone.append(code)
            continue
        record["name"] = names[code]
        record.pop("status", None)
        status = statuses.get(record.get("statusFrom", code))
        if status:
            record["status"] = status
    data["edition"] = edition
    write(data)
    print(f"Glottolog {edition}: {len(data['nodes'])} nodes of the map, {len(data['added'])} added, {len(data['notOnMap'])} not on the map")
    if gone:
        print("Codes that this edition does not have:", ", ".join(gone))


if __name__ == "__main__":
    main()
