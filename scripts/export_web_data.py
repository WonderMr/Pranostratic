#!/usr/bin/env python3
"""Export origin.of.languages.xmind into structured JSON for the interactive web atlas."""

import json
import os
import re
import zipfile
from datetime import datetime, timezone
from urllib.parse import quote, unquote, urlparse
import xml.etree.ElementTree as ET

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XMIND_PATH = os.path.join(REPO_ROOT, "origin.of.languages.xmind")
OUT_PATH = os.path.join(REPO_ROOT, "web", "data", "tree.json")

NS = "{urn:xmind:xmap:xmlns:content:2.0}"
XLINK_HREF = "{http://www.w3.org/1999/xlink}href"

WEST_ID = "2ijcao9t8o4fbnedug5ahj6np9"
EAST_ID = "6f1hbdc7om25mcftavb4f4o4i1"

FAMILY_META = {
    "7sgndmcc4igh4iogjbo02pn4em": {
        "key": "afroasiatic",
        "nameRu": "Афразийские",
        "nameEn": "Afroasiatic",
        "macro": "west",
        "color": "#E5A445",
        "glow": "rgba(229, 164, 69, 0.35)",
        "scripts": "𓂋 · العربية · עברית · ግዕዝ · ⵜⴰⵎⴰⵣⵉⵖⵜ",
        "regionRu": "Северная и Северо-Восточная Африка, Ближний Восток",
        "summaryRu": "Одна из древнейших засвидетельствованных макросемей мира (египетская, семитская, берберо-канарская, чадская, кушитская и омотская ветви). В классической ностратике входит в западно-ностратические; в борейской гипотезе С. А. Старостина выделяется как сестринская макросемья.",
    },
    "5avutldrncib8oa4ic99m66k3d": {
        "key": "indoeuropean",
        "nameRu": "Индоевропейские",
        "nameEn": "Indo-European",
        "macro": "west",
        "color": "#5B9BF3",
        "glow": "rgba(91, 155, 243, 0.35)",
        "scripts": "संस्कृतम् · Ελληνικά · Кириллица · Latin · Հայերեն",
        "regionRu": "Европа, Юго-Западная и Южная Азия, глобально",
        "summaryRu": "Крупнейшая по числу носителей языковая семья мира, охватывающая 10 основных ветвей: от древнейших анатолийской и тохарской до арийской, балто-славянской, германской, италийско-романской, кельтской, греко-армянской и палеобалканской.",
    },
    "6ncgkvcdj91vnmjd2i1gafr1ne": {
        "key": "kartvelian",
        "nameRu": "Картвельские",
        "nameEn": "Kartvelian",
        "macro": "west",
        "color": "#E05A7A",
        "glow": "rgba(224, 90, 122, 0.35)",
        "scripts": "ქართული · მარგალური · ლაზური · ლუშნუ",
        "regionRu": "Южный Кавказ (Грузия, северо-восток Турции)",
        "summaryRu": "Южнокавказская языковая семья с многовековой письменной традицией: архаичная сванская ветвь и грузинско-занская ветвь (грузинский, мегрельский, лазский).",
    },
    "57030t44i0rnqrnv8mmv9jveg7": {
        "key": "altaic",
        "nameRu": "Алтайские (гипотеза)",
        "nameEn": "Altaic (Hypothetical)",
        "macro": "east",
        "color": "#3EC49A",
        "glow": "rgba(62, 196, 154, 0.35)",
        "scripts": "Türkçe · Монгол · ᠮᠠᠨᠵᡠ · 日本語 · 한국어",
        "regionRu": "Евразийская степь, Сибирь, Центральная и Восточная Азия",
        "summaryRu": "Гипотетическая (дискуссионная) макросемья, объединяющая тюркские, монгольские, тунгусо-маньчжурские, а в расширенной версии также японо-рюкюские и корейские языки.",
    },
    "5ptg8e19ingku8ca6n0kjtguou": {
        "key": "dravidian",
        "nameRu": "Дравидийские",
        "nameEn": "Dravidian",
        "macro": "east",
        "color": "#EB7B54",
        "glow": "rgba(235, 123, 84, 0.35)",
        "scripts": "தமிழ் · മലയാളം · ಕನ್ನಡ · తెలుగు",
        "regionRu": "Южная Индия, Шри-Ланка, анклавы в Пакистане и Центральной Индии",
        "summaryRu": "Самостоятельная языковая семья Южной Азии с богатейшей древней литературной традицией (тамильский, малаялам, каннада, телугу) и северным анклавом брауи в Белуджистане.",
    },
    "0nqgvcfbvcjhaebdkjk88k9bf7": {
        "key": "uralic",
        "nameRu": "Уральские",
        "nameEn": "Uralic",
        "macro": "east",
        "color": "#43C6DB",
        "glow": "rgba(67, 198, 219, 0.35)",
        "scripts": "Suomi · Magyar · Eesti · Коми · Ненэця",
        "regionRu": "Северная и Центральная Европа, Урал, Западная и Северная Сибирь",
        "summaryRu": "Семья финно-угорских и самодийских языков: от венгерского, финского и эстонского до саамских, пермских, мордовских, марийских, обско-угорских и арктических самодийских.",
    },
    "43pvuclpg43htr1n7f0j0b2nj7": {
        "key": "eskimo_aleut",
        "nameRu": "Эскимосско-алеутские",
        "nameEn": "Eskimo-Aleut",
        "macro": "east",
        "color": "#9B8CFA",
        "glow": "rgba(155, 140, 250, 0.35)",
        "scripts": "Kalaallisut · ᐃᓄᒃᑎᑐᑦ · Унанган",
        "regionRu": "Чукотка, Алеутские острова, Аляска, Арктическая Канада, Гренландия",
        "summaryRu": "Циркумполярная семья, включающая алеутскую ветвь и эскимосскую ветвь (юпикские, вымерший сиреникский и инуитский диалектный континуум до Гренландии).",
    },
}

STYLE_LABELS = {
    "2an6b8a2lk98unnvi30f5taa2c": "semitic-traditional",
    "4olqpkrj3lvsu0vm22vm08d3b8": "semitic-proto",
    "0r3mnk6envc7er8ndkf6vkus7d": "semitic-hetzron",
}

# Containers whose leaves are historically extinct even if individual dialect labels omit †
EXTINCT_DIALECT_CONTAINERS = {
    "4mdr4fchen7utvpgmdftp3dofg",  # коптский † -> 5 historical Coptic dialects
    "1ojsatp7826ms6p1fn4dsf373i",  # Древние (доисламские) арабские диалекты
    "1fe46g4eesu5c032bel3g7b072",  # североаравийские эпиграфические
    "6ssss80nohohdi56k8t63uctge",  # древнеливийские эпиграфические
    "3cso5pe6cd73g79v7su6vulee3",  # южноаравийские эпиграфические (trad)
}

SEMITIC_ROOT_ID = "602trhubjjcbk2ilh4ah25k7pn"
# Parallel traditional Semitic classification subtrees: rendered with their own widths,
# but excluded when summing SEMITIC_ROOT_ID so Semitic speakers are never double-counted.
SEMITIC_PARALLEL_EXCLUDE = {
    "59oljl78tof669sna8ovu0ivsm",  # северосемитские (traditional)
    "5vjvcl10doftiprmdirgsuu7lr",  # южносемитские (traditional)
    "5n3id5f041pdf9gc665nh09tv4",  # прасемитский язык (proto)
}


# Curated approximate L1 (native) speaker counts (order-of-magnitude Ethnologue/Wikipedia figures)
# keyed by verified tree.json node IDs. Reconstructed/extinct nodes explicitly carry 0.
# A comment that names a source and a year marks a figure read in that source on 2026-12-29;
# "via Wikipedia" means the article's infobox or text, which cites the source. Figures without one are older estimates.
DIRECT_SPEAKERS = {
    # Reconstructed / epigraphic non-living roots
    "5n3id5f041pdf9gc665nh09tv4": 0,  # прасемитский язык
    "79k4pcpivqhsph504l8fj6btpl": 0,  # Египетская ветвь (all historical/extinct)

    # --- INDO-EUROPEAN: Indo-Aryan ---
    "551ol4bkjudbueboi4upp3k39r": 345_000_000,  # Хинди (L1)
    "7fg2s1quje3g9kddrivkcdfg7g": 70_000_000,   # Урду
    "4lopdqkfd00f3nrimo823s6nff": 237_000_000,  # Бенгальский язык
    "i96rif592cleijqqjkeij84r6l": 83_000_000,   # Маратхи
    "1pcl7plcbtphos6iolv3kibem7": 31_100_000,   # Панджаби (восточный): India census 2011; Pakistani speakers are under Лахнда
    "7sj1of0johbp7i5mn3jmdqi676": 58_000_000,   # Гуджарати
    "6is7ponesr65ktmuvvaf2v8dua": 52_000_000,   # Бходжпури
    "7sficp6kr0bdqct2fm1p4onvlc": 34_000_000,   # Майтхили
    "rr6rkuqt23viih9n7vilqoram1": 50_000_000,   # Раджастхани
    "1jlv1mpqas1epadmsv2ohd6onu": 38_000_000,   # Авадхи
    "091gsfouk2tjtc6mopnhpfavth": 18_000_000,   # Чхаттисгархи
    "7nb7v858bvki1k7qaibaci7l3i": 35_000_000,   # Ория (одиа)
    "c62ev0ce4ac29qgnec9bag272o": 36_100_000,   # Синдхи: Pakistan census 2023, table 11 (34.40M) and India census 2011 via Wikipedia (1.68M, without Kutchi)
    "j4n61n735pfbd6br3de1npbv74": 16_000_000,   # Непальский язык
    "68s2s4hveguglpu0c6q1614bds": 16_000_000,   # Сингальский язык
    "58ihu3olp63sgieab5n4712rgh": 15_000_000,   # Ассамский язык
    "5usbpb10r7j0up8fisqkidkugn": 7_000_000,    # Кашмири
    "iujfgdudbmsmmv4r05tri205nh": 2_300_000,    # Конкани
    "1gl7a0et88khrsen91n9ktq2e8": 2_600_000,    # Догри
    "9bsgbjidog5rkubg415ld3rd6a": 4_500_000,    # Цыганский (ромский)
    "60bl1td2s79nps1vk4o2ajhq7r": 350_000,      # Мальдивский язык
    "19pmbjl1ndpri4ob8b91167i46": 88_900_000,  # Западный панджаби: Pakistan census 2023, table 11 ("Punjabi")
    "71dn6gdt68v13krfgiqefkigmi": 28_800_000,  # Сирайки: Pakistan census 2023, table 11
    "2mkfquts3pbrdiqit2ogro8t53": 5_600_000,  # Хиндко: Pakistan census 2023, table 11
    "5e2ra9okiv5q9fbeof4t02ss4m": 2_500_000,  # Пахари-потвари: Lothers & Lothers 2010, "well over 2.5 million" in Pakistan via Wikipedia
    "5kcskd3pkbd7crfbsh0g7ikakr": 12_700_000,  # Магахи: India census 2011 via Wikipedia
    "1k77eaga2etu2g83itlg8t1u4s": 1_080_000,  # Ангика: Ethnologue 26 via Wikipedia, 2024; official figure, known to be an undercount
    "ngu1qa3f9t7nuti6bpif9jbvl8": 10_400_000,  # Бхили: India census 2011 via Wikipedia (Bhili/Bhilodi with Wagdi and other varieties)
    "sh679m54lkdo99uank3en3j9vq": 1_860_000,  # Кхандеши: India census 2011 via Wikipedia
    "9g4c9ojhd89u9gluikv2sqdnvg": 1_030_000,  # Каччи: India census 2011 via Wikipedia; India only
    "0qfvlj5j0ed0geedig35ro1ujt": 1_230_000,  # Гуджури: India census 2011 via Wikipedia; India only
    "mb8s3l0o5pioac5pfjg9upo92g": 2_480_000,  # Гархвали: India census 2011 via Wikipedia
    "3qacqp5o60tififd95k1vsgh33": 2_080_000,  # Кумаони: India census 2011 via Wikipedia
    "b3021nq9aipj9qce31e3090ver": 1_120_000,  # Кангри: India census 2011 via Wikipedia
    "156203jtve241d6o7humg8fp9u": 1_100_000,  # Шина: Ethnologue via Wikipedia, 2018; the article names no edition
    "244vcjfei37pkthkfsa1ri5fna": 1_040_000,  # Кохистани: Pakistan census 2023, table 11 ("Kohistani", may include neighbouring languages)

    # --- INDO-EUROPEAN: Iranian ---
    "6sqoigbg25jumjd98265ag5pl3": 93_200_000,   # Персидский язык: Ethnologue 28 via Wikipedia, 2023-2024; Iranian Persian 65.4M, Dari 15.2M and Tajik 10.5M, plus Aimaq 1.89M and Judeo-Tajik 0.12M, which that figure leaves out
    "3hghvlltpl1focsvi38ghc3n4c": 15_200_000,   # Дари: Ethnologue 28 via Wikipedia, 2024
    "6ra8os6qp6b4c65713ou18d3iq": 10_500_000,   # Таджикский язык: Ethnologue 28 via Wikipedia, 2022-2023
    "00udbth31cv0snrbcgrlu3tv1m": 45_000_000,   # Пушту
    "6emtp8kddfjed3p481hgn6vq8v": 16_000_000,   # Курманджи
    "7u95ho5gmbnlklr1kie5rrpuq7": 7_500_000,    # Сорани
    "25jp8s89onmo9fq5200lepei83": 3_000_000,    # Южнокурдский
    "3fr8ockbt405oambrm9idvbr5u": 8_500_000,    # Белуджский
    "6g6g0pbrcgl23cevjraltkda7v": 3_500_000,    # Мазандеранский
    "59tlmc49u910g1etjivd1gau95": 3_000_000,    # Гилянский
    "32g350eknd0br2g06tf847ecmr": 1_000_000,    # Талышский
    "2sedh5i7o6ku908dv7o3n14a95": 5_000_000,  # Хазарейский: Ethnologue 28 via Wikipedia, 2023
    "3s6ii2d3pj6fu54124eba20rvr": 1_480_000,  # Зазаки: Ethnologue 25 via Wikipedia, 2022
    "7jdrg4arfmsn4sunfinloq4olo": 2_000_000,  # севернолурский: Encyclopaedia Iranica 2012, lower bound of "2 to 3 million"
    "6m98fs218c7t4rc6lq42o9979i": 1_000_000,  # южнолурский: Encyclopaedia Iranica 2012, "close to a million"
    "75f4d5qmtjhk1c342rh0nmvoap": 1_000_000,  # Бахтиярский: Encyclopaedia Iranica 2012, "over a million"
    "1bs92qfp1s4tu2jajg3e7n6p8i": 580_000,      # Осетинский язык

    # --- INDO-EUROPEAN: Italic / Romance ---
    "ih8ml7aprbk3jb1khpbntfdh8h": 485_000_000,  # Испанский (кастильский)
    "vrb83mif2d08l4n0sjse3ansfo": 236_000_000,  # Португальский язык
    "681m554614rigsovnsjbfatuik": 80_000_000,   # Французский язык
    "9rta6aprqmk47gaqf9t51jaejr": 65_000_000,   # Итальянский язык
    "0skna881q7mtumqg0s8mop4jqi": 24_000_000,   # Румынский язык
    "j9u9u2q6ahqdf25feuatkf919p": 9_500_000,    # Каталанский язык
    "rot9qptj425k6riklf6pro1gil": 2_400_000,    # Галисийский язык
    "7pp2ug6d7s6o4h7e6u3o91httc": 1_000_000,    # Сардинский язык
    "m9jrdt4jp59ht66hhkk39uc2pt": 600_000,      # Окситанский язык
    "omqs1g7csbh43g495dd43vggjm": 5_700_000,  # Неаполитанский: Ethnologue 18 via Wikipedia, 2002
    "86m7j0cqjm0ni1ul05u7d2bcul": 4_700_000,  # Сицилийский: Ethnologue 18 via Wikipedia, 2002
    "bovdgkt4f6r58ktec3kdipcqk3": 3_850_000,  # Венетский: Ethnologue 18 via Wikipedia, 2002
    "v7r75740ehgjvbljo0o00scqji": 3_800_000,  # Ломбардский: Ethnologue 18 via Wikipedia, 2002
    "ulu81og37c1n8gtfr25i0ur93q": 2_000_000,  # Пьемонтский: Ethnologue 19 via Wikipedia, 2012

    # --- INDO-EUROPEAN: Germanic ---
    "s7q9bamchi1lnv24a2vilt5mju": 380_000_000,  # Английский язык
    "p194npfjeajsh6o8abvs3p3diu": 76_000_000,   # Немецкий (литературный)
    "k3hc5l342j29srb1u39ddnhtup": 5_000_000,    # Швейцарский немецкий
    "ttar2t00hm8qrne4krp22jvuef": 5_000_000,    # Нижненемецкий
    "ipl10j4ik6etqmgjtbqdgtl6o6": 25_000_000,   # Нидерландский язык
    "pddl79m57hobgo0hf1edm6v40b": 10_000_000,   # Шведский язык
    "sqp88g44n35rdob3ca05ili134": 7_200_000,    # Африкаанс
    "nlv7ue2r26ksgc9k9h6i35e9t9": 6_000_000,    # Датский язык
    "75mii80t69sds700it0m69ic9o": 4_500_000,    # Норвежский (букмол)
    "hekb21d8np639lhdj8h4learc4": 800_000,      # Норвежский (нюнорск)
    "makbskccpss9iig5a1pg0nv1k0": 1_500_000,    # Шотландский (скотс)
    "8luq5c32b018i8466svo897olo": 600_000,      # Идиш
    "estpugvud9aqhc8067p05h5ns0": 400_000,      # Люксембургский язык
    "vhom6kcqgjsihgtoqs8glgvjjd": 400_000,      # Западнофризский язык
    "ruvr29pfq7k100vp4dekap9rij": 360_000,      # Исландский язык
    "tkj7crm0lrm4f4fen2ft8n69jb": 72_000,       # Фарерский язык
    "gnfqbpmso7087n73m6kl2c9eqm": 14_600_000,  # Баварско-австрийские диалекты: Ethnologue 26 via Wikipedia, 2012
    "cn9u5k0j7ueh64l8obcevje9s1": 800_000,  # Лимбургский: Maastricht University 2025

    # --- INDO-EUROPEAN: Balto-Slavic ---
    "54b73c7irr4ekrfr9g74k9vtqb": 150_000_000,  # Русский язык
    "2a0obvnmog4up0us382ckhicab": 40_000_000,   # Польский
    "6ftvqrst3a368qeaf96ds28uhh": 33_000_000,   # Украинский язык
    "691n3j1uqv7e06uut8ceab6gs7": 10_700_000,   # Чешский
    "6b30p34k8ojaofhg6b9sfnn16s": 8_500_000,    # Сербский язык
    "7h4dfc7og56qq7s999jg0a8a25": 7_500_000,    # Болгарский язык
    "639pov1t2qcoea0ai4vq8d9ef5": 5_100_000,    # Белорусский язык
    "744fc3u075g4fe6vtlckq5ckdg": 5_500_000,    # Хорватский язык
    "2rr4340fdmkv4bel4h2g7tslq6": 5_200_000,    # Словацкий
    "16gn4uq59msmr2cqdu0tpbkcr7": 2_500_000,    # Боснийский язык
    "0se825873seta2ijapacisvqo5": 2_500_000,    # Словенский язык
    "5ikvqo4vs2b5cpb38vaqpc73p5": 1_800_000,    # Македонский язык
    "2m3qsfhagmo0bmtbpfbmnoiuu8": 2_800_000,    # Литовский язык
    "4f8hv8m4irp1g7p37ba923fc25": 1_500_000,    # Латышский язык

    # --- INDO-EUROPEAN: Greek, Armenian, Albanian, Celtic ---
    "1np5j0lhrtvq61t6s3pked6uvf": 13_500_000,   # Новогреческий язык
    "6f93gufueofblpoclmpie7l9ok": 6_000_000,    # Армянский язык
    "3j9fiboe5n9c4c080imibm22um": 7_500_000,    # Албанский язык
    "u2od8nq7jnhrfdf6ebvpnnt5uc": 600_000,      # Валлийский язык
    "j1fqb6c481nlnn2eb03pumfmm2": 200_000,      # Бретонский язык
    "80lsig4grg4lu9r7to2lnu1jap": 170_000,      # Ирландский язык
    "1vvpmekddme6pk61tvskl1klrr": 57_000,       # Шотландский гэльский язык

    # --- AFROASIATIC: Semitic (Hetzron & mirrored Traditional) ---
    "6246pmh1703jqvhnmg4rj5oftb": 360_000_000,  # Центральноаравийский ареал (= арабский, Hetzron)
    "02js0iu1rr666fa582o40jls23": 359_000_000,  # современные диалекты (Hetzron)
    "7hdnob2mifujbmqthf6k1a49kh": 1_000_000,    # Арабский литературный язык (Hetzron)
    "6ot6s06p5nvumeni6uc6o7d9ub": 530_000,      # мальтийский язык (Hetzron)
    "37a6cmnvdlcnf73752s185sdmr": 360_000_000,  # арабский (Traditional)
    "0mfqlrme4i4d85i5dfr849oc2m": 1_000_000,    # арабский литературный язык (Traditional)
    "0fclk00ff7kbpckd07f4oj9j0r": 530_000,      # мальтийский язык (Traditional, depth 14)
    "5rgekdch2dvghrciar9akasbrn": 6_000_000,    # современный иврит (Traditional)
    "65q5982r48506eib82qshbtpja": 6_000_000,    # иврит (Hetzron)
    "1r07t3f7nr056vk2n3vdkm3u9f": 35_000_000,   # амхарский (Traditional)
    "9p87tjv5j929ncc6m505110stf": 35_000_000,   # амхарский (Hetzron)
    "272c4h9u82cstjp3cr1vskga2l": 9_500_000,    # тигринья (Traditional)
    "27ead2nasqrgkco07dk3n3t3n3": 9_500_000,    # тигринья (Hetzron)
    "3obb7u0sne011dkvpst5agoou2": 500_000,      # северо-восточные новоарамейские (Traditional)
    "4d8m5efmugrh071cdkrsqbhnar": 500_000,      # новоарамейские языки (Hetzron)
    "6e25eg9scm5eif1v9q9omc41s8": 1_000_000,  # тигре (Traditional): Ethnologue 28 via Wikipedia, 2022-2024
    "rftp867ml63ur3gs0nm9tqvndr": 1_000_000,  # тигре (Hetzron): Ethnologue 28 via Wikipedia, 2022-2024
    "5260ork33gaus9tfak9563gm0r": 881_000,  # селти (Traditional): Ethiopia census 2007 in Ethnologue 27 via Wikipedia
    "1t709u81si6dvdsruphslmf02a": 3_700_000,  # харари, аргобба, гураге (Hetzron): sum of Sebat Bet Gurage 2.47M (2022), Silt'e 0.88M (2007), Soddo 0.26M (1994), Harari 0.03M (2007), Argobba 0.04M (2007), Ethnologue via Wikipedia

    # --- AFROASIATIC: Chadic, Cushitic, Berber, Omotic ---
    "52msbfhjsg5tuptujp8ih7hovn": 54_000_000,   # хауса
    "3d1h64psa4efq8bj4a0tnc7p83": 38_000_000,   # оромо
    "5upkvna1tk75t4blbiffmv743u": 22_000_000,   # сомали
    "4mb82gthamhmptrmrefc8q95kd": 4_500_000,    # сидамо
    "1p8jve2bslgotrrbiivcd43rlu": 2_200_000,    # афар
    "0fqhnrrjkqldrerrobvqqqhn6p": 1_600_000,    # хадия
    "17alb2sjeq1aj4skooh70nvk6v": 800_000,      # камбата
    "47mtf956h0jm4j14l953v3fp59": 8_000_000,    # шильхские/ташельхайт
    "78rk1gs5sm08nmoj39lg469bb4": 6_000_000,    # кабильские
    "50a2fcbnv8s0dco0bodsi7ugc5": 5_000_000,    # тамазигхт/бераберские
    "6b6haq871tj1nhkq3a2epgju9i": 4_500_000,    # северомарокканские (рифский)
    "5imhnok7g5apa9fqie0og9q3m8": 3_500_000,    # южноберберские/туарегские
    "7mif0afq86ulvuf2826bmtev8a": 2_500_000,    # североалжирские (шавия)
    "2forpj07a5q05v8dq8o78jme6c": 2_760_000,  # бедауйе: Ethnologue 27 via Wikipedia, 2022-2023
    "21nt50pk7947gcm9k506os75tl": 1_400_000,  # дараса (гедео): Ethnologue 25 via Wikipedia, 2018
    "7aknquohpu3rblfhtj3rmh3c3b": 2_700_000,  # веламо (волайта): Ethnologue 27 via Wikipedia, 2022
    "68cihhv5dd28519bkrs2o9co1g": 1_600_000,  # гему (гамо): Ethnologue 27 via Wikipedia, 2007-2018
    "7off57erb0e79jimushb2s7b5g": 834_000,  # кефа: Ethiopia census 2007 via Wikipedia

    # --- KARTVELIAN ---
    "a72n214r7pes6oh713u2q5t1vi": 4_000_000,    # Грузинский язык
    "c36nirf4eaieolfof9k03030i0": 400_000,      # Мегрельский язык
    "kb4bjikh0806dnukh5mi1ohi0r": 130_000,      # Лазский язык
    "va8lj4oo00q8m6dmof9lkhm1pe": 30_000,       # Сванский язык

    # --- ALTAIC: Turkic, Japonic, Koreanic, Mongolic, Tungusic ---
    "1jh797dchj1larjlk7hvuo0pvn": 84_000_000,   # турецкий
    "5ud062ldje2lu5sd39s3boej14": 34_000_000,   # узбекский
    "7abflascobgs2pe60ul2svrmi5": 28_000_000,   # азербайджанский
    "25k6obor3k7h0sd6av0d53ljjf": 16_000_000,   # казахский
    "0uduipqen2h7clvo5jolpmp0t9": 11_000_000,   # уйгурский
    "1ghjbg7ulqe638r08h47l9oi23": 7_500_000,    # туркменский
    "7q0088h4s26n0qgpr77l6s2d42": 1_020_000,  # кашкайский: Ethnologue 26 via Wikipedia, 2021
    "7bn4m5e5tdv6osgsl434suun8a": 5_200_000,    # киргизский
    "4lqo3g86ph8ndb9mrfr68370nc": 5_200_000,    # татарский
    "69ek4pll543v79t7d4aqgbb381": 1_200_000,    # башкирский
    "4i5dcru2il0jb3tjrruh5lrotk": 1_000_000,    # чувашский
    "2fu15k8h2if51f535cdp4pttse": 600_000,      # каракалпакский
    "52nlr0tdp33ca0iip51n01jeon": 450_000,      # кумыкский
    "2f8hg5bkmn7kvkm477amk3idl6": 450_000,      # якутский
    "4er6lstg8g16hmjedj5khhjl8r": 480_000,      # крымскотатарский
    "24phu3thasq5gtlset20jcm8sf": 310_000,      # карачаево-балкарский
    "22hjg9ej5ai09g5gd5psa5rjuf": 280_000,      # тувинский
    "3jcldf3creum7roseq6orahbee": 150_000,      # гагаузский
    "0vpie6036npadqfl8c8lltktn4": 90_000,       # ногайский
    "18plj9eq0agdah0ejtacvgq7tq": 43_000,       # хакасский
    "4mlstu5f59f0ehq78avinpntbo": 124_000_000,  # японский язык
    "7co50hhh24la9dnhhuqg976c19": 81_000_000,   # Корейский язык
    "00sejg0ormjodvr62cf5h8gtm1": 5_700_000,    # современный монгольский язык
    "6jqrn7rl0r8if2qn1qmmmdggt3": 330_000,      # бурятский язык
    "jk8s7mqq6jp1mcmt4uiesgdi7d": 360_000,      # Ойратский язык
    "85qv6a44mpthgrg7agl1693qdm": 80_000,       # Калмыцкий язык
    "477ajlf60lndff8rhbqoth6lc3": 150_000,      # монгорский язык
    "1g4sbgtn8f9ji8i49429so78lu": 96_000,       # даурский язык
    "7j2v59rqoe83gvru0bv5njbrsm": 16_000,       # Эвенкийский язык
    "3vd3mc47d10rhlekq9i0vjndqg": 5_600,        # Эвенский язык
    "06f2aao2sa4o7s6djj0bjasi1i": 1_400,        # Нанайский язык
    "33njjhu7a9mu5jmud4busdd6nl": 20,           # Маньчжурский язык

    # --- DRAVIDIAN ---
    "1kpfueqhr7iq5rdjs3jr5d1ejh": 83_000_000,   # Телугу
    "sdjlukihnhr8lcoi9d1glu1ff9": 78_000_000,   # Тамильский язык
    "b85r1gq6ka181jlg1740qp65ic": 44_000_000,   # Каннада
    "gjc1lq5qi1kpq1h6re3fu1jugc": 38_000_000,   # Малаялам
    "duli1gguk69v772cf72e7ej3s5": 3_000_000,    # Гонди
    "rtmhc0qf97va5aija9hupdvar0": 2_800_000,    # Брауи
    "luln3iii1libc6uk8gomnggs5v": 2_100_000,    # Курух
    "stiit84um13ft355ot4p0uqnqk": 1_850_000,    # Тулу
    "cbfc3or2c09shknvursdqtdpg2": 941_000,  # Куи: India census 2011 via Wikipedia
    "ne28hemvl66amns5c9gfndn64s": 120_000,      # Кодагу
    "thso8g6icad67bitien07mfo5v": 135_000,      # Бадага

    # --- URALIC ---
    "4qq746esknv9mu52dktk4msi2o": 13_000_000,   # Венгерский язык
    "r4n4ee3e5rcvs6srd4s5guflf0": 5_500_000,    # Финский язык
    "ttebtejlmvokd42kc43lav1md8": 1_100_000,    # Эстонский язык
    "2fhheaqudpvug9d1jo7cfm1lah": 300_000,      # Эрзянский язык
    "uie5gnkb8no47o505647agris2": 360_000,      # Луговомарийский
    "ajuash1ul98nj0lq4ba0hh19rm": 320_000,      # Удмуртский язык
    "mj2esp8lhs5mn8grn8n9bfqtsv": 160_000,      # Коми-зырянский язык
    "iif59kivlujsfs8r9o0l72i4gt": 130_000,      # Мокшанский язык
    "9r68t3g36mvmh1arpq0ek47l3e": 63_000,       # Коми-пермяцкий язык
    "5de0tok3kv95ukh3vvrhn5s665": 22_000,       # Ненецкий язык
    "n2bacm40n7a1ogl8knh3hvquk9": 25_000,       # Северносаамский язык
    "16t1inapdtbkgtph1ks1l54i21": 25_000,       # Карельский язык
    "hu431mjg2271f320jobhv9cf7t": 23_000,       # Горномарийский язык
    "uoqeos96m5lb8cvt47ddju8h25": 9_600,        # Хантыйский язык
    "ggq5a9ehsv0g0mk1lkgqrhr4gq": 940,          # Мансийский язык
    "1u3u0kv05r2i8dp46frrbdk839": 125,          # Нганасанский язык

    # --- ESKIMO-ALEUT ---
    "9ipftmgtg054hn80uote44deui": 57_000,       # Гренландский язык
    "tv018jtm7gcnpqsc6gk350j8kl": 40_000,       # Инуктитут
    "q3mp60mm252bcmtvvk9j00l8ob": 600,          # Инувиалуктун
    "f43cb4e4cbtba4qalm7b9v6g50": 150,          # Алеутский язык
    "f6r13dmkqi2d348mug9ghn2dki": 50,           # Науканский язык

    # --- ADDED FROM GLOTTOLOG ---
    # Creole languages
    "glottolog000000000hait1244": 13_200_000,  # Гаитянский креольский язык: Ethnologue 27 via Wikipedia, 2020
    "glottolog000000000mori1278": 1_110_000,  # Маврикийский креольский язык: Mauritius census 2022: 90.0% of 1,235,260 people speak only Creole at home
    "glottolog000000000reun1238": 560_000,  # Реюньонский креольский язык: Ethnologue 18 via Wikipedia, 1987
    "glottolog000000000sese1246": 100_000,  # Сейшельский креольский язык: APiCS 2013, "ca. 100,000" with the diaspora, virtually all native
    "glottolog000000000nige1257": 4_650_000,  # Нигерийский пиджин / нигерийский креольский язык: Ethnologue 26 via Wikipedia, 2020; native speakers only
    "glottolog000000000jama1262": 3_200_000,  # Ямайский креольский язык: Ethnologue 18 via Wikipedia, 2000-2001
    "glottolog000000000krio1253": 856_000,  # Крио: Ethnologue 27 via Wikipedia, 2021; native speakers only
    "glottolog000000000creo1235": 711_000,  # Гайанский креольский язык: Ethnologue 25 via Wikipedia; Guyana 643,000 (2021) and Suriname 68,000 (2018)
    "glottolog000000000baja1265": 257_000,  # Баджанский язык: Ethnologue 25 via Wikipedia, 2018
    "glottolog000000000baha1260": 250_000,  # Багамский креольский язык: APiCS 2013, "ca. 250,000", virtually all native
    "glottolog000000000anti1245": 151_000,  # Восточнокарибский креольский язык: Ethnologue 18 via Wikipedia, 2001-2011
    "glottolog000000000tokp1240": 126_000,  # Ток-писин: Ethnologue 25 via Wikipedia, 2004-2016; native speakers only
    "glottolog000000000vinc1243": 108_000,  # Винсентский креольский язык: Ethnologue 24 via Wikipedia, 2016
    "glottolog000000000piji1239": 102_000,  # Пиджин Соломоновых Островов / пиджин: Solomon Islands census 2019, first language learnt, people aged 5 and over
    "glottolog000000000kabu1256": 871_000,  # Кабувердьяну: Ethnologue 19 via Wikipedia, 2017
    "glottolog000000000uppe1455": 345_000,  # Гвинейский креольский язык: Ethnologue 27 via Wikipedia, 2013-2022; native speakers only
    "glottolog000000000papi1253": 300_000,  # Папьяменто: APiCS 2013, "c. 300,000", virtually all native
    "glottolog000000000chav1241": 406_000,  # Чабакано: Zamboanga variety, 2010, via Wikipedia
    # Indo-Aryan
    "glottolog000000000sylh1242": 10_000_000,  # Силхетский язык: Ethnologue 25 via Wikipedia, 2003-2017; Ethnologue counts it apart from Bengali, so the figure of Bengali most likely leaves it out
    "glottolog000000000sadr1248": 5_110_000,  # Нагпури / садри: India census 2011, Sadan/Sadri 4,345,677 and Nagpuria 763,014
    "glottolog000000000rohi1238": 3_510_000,  # Рохинджа: Ethnologue 29 via Wikipedia, 2017-2024
    "glottolog000000000samb1325": 2_630_000,  # Самбалпури / косли: India census 2011
    "glottolog000000000nima1243": 2_310_000,  # Нимади: India census 2011
    "glottolog000000000halb1244": 765_000,  # Халби: India census 2011
    "glottolog000000000chak1266": 712_000,  # Чакма: Bangladesh census 2022 via Wikipedia (483,299, ethnic Chakma) and India census 2011 (228,281)
    "glottolog000000000doty1234": 495_000,  # Дотели: Nepal census 2021
    "glottolog000000000kudm1238": 311_000,  # Кудмали: India census 2011, "Kurmali Thar"
    "glottolog000000000sirm1239": 107_000,  # Сирмаури: India census 2011
    "glottolog000000000bhil1253": 753_000,  # Бхилали: India census 2011
    "glottolog000000000rath1242": 359_000,  # Ратви-барели: Ethnologue 25 via Wikipedia, 2011
    "glottolog000000000kala1373": 142_000,  # Гаври: Sagar & Malone 2025 via Wikipedia
    "glottolog000000000lamb1269": 4_860_000,  # Ламбади: India census 2011, Lamani/Lambadi 3,276,548 and Banjari 1,581,271
    "glottolog000000000shek1243": 3_000_000,  # Шекхавати: Ethnologue 25 via Wikipedia, 2002
    "glottolog000000000mewa1250": 1_950_000,  # Мевати: India census 2011 (856,643) and Pakistan census 2023, table 11 (1,094,219)
    "glottolog000000000bagr1243": 1_890_000,  # Багри: India census 2011, Bagri 1,656,588 and Bagri Rajasthani 234,227
    "glottolog000000000balk1252": 603_000,  # Балканские диалекты цыганского языка: Ethnologue 25 via Wikipedia, 2013; native speakers only
    "glottolog000000000vlax1238": 538_000,  # Влашские диалекты цыганского языка: Ethnologue 19 via Wikipedia, 2002-2014
    "glottolog000000000sint1235": 210_000,  # Синти: Ethnologue 19 via Wikipedia, 2000-2014
    "glottolog000000000carp1235": 152_000,  # Карпатские диалекты цыганского языка: Ethnologue 18 via Wikipedia, 2001 and 2011; Czech Republic, Slovakia and Ukraine
    # Iranian
    "glottolog000000000aima1241": 1_890_000,  # Аймакский диалект: Ethnologue 25 via Wikipedia, 2017-2019
    "glottolog000000000bukh1238": 118_000,  # Еврейско-таджикский диалект: Ethnologue 25 via Wikipedia, 2018-2019
    # Germanic, Greek
    "glottolog000000000riog1239": 1_225_000,  # Риограндский хунсрюкский диалект: Altenhofen & Morello 2018 in Schmitt 2024 (Contingentia 12.2); an estimate for Brazil
    "glottolog000000000main1267": 4_910_000,  # Майнфранкские диалекты: Ethnologue 18 via Wikipedia, 2006
    "glottolog000000000vlaa1240": 1_420_000,  # Западнофламандские диалекты: Ethnologue 18 via Wikipedia, 1998
    "glottolog000000000gron1242": 262_000,  # Гронингенский диалект: survey of 2003 (Bloemhoff et al. 2013) in the Mercator wiki: 45.6% of 574,500 inhabitants of Groningen use it at home
    "glottolog000000000cypr1249": 700_000,  # Кипрский диалект греческого языка: Cyprus census 2011 via Wikipedia; all varieties of Greek in Cyprus
    # Turkic
    "glottolog000000000nort2697": 9_230_000,  # североазербайджанский: Ethnologue 22 via Wikipedia, 2011
    "glottolog000000000sout2699": 4_650_000,  # южноузбекский: Ethnologue via Wikipedia, 2023
    # Afroasiatic
    "glottolog000000000sana1295": 12_600_000,  # севернойеменский диалект: Ethnologue 27 via Wikipedia, 2020
    "glottolog000000000taiz1242": 12_200_000,  # южнойеменский диалект: Ethnologue 27 via Wikipedia, 2021
    "glottolog000000000hadr1236": 5_110_000,  # хадрамаутский диалект: Ethnologue 25 via Wikipedia, 2020
    "glottolog000000000alge1240": 313_000,  # диалект алжирской Сахары: Ethnologue 27 via Wikipedia, 2022
    "glottolog000000000suda1237": 247_000,  # южносуданский арабский пиджин / джуба-арабский: Ethnologue 25 via Wikipedia, 2020; native speakers only
    "glottolog000000000dhof1235": 125_000,  # дофарский диалект: Ethnologue 25 via Wikipedia, 2020
    "glottolog000000000jude1266": 97_000,  # еврейско-иракский диалект: Ethnologue 25 via Wikipedia, 1992-2018
    "glottolog000000000tawa1286": 1_310_000,  # тауллеммет: Ethnologue 27 via Wikipedia, 2021-2022
    "glottolog000000000goem1240": 380_000,  # гоэмаи: Ethnologue 26 via Wikipedia, 2020
    # Dravidian
    "glottolog000000000patt1247": 200_000,  # Паттапу: Ethnologue 26 via Wikipedia, 2013, "200,000 or more"
}

# These languages have a figure of their own, but their speakers are already in the figure of a neighbouring node.
# The atlas shows the figure; the parent's sum leaves it out, so nobody is counted twice.
COUNTED_IN_SIBLING = {
    "omqs1g7csbh43g495dd43vggjm",  # Неаполитанский: the 65M of Italian exceed the population of Italy
    "86m7j0cqjm0ni1ul05u7d2bcul",  # Сицилийский: same
    "u257me8al575bramuufhc0q1me",  # Галло-итальянская подгруппа: same
    "cn9u5k0j7ueh64l8obcevje9s1",  # Лимбургский: the 25M of Dutch cover the Netherlands and Flanders
    "5e2ra9okiv5q9fbeof4t02ss4m",  # Пахари-потвари: the Pakistani census has no such option, speakers in Punjab are returned as Punjabi
    "glottolog000000000bhil1253",  # Бхилали: the figure of Bhili is the census group that includes it
    "glottolog000000000rath1242",  # Ратви-барели: same, the census counts it as Barel within Bhili
    "glottolog000000000kala1373",  # Гаври: the Pakistani census has no such option; "Kohistani" includes 94,892 people in Swat and Upper Dir
    "glottolog000000000main1267",  # Майнфранкские диалекты: the 76M of Standard German cover Germany
    "glottolog000000000vlaa1240",  # Западнофламандские диалекты: the 25M of Dutch cover the Netherlands and Flanders
    "glottolog000000000gron1242",  # Гронингенский диалект: the 5M of Low German include the Dutch Low Saxon area
    "glottolog000000000cypr1249",  # Кипрский диалект греческого языка: the 13.5M of Greek include Cyprus
    "glottolog000000000sana1295",  # севернойеменский диалект: the 360M of Arabic cover it; a sum of a few dialects would understate the groups in between
    "glottolog000000000taiz1242",  # южнойеменский диалект: the 360M of Arabic cover it; a sum of a few dialects would understate the groups in between
    "glottolog000000000hadr1236",  # хадрамаутский диалект: the 360M of Arabic cover it; a sum of a few dialects would understate the groups in between
    "glottolog000000000alge1240",  # диалект алжирской Сахары: the 360M of Arabic cover it; a sum of a few dialects would understate the groups in between
    "glottolog000000000suda1237",  # южносуданский арабский пиджин / джуба-арабский: the 360M of Arabic cover it; a sum of a few dialects would understate the groups in between
    "glottolog000000000dhof1235",  # дофарский диалект: the 360M of Arabic cover it; a sum of a few dialects would understate the groups in between
    "glottolog000000000jude1266",  # еврейско-иракский диалект: the 360M of Arabic cover it; a sum of a few dialects would understate the groups in between
    "0fclk00ff7kbpckd07f4oj9j0r",  # мальтийский язык (Traditional): with the dialects left out it would stand alone in the sums of the Arabic groups; the Semitic total counts it on the Hetzron side
    "0mfqlrme4i4d85i5dfr849oc2m",  # арабский литературный язык (Traditional): same
    "glottolog000000000tawa1286",  # тауллеммет: the figure of the Tuareg group above covers it
    "glottolog000000000patt1247",  # Паттапу: the Indian census does not list it, so its speakers are returned under Tamil or Telugu
}

# The map links many branches to a section of an overview article ("Индоевропейские языки#Славянская_группа").
# The atlas shows an article's lead, so these branches get the article that is about the branch itself.
# Keyed by the section name in the link; a section without its own article keeps the link and shows no lead.
SECTION_ARTICLES = {
    "Египетская ветвь": "Египетский язык",
    "Берберо-канарская ветвь": "Берберо-гуанчские языки",
    "Чадская ветвь": "Чадские языки",
    "Кушитская ветвь": "Кушитские языки",
    "Омотская ветвь": "Омотские языки",
    "Семитская ветвь": "Семитские языки",
    "Нуристанская группа": "Нуристанские языки",
    "Нуристанская подветвь": "Нуристанские языки",
    "Индоарийская группа": "Индоарийские языки",
    "Дардская группа": "Дардские языки",
    "Иранская группа": "Иранские языки",
    "Индоиранская подветвь": "Индоиранские языки",
    "Арийская ветвь": "Индоиранские языки",
    "Фригийская группа †": "Фригийский язык",
    "Армянская группа": "Армянский язык",
    "Греческая группа": "Греческая группа языков",
    "Иллирийская группа": "Иллирийские языки",
    "Фракийская группа †": "Фракийский язык",
    "Палеобалканские языки": "Палеобалканские языки",
    "Славянская группа": "Славянские языки",
    "Балтийская группа": "Балтийские языки",
    "Балто-славянская ветвь": "Балто-славянские языки",
    "Англо-фризская подгруппа": "Англо-фризские языки",
    "Западногерманская группа": "Западногерманские языки",
    "Северогерманская (скандинавская) группа": "Скандинавские языки",
    "Восточногерманская группа †": "Восточногерманские языки",
    "Германская ветвь": "Германские языки",
    "Оскско-умбрская группа †": "Оскско-умбрские языки",
    "Латино-фалискская группа": "Латино-фалискские языки",
    "Романская группа": "Романские языки",
    "Италийская ветвь": "Италийские языки",
    "Кельтская ветвь": "Кельтские языки",
    "Тохарская ветвь †": "Тохарские языки",
    "Анатолийская (хетто-лувийская) ветвь †": "Анатолийские языки",
    "Венетская ветвь †": "Венетский язык (древний)",
}

# Links that lead to a disambiguation page or to an article about something else. None: no article of its own, so no link.
ARTICLE_FIXES = {
    "Гандхари": "Гандхари (язык)",
    "Гонди": "Гонди (язык)",
    "Колами": "Колами (язык)",
    "Конкани": "Конкани (язык)",
    "Малто": "Малто (язык)",
    "Манда (язык)": "Манда (язык, Индия)",
    "Фламандский диалект": "Фламандские диалекты",
    "Баха": None,
    "Кота (язык)": None,
    "Малви": None,
    "Южноаравийские языки": None,
    "Лай (язык)": None,  # the Chin language of Myanmar, not the Chadic one
    "Пантеллерия": None,  # the island
    "Фала (язык)": None,  # redirects to Galician-Asturian
    "Шува": None,  # a surname
}

# The site shows no long dashes, but the map and Wikipedia's article names have them. A dash inside a range or a double
# name becomes a hyphen, and one that leads to a place in a title becomes a comma. In a note it stands for a word or
# another sign, so those phrases are listed here; the exporter warns about a dash that is left.
NOTE_DASHES = {
    "макросемьи — дискуссионные гипотезы": "макросемьи представляют собой дискуссионные гипотезы",
    "† — вымерший язык или группа; (†) — практически вымерший / возрождаемый; ? — спорная": "«†» вымерший язык или группа; «(†)» практически вымерший / возрождаемый; «?» спорная",
    "/ — альтернативные названия": "«/» альтернативные названия",
    "халиджи) — Кувейт": "халиджи): Кувейт",
    "Хецрона — в южносемитских": "Хецрона относились к южносемитским",
    "в украинской диалектологии — как": "в украинской диалектологии как",
    "«оскско-умбрские» — синонимичные названия": "«оскско-умбрские» служат синонимичными названиями",
    "XV — начало XX в.": "с XV до начала XX в.",
    "традиционная письменность — тодо-бичиг": "традиционная письменность: тодо-бичиг",
    "к концу XX — началу XXI века": "к рубежу XX и XXI веков",
    "даурский — консервативный": "даурский представляет собой консервативный",
}
LONG_DASH = re.compile("[–—]")


def title_without_dashes(title: str) -> str:
    title = title.replace("в современном состоянии — ", "в современном состоянии ")
    return LONG_DASH.sub("-", re.sub(r"\s+[–—]\s+", ", ", title))


def note_without_dashes(note: str) -> str:
    for phrase, replacement in NOTE_DASHES.items():
        note = note.replace(phrase, replacement)
    return re.sub(r"(?<=\S)[–—](?=\S)", "-", note)


# English names from the articles' interlanguage links, written by fetch_wiki_titles.py
WIKI_TITLES_EN_PATH = os.path.join(REPO_ROOT, "scripts", "wiki_titles_en.json")
with open(WIKI_TITLES_EN_PATH, encoding="utf-8") as titles_file:
    WIKI_TITLES_EN = {ru: title_without_dashes(en) for ru, en in json.load(titles_file).items() if en}

# Glottolog (https://glottolog.org, CC BY 4.0): codes and endangerment status of the map's nodes, and the languages
# that the map lacks. The matches, places and Russian titles were chosen by hand; update_glottolog.py refreshes the rest.
GLOTTOLOG_PATH = os.path.join(REPO_ROOT, "scripts", "glottolog.json")
with open(GLOTTOLOG_PATH, encoding="utf-8") as glottolog_file:
    GLOTTOLOG = json.load(glottolog_file)

# Glottolog calls these extinct, but they are revived or used in church, so they keep the status they have on the map
REVIVED_OR_LITURGICAL = {
    "e6eekdv7j2afftsed1ljs92sgp",  # Мэнский язык
    "bbscnkm4j65gu6781somkj1loa",  # Корнский язык
    "58hq8drkcchp9u0ch9sjbqh4au",  # Ливский язык (†)
    "5h3d54t945brc3nk9fauibfrs4",  # Церковнославянский язык
}

# Living languages that Glottolog divides into several, treats as a dialect or gives no code on this map.
# Everything else that is a language carries an endangerment status there.
ALSO_LANGUAGES = {
    "17alb2sjeq1aj4skooh70nvk6v",  # камбата
    "3d1h64psa4efq8bj4a0tnc7p83",  # оромо
    "7b1p4srauqd1jpaivmavsulp9r",  # новомандейский язык
    "37a6cmnvdlcnf73752s185sdmr",  # арабский
    "2mkfquts3pbrdiqit2ogro8t53",  # Хиндко
    "rr6rkuqt23viih9n7vilqoram1",  # Раджастхани
    "9bsgbjidog5rkubg415ld3rd6a",  # Цыганский (ромский) язык
    "1bs92qfp1s4tu2jajg3e7n6p8i",  # Осетинский язык
    "00udbth31cv0snrbcgrlu3tv1m",  # Язык пушту/ пашто/ афганский язык
    "3fr8ockbt405oambrm9idvbr5u",  # Белуджский язык
    "134qboom9t0jpi7r16pthp7m32",  # Курдский язык (фактически распался на языки курманджи и сорани)
    "3s6ii2d3pj6fu54124eba20rvr",  # Зазаки (язык заза, димли)
    "6sqoigbg25jumjd98265ag5pl3",  # Персидский язык
    "2spdfd7bcjoh3lf2hfq898dv20",  # Татский язык
    "5dnkipes294s52nloht6orfht2",  # Лурский язык
    "6f93gufueofblpoclmpie7l9ok",  # Армянский язык
    "3j9fiboe5n9c4c080imibm22um",  # Албанский язык
    "ttar2t00hm8qrne4krp22jvuef",  # Нижненемецкий язык (платдойч)
    "estpugvud9aqhc8067p05h5ns0",  # Люксембургский язык
    "k3hc5l342j29srb1u39ddnhtup",  # Швейцарский немецкий
    "8luq5c32b018i8466svo897olo",  # Идиш
    "75mii80t69sds700it0m69ic9o",  # Норвежский язык (букмол)
    "hekb21d8np639lhdj8h4learc4",  # Норвежский язык (нюнорск / западнонорвежские)
    "7pp2ug6d7s6o4h7e6u3o91httc",  # Сардинский язык
    "tmpu899048mr0922sf0b9m664b",  # Эмилиано-романьольский язык
    "jc0s8euujt1e7r2gc77aamq5c4",  # Лотарингский язык
    "e1hnu8el32n22edop1jiu0je1d",  # Бургундский (романский) язык
    "ksf6o4cdtn0662la3hthr4etd8",  # Леонский язык
    "5ud062ldje2lu5sd39s3boej14",  # узбекский (карлукские диалекты)
    "7abflascobgs2pe60ul2svrmi5",  # азербайджанский
    "00sejg0ormjodvr62cf5h8gtm1",  # современный монгольский язык
    "6jqrn7rl0r8if2qn1qmmmdggt3",  # бурятский язык
    "85qv6a44mpthgrg7agl1693qdm",  # Калмыцкий язык
    "3o68ivkhptdlo4jrl0f8l2mn4m",  # сакисимский язык, о-ва Сакисима
    "e60cd0862oimdom208oj3tc2pv",  # хатидзёский язык / диалект Хатидзё
    "duli1gguk69v772cf72e7ej3s5",  # Гонди
    "th752qudlcpca50d0m0334amfo",  # Малто
    "5de0tok3kv95ukh3vvrhn5s665",  # Ненецкий язык
    "e4dsi8tfrvus2ar6v9tle7jh0o",  # Энецкий язык
    "uoqeos96m5lb8cvt47ddju8h25",  # Хантыйский язык
    "ggq5a9ehsv0g0mk1lkgqrhr4gq",  # Мансийский язык
    "mj2esp8lhs5mn8grn8n9bfqtsv",  # Коми-зырянский язык
    "9ipftmgtg054hn80uote44deui",  # Гренландский язык (калааллисут)
}

# Glottolog gives these branches of the map the code of a single language
GROUP_WORDS = re.compile(r"\b(ветвь|группа|языки)\b", re.IGNORECASE)

# The top of the map, where the articles are broader than the nodes
NAMES_EN = {
    "Праностратический/ Ностратический/ Борейский?": "Pra-Nostratic / Nostratic / Borean?",
    "Западно-ностратические языки": "Western Nostratic languages",
    "Восточно-ностратические языки": "Eastern Nostratic languages",
    "Индоевропейские/ ?Индо-хеттские?": "Indo-European / ?Indo-Hittite?",
    "Берберо-канарская ветвь": "Berber-Canarian branch",
    "Арийская ветвь": "Aryan (Indo-Iranian) branch",
    "Греко-фригийско-армянская ветвь": "Greek-Phrygian-Armenian branch",
    "Севернокартвельская (сванская) ветвь": "North Kartvelian (Svan) branch",
    "Южнокартвельская (грузинско-занская) ветвь": "South Kartvelian (Georgian-Zan) branch",
    "Южнодравидийская ветвь (Южнодравидийские I)": "South Dravidian branch (South Dravidian I)",
    "Южно-центральная ветвь (Южнодравидийские II)": "South-Central branch (South Dravidian II)",
    "Центральнодравидийская ветвь": "Central Dravidian branch",
    "Севернодравидийская ветвь": "North Dravidian branch",
    "Эскимосская ветвь": "Eskimo branch",
}

# Articles whose English counterpart has a broader or different subject
NOT_A_NAME = {"Ирула", "Кхо", "Ассирийский новоарамейский язык"}


GROUP_KINDS = (("подветвь", "sub-branch"), ("ветвь", "branch"), ("подгруппа", "subgroup"), ("группа", "group"))


def name_stem(title: str) -> str:
    """Reduce a Russian language name to its stem: "Хеттская подгруппа †" and "Хеттский язык" are both "хетт"."""
    text = re.sub(r"\([^)]*\)", "", title.lower().replace("ё", "е")).split("/")[0]
    text = re.sub(r"\b(язык[аи]?|диалект[ыа]?|наречи[ея]|(под)?группа|(под)?ветвь|говоры?|семья)\b", "", text)
    text = re.sub(r"[^а-яa-z]", "", text)
    return re.sub(r"([сц]ки[йе]|[сц]ка[я]|[сц]кое|ий|ие|ые|ый|ая|ое)$", "", text)


def english_names(title: str, wiki_lang, wiki_title):
    """(name for display, name for search only). An article often covers more than the node that links to it."""
    if title in NAMES_EN:
        return NAMES_EN[title], None
    english = WIKI_TITLES_EN.get(wiki_title) if wiki_lang == "ru" and wiki_title not in NOT_A_NAME else None
    if not english:
        return None, None
    english = re.sub(r"\s*\([^)]*\)$", "", english)
    # A branch often links to the article about its main language; keep the two apart by name
    kind = next((en for ru, en in GROUP_KINDS if re.search(rf"\b{ru}\b", title.lower())), None)
    if kind and english.endswith(" language"):
        english = f"{english.removesuffix(' language')} {kind}"
    return (english, None) if name_stem(title) == name_stem(wiki_title) else (None, english)


def decode_section(fragment: str) -> str:
    # Older links use MediaWiki's dot encoding (.D0.95), newer ones percent encoding
    dotted = re.sub(r"\.([0-9A-F]{2})", r"%\1", fragment)
    return unquote(dotted).replace("_", " ")


def parse_wiki(href: str):
    """Language and title of the article shown on the card, and the address its link opens."""
    if not href or not href.startswith(("http://", "https://")):
        return None, None, None
    parsed = urlparse(href)
    if parsed.netloc not in ("ru.wikipedia.org", "en.wikipedia.org") or not parsed.path.startswith("/wiki/"):
        return None, None, href
    lang = parsed.netloc.split(".")[0]
    linked = unquote(parsed.path[len("/wiki/"):]).replace("_", " ")
    if parsed.fragment:
        title = SECTION_ARTICLES.get(decode_section(parsed.fragment))
        if title is None:
            return lang, None, href  # the section itself is about the branch
    else:
        title = ARTICLE_FIXES.get(linked, linked)
        if title is None:
            return None, None, None
    if title == linked:
        return lang, title, href
    return lang, title, f"https://{lang}.wikipedia.org/wiki/{quote(title.replace(' ', '_'), safe='(),')}"


def clean_display_title(raw: str) -> str:
    return re.sub(r"\s+", " ", raw.replace("\r\n", " ").replace("\n", " ")).strip()

def extract_alt_names(title: str):
    cleaned = title.replace("(†)", "").replace("†", "").replace("?", "").strip()
    parts = [p.strip() for p in cleaned.split("/") if p.strip()]
    return parts if len(parts) > 1 else []

def added_node_id(record: dict) -> str:
    """Links to nodes (#node=...) accept only ids of 26 characters, like those of XMind."""
    return record.get("id") or "glottolog" + record["code"].rjust(17, "0")


def is_leaf(topic) -> bool:
    return topic.find(f"{NS}children") is None


def is_marked_extinct(topic) -> bool:
    title = topic.findtext(f"{NS}title") or ""
    return "†" in title and "(†)" not in title


def apply_glottolog(root_topic) -> dict:
    """Mark extinct languages and insert the missing ones into the topic tree. Returns {node id: Glottolog record}."""
    topics = {topic.attrib["id"]: topic for topic in root_topic.iter(f"{NS}topic")}
    records = dict(GLOTTOLOG["nodes"])
    known = topics.keys() | {added_node_id(r) for r in GLOTTOLOG["added"]}
    unknown = {*records, *(r["parent"] for r in GLOTTOLOG["added"])} - known
    if unknown:
        raise SystemExit(f"scripts/glottolog.json names nodes that the map does not have: {sorted(unknown)}")

    # Languages first: a group that Glottolog calls extinct gets the mark only when all its languages have it
    for tid, record in sorted(records.items(), key=lambda item: not is_leaf(topics[item[0]])):
        title = topics[tid].find(f"{NS}title")
        languages = [t for t in topics[tid].iter(f"{NS}topic") if t is not topics[tid] and is_leaf(t)]
        if (record.get("status") == "extinct" and tid not in REVIVED_OR_LITURGICAL
                and all(is_marked_extinct(t) for t in languages)):
            title.text = title.text.replace("(†)", "†")
            if "†" not in title.text:
                title.text = f"{title.text.strip()} †"

    for record in GLOTTOLOG["added"]:
        parent = topics[record["parent"]]
        children = parent.find(f"{NS}children")
        if children is None:
            children = ET.SubElement(parent, f"{NS}children")
        attached = children.find(f"{NS}topics")
        if attached is None:
            attached = ET.SubElement(children, f"{NS}topics")
        topic = ET.SubElement(attached, f"{NS}topic", id=added_node_id(record))
        extinct = record.get("status") == "extinct"
        ET.SubElement(topic, f"{NS}title").text = record["title"] + (" †" if extinct else "")
        if "wiki" in record:
            topic.set(XLINK_HREF, "https://ru.wikipedia.org/wiki/" + quote(record["wiki"].replace(" ", "_"), safe="(),"))
        if "note" in record:
            ET.SubElement(ET.SubElement(topic, f"{NS}notes"), f"{NS}plain").text = record["note"]
        topics[topic.attrib["id"]] = topic
        records[topic.attrib["id"]] = {**record, "added": True}
    return records


def mark_living_languages(nodes: dict) -> int:
    """Set isLanguage on the living languages, so that the page can list them apart from groups and dialects."""
    listed = set()
    for tid, node in nodes.items():
        chosen_by_hand = tid in ALSO_LANGUAGES or tid in REVIVED_OR_LITURGICAL
        living_in_glottolog = node.get("glottologStatus") not in (None, "extinct") and not GROUP_WORDS.search(node["title"])
        if node["status"] == "extinct" or not (chosen_by_hand or living_in_glottolog):
            continue
        # The two Semitic classifications hold the same languages: list each of them once
        name = (node.get("glottocode"), re.sub(r"\W", "", node["title"]).lower())
        if name in listed:
            continue
        listed.add(name)
        node["isLanguage"] = True
    return len(listed)


def main():
    with zipfile.ZipFile(XMIND_PATH, "r") as z:
        root = ET.fromstring(z.read("content.xml"))
    sheet = root.find(f"{NS}sheet")
    root_topic = sheet.find(f"{NS}topic")
    glottolog = apply_glottolog(root_topic)

    nodes = {}

    def walk(el, parent_id=None, depth=0, macro="root", family_id=None, in_extinct_container=False):
        tid = el.attrib["id"]
        if tid == WEST_ID:
            macro = "west"
        elif tid == EAST_ID:
            macro = "east"
        if tid in FAMILY_META:
            family_id = tid

        raw_title = (el.findtext(f"{NS}title") or "").strip()
        title = title_without_dashes(clean_display_title(raw_title))
        href = el.attrib.get(XLINK_HREF, "")
        wiki_lang, wiki_title, wiki_url = parse_wiki(href)
        note = note_without_dashes((el.findtext(f"{NS}notes/{NS}plain") or "").strip())
        markers = [m.attrib.get("marker-id", "") for m in el.findall(f"{NS}marker-refs/{NS}marker-ref")]
        style_tag = STYLE_LABELS.get(el.attrib.get("style-id", ""), None)

        has_endangered = "(†)" in title
        has_extinct = ("†" in title) and not has_endangered
        if has_extinct or in_extinct_container:
            status = "extinct"
        elif has_endangered:
            status = "endangered"
        else:
            status = "living"

        uncertain = "?" in title
        children_els = el.findall(f"{NS}children/{NS}topics/{NS}topic")
        child_ids = []
        next_extinct_container = in_extinct_container or (tid in EXTINCT_DIALECT_CONTAINERS)

        descendants = 0
        extinct_desc = 0
        endangered_desc = 0

        for ch in children_els:
            cid, c_desc, c_ext, c_end = walk(
                ch, tid, depth + 1, macro, family_id, next_extinct_container
            )
            child_ids.append(cid)
            descendants += 1 + c_desc
            extinct_desc += (1 if nodes[cid]["status"] == "extinct" else 0) + c_ext
            endangered_desc += (1 if nodes[cid]["status"] == "endangered" else 0) + c_end

        nodes[tid] = {
            "id": tid,
            "parentId": parent_id,
            "children": child_ids,
            "title": title,
            "altNames": extract_alt_names(title),
            "depth": depth,
            "macro": macro,
            "familyId": family_id,
            "status": status,
            "uncertain": uncertain,
            "isLeaf": len(child_ids) == 0,
            "descendants": descendants,
            "extinctDescendants": extinct_desc,
            "endangeredDescendants": endangered_desc,
            "note": note,
            "wikiUrl": wiki_url,
            "wikiLang": wiki_lang,
            "wikiTitle": wiki_title,
            **{key: value for key, value in zip(("titleEn", "wikiEn"), english_names(title, wiki_lang, wiki_title)) if value},
            "style": style_tag,
            "markers": markers,
        }
        return tid, descendants, extinct_desc, endangered_desc

    root_id, _, _, _ = walk(root_topic)

    for tid, record in glottolog.items():
        node = nodes[tid]
        if "code" in record:
            node["glottocode"] = record["code"]
        if "status" in record:
            node["glottologStatus"] = record["status"]
        if record.get("added"):
            node["added"] = True
        if "titleEn" not in node:
            node["titleEn"] = record.get("titleEn") or re.sub(r"\s*\([^)]*\)$", "", record["name"])

    # Bottom-up L1 speaker aggregation (avoids double-counting Semitic parallels, sub-dialects & COUNTED_IN_SIBLING).
    # Only figures from DIRECT_SPEAKERS count. speakersKind says what speakersTotal is:
    #   direct      a figure given for this node
    #   aggregated  the sum of the figures below it
    #   subdialect  no figure of its own: the speakers are counted in a parent node
    #   unknown     no figure at all; the atlas says so instead of showing a number
    #   extinct     no speakers
    def aggregate_speakers(tid, ancestor_has_direct=False):
        n = nodes[tid]
        n["speakers"] = 0
        n["speakersTotal"] = 0
        if n["status"] == "extinct":
            n["speakersKind"] = "extinct"
            # It has no speakers itself, but its living descendants count in the groups above it
            living = 0
            for cid in n["children"]:
                c_val = aggregate_speakers(cid, True)
                if cid not in COUNTED_IN_SIBLING:
                    living += c_val
            return living

        direct = DIRECT_SPEAKERS.get(tid) or None
        total = 0
        parallel = 0
        for cid in n["children"]:
            c_val = aggregate_speakers(cid, ancestor_has_direct or direct is not None)
            if tid == SEMITIC_ROOT_ID and cid in SEMITIC_PARALLEL_EXCLUDE:
                parallel += c_val
            elif cid in COUNTED_IN_SIBLING:
                continue
            else:
                total += c_val
        # Both Semitic classifications hold the same languages: take the fuller count, never their sum.
        # Only the fuller side counts, so a figure given on one side needs its counterpart on the other.
        total = max(total, parallel)

        if direct is not None:
            n["speakers"] = direct
            n["speakersTotal"] = max(direct, total)
            n["speakersKind"] = "direct"
        elif total > 0:
            n["speakersTotal"] = total
            n["speakersKind"] = "aggregated"
        else:
            n["speakersKind"] = "subdialect" if ancestor_has_direct else "unknown"
        return n["speakersTotal"]

    aggregate_speakers(root_id)
    living_languages = mark_living_languages(nodes)

    relationships = []
    for r in sheet.findall(f"{NS}relationships/{NS}relationship"):
        relationships.append({
            "id": r.attrib["id"],
            "end1": r.attrib["end1"],
            "end2": r.attrib["end2"],
        })

    # Compute summary counts
    all_vals = list(nodes.values())
    counts = {
        "total": len(all_vals),
        "leaves": sum(1 for n in all_vals if n["isLeaf"]),
        "living": sum(1 for n in all_vals if n["status"] == "living"),
        "extinct": sum(1 for n in all_vals if n["status"] == "extinct"),
        "endangered": sum(1 for n in all_vals if n["status"] == "endangered"),
        "archival": sum(1 for n in all_vals if n["status"] in ("extinct", "endangered")),
        "uncertain": sum(1 for n in all_vals if n["uncertain"]),
        "withNotes": sum(1 for n in all_vals if n["note"]),
        "withWiki": sum(1 for n in all_vals if n["wikiUrl"]),
        "added": sum(1 for n in all_vals if n.get("added")),
        "livingLanguages": living_languages,
        "withGlottocode": sum(1 for n in all_vals if "glottocode" in n),
        "relationships": len(relationships),
        "maxDepth": max(n["depth"] for n in all_vals),
        "speakersTotal": nodes[root_id]["speakersTotal"],
    }

    for n in all_vals:
        if LONG_DASH.search(f"{n['title']} {n['note']} {n.get('titleEn')}"):
            print(f"WARNING: a long dash is left in the texts of {n['id']} ({n['title']}); see NOTE_DASHES")

    families = []
    for fid, meta in FAMILY_META.items():
        f_nodes = [n for n in all_vals if n["familyId"] == fid]
        families.append({
            "id": fid,
            **meta,
            "totalNodes": len(f_nodes),
            "leafNodes": sum(1 for n in f_nodes if n["isLeaf"]),
            "extinctNodes": sum(1 for n in f_nodes if n["status"] == "extinct"),
            "endangeredNodes": sum(1 for n in f_nodes if n["status"] == "endangered"),
            "livingNodes": sum(1 for n in f_nodes if n["status"] == "living"),
            "speakersTotal": nodes[fid]["speakersTotal"],
        })

    payload = {
        "meta": {
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "sourceFile": "origin.of.languages.xmind",
            "glottologEdition": GLOTTOLOG["edition"],
            "rootId": root_id,
            "westId": WEST_ID,
            "eastId": EAST_ID,
            "counts": counts,
        },
        "families": families,
        "relationships": relationships,
        "nodes": nodes,
    }

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))

    # The page states the counts in its texts, so that search engines and readers without JavaScript see them
    for name in ("index.html", os.path.join("js", "i18n.js")):
        with open(os.path.join(REPO_ROOT, "web", name), encoding="utf-8") as page:
            text = re.sub(r"(?<=\d)[\s,](?=\d{3})", "", page.read())
        for key in ("total", "archival"):
            if str(counts[key]) not in text:
                print(f"WARNING: web/{name} does not mention the current number of nodes ({key}: {counts[key]})")
        for number, line in enumerate(text.split("\n"), 1):
            stated = set(re.findall(r"\b\d{4}\b", line)) - {str(counts["total"])}
            if re.search(r"Wikipedia|Википеди", line) and stated and str(counts["withWiki"]) not in stated:
                print(f"WARNING: web/{name}:{number} states another number of Wikipedia articles (withWiki: {counts['withWiki']})")

    size_kb = os.path.getsize(OUT_PATH) / 1024
    print(f"Exported {OUT_PATH} ({size_kb:.1f} KB)")
    print("Counts:", json.dumps(counts, ensure_ascii=False))
    for fam in families:
        print(f"  {fam['nameRu']}: total={fam['totalNodes']}, living={fam['livingNodes']}, extinct={fam['extinctNodes']}, endangered={fam['endangeredNodes']}, speakers={fam['speakersTotal']:,}")

if __name__ == "__main__":
    main()
