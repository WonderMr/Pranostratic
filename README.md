# Pranostratic

An XMind mind map of the origin and genealogy of languages under the Nostratic hypothesis: a tree
from a proposed Pra-Nostratic (Nostratic, Borean) ancestor down to language families, branches,
individual languages and dialects. Useful for linguistics enthusiasts and students exploring
macrofamily classifications. Node labels are in Russian.

The map can be browsed as an interactive atlas at [pranostratic.org](https://pranostratic.org/).

## Contents

`origin.of.languages.xmind` (XMind 3 format, 1,549 nodes) covers:

- Western Nostratic: Afroasiatic (Egyptian, Berber, Chadic, Cushitic, Omotic, Semitic),
  Indo-European (Aryan incl. Indo-Iranian, Greek–Phrygian–Armenian, Paleo-Balkan, Balto-Slavic, Germanic,
  Venetic, Italic, Celtic, Tocharian, Anatolian) and Kartvelian.
- Eastern Nostratic: Altaic (Turkic, Mongolic, Tungus–Manchu, Japanese–Ryukyuan, Korean), Dravidian, Uralic and
  Eskimo-Aleut.

Extinct languages are marked with `†`; uncertain groupings carry a `?`. The Nostratic macrofamily is
a contested hypothesis, and this tree is a personal compilation, not a consensus classification.

## Usage

Open `origin.of.languages.xmind` in [XMind](https://xmind.com). Without XMind, the tree is stored
as XML in `content.xml` inside the file, which is a ZIP archive:

```sh
unzip -p origin.of.languages.xmind content.xml
```

## Web atlas

`web/` is a static site without dependencies or a build step. Its dataset, `web/data/tree.json`, is
generated from the map, so run the export again after changing the map:

```sh
python3 scripts/export_web_data.py
python3 -m http.server 8787 --directory web
```

The atlas shows 232 nodes more than the map: 228 languages that the map lacks and four groups for
creole languages. They come from `scripts/glottolog.json`, together with the Glottolog codes and
endangerment statuses of the map's own nodes. `python3 scripts/update_glottolog.py 5.4` refreshes the
names and statuses from a Glottolog edition. The same file lists 307 languages of these families that
are not in the atlas, almost all because no Russian name was found for them.

`scripts/fetch_wiki_titles.py` asks Wikipedia for the English names of articles that are new on the
map; run it after the export, then export once more. Speaker numbers are rough estimates kept in
`DIRECT_SPEAKERS`, where a comment names the source and year of the figures that have one; a language
without a figure is shown as having no data.

The page text is complete in Russian and English. Thirty more languages have only their main labels
translated; Somali and Greenlandic show the English text.

The language of the site and the language to find on the map are two separate choices. The button in the
header changes the interface and the Wikipedia texts; "Languages" above the map opens the list of the 852
living languages, the archival ones and all nodes, with a search that takes names in Russian, English and
the other languages of the site.

## Data sources

Hammarström, Harald & Forkel, Robert & Haspelmath, Martin & Bank, Sebastian. 2026. Glottolog 5.4.
Leipzig: Max Planck Institute for Evolutionary Anthropology. <https://doi.org/10.5281/zenodo.596479>
(available online at <https://glottolog.org>), licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The footer of the site gives this credit
too. The data in `scripts/glottolog.json` was matched to the map by hand and given Russian titles.
Glottolog does not recognise the Nostratic or Altaic groupings, and places some languages differently
from the map.
