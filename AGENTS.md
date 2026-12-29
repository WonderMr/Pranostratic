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
  (`DIRECT_SPEAKERS`; `COUNTED_IN_SIBLING` lists figures that a parent's sum leaves out), the
  corrections of Wikipedia links (`SECTION_ARTICLES`, `ARTICLE_FIXES`) and the rule for what the site lists
  as a living language (`mark_living_languages()`, `ALSO_LANGUAGES`).
- `scripts/glottolog.json`: Glottolog 5.4 codes and statuses of the map's nodes (`nodes`), languages that
  the exporter adds to the tree (`added`) and those left out (`notOnMap`). Codes, parents and Russian
  titles are edited by hand; `scripts/update_glottolog.py <edition>` refreshes names and statuses. If the status
  of a node's own code does not describe the node, `statusFrom` names the code whose status does, or is `null`.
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
- The page states the number of nodes in its texts (`web/index.html`, `web/js/i18n.js`, `og-image.png`).
  The exporter prints a warning when the first two are out of date.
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
- The language of the site (`state.lang`) and the language to find on the map (`state.mapLang`) are separate
  choices with separate memory: a change of one must not change the other.
- The site shows no long dashes (`—`, `–`): use other punctuation or a hyphen in the page texts. The map keeps its
  dashes, and the exporter replaces them (`NOTE_DASHES`); `js/wiki-enricher.js` does so in Wikipedia's texts.
- Default branch: `master`. Commit messages are short, in English or Russian ("today's work",
  "Сегодняшняя работа").

## Gotchas and boundaries

- The file is binary for Git: each commit stores a full new copy and diffs are not readable.
  Edit it in XMind; hand-editing the XML inside the archive is error-prone, so do it only when asked.
- The tree reflects one reading of a contested hypothesis; do not present it as consensus
  classification.
