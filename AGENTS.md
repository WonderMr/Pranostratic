# Pranostratic

An XMind mind map, `origin.of.languages.xmind`, that lays out a genealogical tree of the world's
language families under the hypothetical Nostratic (Pra-Nostratic / Borean) macrofamily.
Node labels are in Russian; extinct languages are marked with `†` and uncertain groupings with
`?`. `web/` is an interactive atlas of the same tree, published at https://pranostratic.org/.

## Layout

- `origin.of.languages.xmind`: the mind map (about 0.8 MB; XMind 3 format, a ZIP archive).
  - `content.xml`: the current tree (one sheet, 1,549 topics).
  - `meta.xml`, `styles.xml`: metadata and styles.
  - `Revisions/`: XMind's own revision history snapshots.
- `scripts/export_web_data.py`: turns the map into `web/data/tree.json`. Holds the speaker estimates
  (`DIRECT_SPEAKERS`; `COUNTED_IN_SIBLING` lists figures that a parent's sum leaves out) and the
  corrections of Wikipedia links (`SECTION_ARTICLES`, `ARTICLE_FIXES`).
- `scripts/fetch_wiki_titles.py`: updates `scripts/wiki_titles_en.json`, the English node names.
- `web/`: static site (ES modules, no dependencies). `js/fan-renderer.js` draws the map, `js/app.js`
  holds the page logic, `js/i18n.js` the interface strings, `js/wiki-enricher.js` the Wikipedia cards.
- `cloudflare.config.ts`, `web/_headers`: hosting on Cloudflare Workers static assets.
- `README.md`: project overview.

Top of the tree: Western Nostratic (Afroasiatic, Indo-European, Kartvelian) and Eastern Nostratic
(Altaic, Dravidian, Uralic, Eskimo-Aleut), each expanded down to individual languages and dialects.

## Setup / Build / Run / Test

- Open the map in XMind. The site has no build step and no automated tests.
- After changing the map, run `python3 scripts/export_web_data.py`; do not edit `tree.json` by hand.
- Preview the site with `python3 -m http.server 8787 --directory web`. That server ignores
  `web/_headers`: after adding an outside host, also update the Content-Security-Policy there.
- To read or diff the tree without XMind, list or extract `content.xml` from the archive
  (read-only):

  ```sh
  unzip -l origin.of.languages.xmind
  unzip -p origin.of.languages.xmind content.xml
  ```

## Conventions

- Content language: Russian (keep new labels in Russian). Separate alternative names with `/`.
- A new speaker figure gets a comment with its source and year. If a neighbouring node already counts
  the same people, add the node to `COUNTED_IN_SIBLING`.
- Interface strings in `web/js/i18n.js`: Russian and English are complete, 30 languages have only the
  main labels, `so` and `kl` have none on purpose. Native speakers have not read the labels for sv, cy,
  ga, am, ha, kk, mn, te, kn and et.
- Default branch: `master`. Commit messages are short, in English or Russian ("today's work",
  "Сегодняшняя работа").

## Gotchas and boundaries

- The file is binary for Git: each commit stores a full new copy and diffs are not readable.
  Edit it in XMind; hand-editing the XML inside the archive is error-prone, so do it only when asked.
- The tree reflects one reading of a contested hypothesis; do not present it as consensus
  classification.
