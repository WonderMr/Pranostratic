#!/usr/bin/env python3
"""Fetch English titles of the Russian Wikipedia articles used on the map.

Writes scripts/wiki_titles_en.json, which export_web_data.py uses for the node names of the non-Russian
interfaces and for search. Only articles missing from the file are requested, so a rerun after the map has
changed is cheap. Run it after the export, then run the export again.
"""
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request

SCRIPTS = os.path.dirname(os.path.abspath(__file__))
TREE_PATH = os.path.join(SCRIPTS, "..", "web", "data", "tree.json")
OUT_PATH = os.path.join(SCRIPTS, "wiki_titles_en.json")
API = "https://ru.wikipedia.org/w/api.php?"
BATCH = 50
PAUSE_S = 6  # the public API answers 429 to faster runs


def call(params):
    request = urllib.request.Request(API + urllib.parse.urlencode(params), headers={"User-Agent": "pranostratic-export/1.0"})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(request, timeout=40) as response:
                return json.load(response)
        except urllib.error.HTTPError as err:
            if err.code != 429 or attempt == 5:
                raise
            time.sleep(int(err.headers.get("Retry-After") or 0) + 15 * (attempt + 1))


def fetch(titles):
    """Return {title: English title or None}; disambiguation pages and section redirects count as None."""
    base = {
        "action": "query", "format": "json", "formatversion": 2, "redirects": 1, "titles": "|".join(titles),
        "prop": "langlinks|pageprops", "ppprop": "disambiguation", "lllang": "en", "lllimit": 500,
    }
    pages, moved, cont = {}, {}, {}
    while True:
        data = call({**base, **cont})
        for step in data["query"].get("normalized", []) + data["query"].get("redirects", []):
            moved[step["from"]] = (step["to"], step.get("tofragment"))
        for page in data["query"]["pages"]:
            known = pages.setdefault(page["title"], {})
            known["skip"] = known.get("skip") or "disambiguation" in page.get("pageprops", {})
            for link in page.get("langlinks", []):
                known["en"] = link["title"]
        if "continue" not in data:
            break
        cont = data["continue"]

    result = {}
    for title in titles:
        target, section = title, None
        while target in moved:
            target, fragment = moved[target]
            section = section or fragment
        page = pages.get(target, {})
        result[title] = None if section or page.get("skip") else page.get("en")
    return result


def main():
    with open(TREE_PATH, encoding="utf-8") as f:
        nodes = json.load(f)["nodes"].values()
    known = {}
    if os.path.exists(OUT_PATH):
        with open(OUT_PATH, encoding="utf-8") as f:
            known = json.load(f)
    wanted = sorted({n["wikiTitle"] for n in nodes if n["wikiLang"] == "ru" and n["wikiTitle"]} - known.keys())
    for i in range(0, len(wanted), BATCH):
        if i:
            time.sleep(PAUSE_S)
        known.update(fetch(wanted[i:i + BATCH]))
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(dict(sorted(known.items())), f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(f"{len(wanted)} new, {len(known)} articles, {sum(v is not None for v in known.values())} with an English title")


if __name__ == "__main__":
    main()
