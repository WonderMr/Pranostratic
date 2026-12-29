/**
 * Multilingual UI catalog covering living languages across all 7 families of the map,
 * with RTL support and live Wikipedia langlinks integration.
 */

export const MAP_UI_LANGUAGES = [
  // Indo-European
  { code: 'ru', native: 'Русский', label: 'Russian', familyKey: 'indoeuropean', dir: 'ltr', nodeId: '54b73c7irr4ekrfr9g74k9vtqb' },
  { code: 'en', native: 'English', label: 'Английский', familyKey: 'indoeuropean', dir: 'ltr', nodeId: 's7q9bamchi1lnv24a2vilt5mju' },
  { code: 'de', native: 'Deutsch', label: 'Немецкий', familyKey: 'indoeuropean', dir: 'ltr', nodeId: 'p194npfjeajsh6o8abvs3p3diu' },
  { code: 'fr', native: 'Français', label: 'Французский', familyKey: 'indoeuropean', dir: 'ltr', nodeId: '681m554614rigsovnsjbfatuik' },
  { code: 'es', native: 'Español', label: 'Испанский', familyKey: 'indoeuropean', dir: 'ltr', nodeId: 'ih8ml7aprbk3jb1khpbntfdh8h' },
  { code: 'it', native: 'Italiano', label: 'Итальянский', familyKey: 'indoeuropean', dir: 'ltr', nodeId: '9rta6aprqmk47gaqf9t51jaejr' },
  { code: 'pt', native: 'Português', label: 'Португальский', familyKey: 'indoeuropean', dir: 'ltr', nodeId: 'vrb83mif2d08l4n0sjse3ansfo' },
  { code: 'uk', native: 'Українська', label: 'Украинский', familyKey: 'indoeuropean', dir: 'ltr', nodeId: '6ftvqrst3a368qeaf96ds28uhh' },
  { code: 'pl', native: 'Polski', label: 'Польский', familyKey: 'indoeuropean', dir: 'ltr', nodeId: '2a0obvnmog4up0us382ckhicab' },
  { code: 'sv', native: 'Svenska', label: 'Шведский', familyKey: 'indoeuropean', dir: 'ltr', nodeId: 'pddl79m57hobgo0hf1edm6v40b' },
  { code: 'el', native: 'Ελληνικά', label: 'Греческий', familyKey: 'indoeuropean', dir: 'ltr', nodeId: '1np5j0lhrtvq61t6s3pked6uvf' },
  { code: 'hy', native: 'Հայերեն', label: 'Армянский', familyKey: 'indoeuropean', dir: 'ltr', nodeId: '6f93gufueofblpoclmpie7l9ok' },
  { code: 'hi', native: 'हिन्दी', label: 'Хинди', familyKey: 'indoeuropean', dir: 'ltr', nodeId: '551ol4bkjudbueboi4upp3k39r' },
  { code: 'fa', native: 'فارسی', label: 'Персидский', familyKey: 'indoeuropean', dir: 'rtl', nodeId: '6sqoigbg25jumjd98265ag5pl3' },
  { code: 'cy', native: 'Cymraeg', label: 'Валлийский', familyKey: 'indoeuropean', dir: 'ltr', nodeId: 'u2od8nq7jnhrfdf6ebvpnnt5uc' },
  { code: 'ga', native: 'Gaeilge', label: 'Ирландский', familyKey: 'indoeuropean', dir: 'ltr', nodeId: '80lsig4grg4lu9r7to2lnu1jap' },

  // Afroasiatic
  { code: 'ar', native: 'العربية', label: 'Арабский', familyKey: 'afroasiatic', dir: 'rtl', nodeId: '37a6cmnvdlcnf73752s185sdmr' },
  { code: 'he', native: 'עברית', label: 'Иврит', familyKey: 'afroasiatic', dir: 'rtl', nodeId: '5rgekdch2dvghrciar9akasbrn' },
  { code: 'am', native: 'አማርኛ', label: 'Амхарский', familyKey: 'afroasiatic', dir: 'ltr', nodeId: '1r07t3f7nr056vk2n3vdkm3u9f' },
  { code: 'ha', native: 'Hausa', label: 'Хауса', familyKey: 'afroasiatic', dir: 'ltr', nodeId: '52msbfhjsg5tuptujp8ih7hovn' },
  { code: 'so', native: 'Soomaali', label: 'Сомали', familyKey: 'afroasiatic', dir: 'ltr', nodeId: '5upkvna1tk75t4blbiffmv743u' },

  // Kartvelian
  { code: 'ka', native: 'ქართული', label: 'Грузинский', familyKey: 'kartvelian', dir: 'ltr', nodeId: 'a72n214r7pes6oh713u2q5t1vi' },

  // Altaic
  { code: 'tr', native: 'Türkçe', label: 'Турецкий', familyKey: 'altaic', dir: 'ltr', nodeId: '1jh797dchj1larjlk7hvuo0pvn' },
  { code: 'kk', native: 'Қазақша', label: 'Казахский', familyKey: 'altaic', dir: 'ltr', nodeId: '25k6obor3k7h0sd6av0d53ljjf' },
  { code: 'mn', native: 'Монгол', label: 'Монгольский', familyKey: 'altaic', dir: 'ltr', nodeId: '00sejg0ormjodvr62cf5h8gtm1' },
  { code: 'ja', native: '日本語', label: 'Японский', familyKey: 'altaic', dir: 'ltr', nodeId: '4mlstu5f59f0ehq78avinpntbo' },
  { code: 'ko', native: '한국어', label: 'Корейский', familyKey: 'altaic', dir: 'ltr', nodeId: '7co50hhh24la9dnhhuqg976c19' },

  // Dravidian
  { code: 'ta', native: 'தமிழ்', label: 'Тамильский', familyKey: 'dravidian', dir: 'ltr', nodeId: 'sdjlukihnhr8lcoi9d1glu1ff9' },
  { code: 'te', native: 'తెలుగు', label: 'Телугу', familyKey: 'dravidian', dir: 'ltr', nodeId: '1kpfueqhr7iq5rdjs3jr5d1ejh' },
  { code: 'kn', native: 'ಕನ್ನಡ', label: 'Каннада', familyKey: 'dravidian', dir: 'ltr', nodeId: 'b85r1gq6ka181jlg1740qp65ic' },

  // Uralic
  { code: 'fi', native: 'Suomi', label: 'Финский', familyKey: 'uralic', dir: 'ltr', nodeId: 'r4n4ee3e5rcvs6srd4s5guflf0' },
  { code: 'hu', native: 'Magyar', label: 'Венгерский', familyKey: 'uralic', dir: 'ltr', nodeId: '4qq746esknv9mu52dktk4msi2o' },
  { code: 'et', native: 'Eesti', label: 'Эстонский', familyKey: 'uralic', dir: 'ltr', nodeId: 'ttebtejlmvokd42kc43lav1md8' },

  // Eskimo-Aleut
  { code: 'kl', native: 'Kalaallisut', label: 'Гренландский', familyKey: 'eskimo_aleut', dir: 'ltr', nodeId: '9ipftmgtg054hn80uote44deui' },
];

/**
 * Verified BCP-47 / ISO-639 browser language tag -> exact tree.json nodeId mapping.
 * Covers all 34 UI languages plus 70+ additional living languages present on the map,
 * enabling accurate browser auto-detection down to depth 14.
 */
export const BCP47_NODE_MAP = {
  // All 34 UI languages
  ru: '54b73c7irr4ekrfr9g74k9vtqb',
  en: 's7q9bamchi1lnv24a2vilt5mju',
  de: 'p194npfjeajsh6o8abvs3p3diu',
  'de-ch': 'k3hc5l342j29srb1u39ddnhtup',
  fr: '681m554614rigsovnsjbfatuik',
  es: 'ih8ml7aprbk3jb1khpbntfdh8h',
  it: '9rta6aprqmk47gaqf9t51jaejr',
  pt: 'vrb83mif2d08l4n0sjse3ansfo',
  uk: '6ftvqrst3a368qeaf96ds28uhh',
  pl: '2a0obvnmog4up0us382ckhicab',
  sv: 'pddl79m57hobgo0hf1edm6v40b',
  el: '1np5j0lhrtvq61t6s3pked6uvf',
  hy: '6f93gufueofblpoclmpie7l9ok',
  hi: '551ol4bkjudbueboi4upp3k39r',
  fa: '6sqoigbg25jumjd98265ag5pl3',
  cy: 'u2od8nq7jnhrfdf6ebvpnnt5uc',
  ga: '80lsig4grg4lu9r7to2lnu1jap',
  ar: '37a6cmnvdlcnf73752s185sdmr',
  he: '5rgekdch2dvghrciar9akasbrn',
  iw: '5rgekdch2dvghrciar9akasbrn',
  am: '1r07t3f7nr056vk2n3vdkm3u9f',
  ha: '52msbfhjsg5tuptujp8ih7hovn',
  so: '5upkvna1tk75t4blbiffmv743u',
  ka: 'a72n214r7pes6oh713u2q5t1vi',
  tr: '1jh797dchj1larjlk7hvuo0pvn',
  kk: '25k6obor3k7h0sd6av0d53ljjf',
  mn: '00sejg0ormjodvr62cf5h8gtm1',
  ja: '4mlstu5f59f0ehq78avinpntbo',
  ko: '7co50hhh24la9dnhhuqg976c19',
  ta: 'sdjlukihnhr8lcoi9d1glu1ff9',
  te: '1kpfueqhr7iq5rdjs3jr5d1ejh',
  kn: 'b85r1gq6ka181jlg1740qp65ic',
  fi: 'r4n4ee3e5rcvs6srd4s5guflf0',
  hu: '4qq746esknv9mu52dktk4msi2o',
  et: 'ttebtejlmvokd42kc43lav1md8',
  kl: '9ipftmgtg054hn80uote44deui',

  // Additional European, Indo-Iranian, Afroasiatic, Altaic, Dravidian, Uralic & Arctic languages on the map
  cs: '691n3j1uqv7e06uut8ceab6gs7',
  nl: 'ipl10j4ik6etqmgjtbqdgtl6o6',
  da: 'nlv7ue2r26ksgc9k9h6i35e9t9',
  no: '75mii80t69sds700it0m69ic9o',
  nb: '75mii80t69sds700it0m69ic9o',
  nn: 'hekb21d8np639lhdj8h4learc4',
  ro: '0skna881q7mtumqg0s8mop4jqi',
  mo: '0skna881q7mtumqg0s8mop4jqi',
  bg: '7h4dfc7og56qq7s999jg0a8a25',
  sr: '6b30p34k8ojaofhg6b9sfnn16s',
  hr: '744fc3u075g4fe6vtlckq5ckdg',
  bs: '16gn4uq59msmr2cqdu0tpbkcr7',
  sk: '2rr4340fdmkv4bel4h2g7tslq6',
  sl: '0se825873seta2ijapacisvqo5',
  be: '639pov1t2qcoea0ai4vq8d9ef5',
  lt: '2m3qsfhagmo0bmtbpfbmnoiuu8',
  lv: '4f8hv8m4irp1g7p37ba923fc25',
  sq: '3j9fiboe5n9c4c080imibm22um',
  mk: '5ikvqo4vs2b5cpb38vaqpc73p5',
  is: 'ruvr29pfq7k100vp4dekap9rij',
  ca: 'j9u9u2q6ahqdf25feuatkf919p',
  gl: 'rot9qptj425k6riklf6pro1gil',
  af: 'sqp88g44n35rdob3ca05ili134',
  bn: '4lopdqkfd00f3nrimo823s6nff',
  ur: '7fg2s1quje3g9kddrivkcdfg7g',
  mr: 'i96rif592cleijqqjkeij84r6l',
  gu: '7sj1of0johbp7i5mn3jmdqi676',
  pa: '1pcl7plcbtphos6iolv3kibem7',
  ne: 'j4n61n735pfbd6br3de1npbv74',
  si: '68s2s4hveguglpu0c6q1614bds',
  ml: 'gjc1lq5qi1kpq1h6re3fu1jugc',
  az: '7abflascobgs2pe60ul2svrmi5',
  uz: '5ud062ldje2lu5sd39s3boej14',
  ky: '7bn4m5e5tdv6osgsl434suun8a',
  tk: '1ghjbg7ulqe638r08h47l9oi23',
  tt: '4lqo3g86ph8ndb9mrfr68370nc',
  ba: '69ek4pll543v79t7d4aqgbb381',
  cv: '4i5dcru2il0jb3tjrruh5lrotk',
  sah: '2f8hg5bkmn7kvkm477amk3idl6',
  ug: '0uduipqen2h7clvo5jolpmp0t9',
  tg: '6ra8os6qp6b4c65713ou18d3iq',
  ps: '00udbth31cv0snrbcgrlu3tv1m',
  ku: '134qboom9t0jpi7r16pthp7m32',
  yi: '8luq5c32b018i8466svo897olo',
  mt: '0fclk00ff7kbpckd07f4oj9j0r',
  ti: '272c4h9u82cstjp3cr1vskga2l',
  om: '3d1h64psa4efq8bj4a0tnc7p83',
  iu: 'tv018jtm7gcnpqsc6gk350j8kl',
  os: '1bs92qfp1s4tu2jajg3e7n6p8i',
  br: 'j1fqb6c481nlnn2eb03pumfmm2',
  gd: '1vvpmekddme6pk61tvskl1klrr',
  sco: 'makbskccpss9iig5a1pg0nv1k0',
  lb: 'estpugvud9aqhc8067p05h5ns0',
  fy: 'vhom6kcqgjsihgtoqs8glgvjjd',
  fo: 'tkj7crm0lrm4f4fen2ft8n69jb',
  sc: '7pp2ug6d7s6o4h7e6u3o91httc',
  oc: 'm9jrdt4jp59ht66hhkk39uc2pt',
  or: '7nb7v858bvki1k7qaibaci7l3i',
  as: '58ihu3olp63sgieab5n4712rgh',
  sd: 'c62ev0ce4ac29qgnec9bag272o',
  ks: '5usbpb10r7j0up8fisqkidkugn',
  dv: '60bl1td2s79nps1vk4o2ajhq7r',
  krl: '16t1inapdtbkgtph1ks1l54i21',
  kv: 'mj2esp8lhs5mn8grn8n9bfqtsv',
  udm: 'ajuash1ul98nj0lq4ba0hh19rm',
  myv: '2fhheaqudpvug9d1jo7cfm1lah',
  mdf: 'iif59kivlujsfs8r9o0l72i4gt',
  yrk: '5de0tok3kv95ukh3vvrhn5s665',
  ale: 'f43cb4e4cbtba4qalm7b9v6g50',
  xmf: 'c36nirf4eaieolfof9k03030i0',
  sva: 'va8lj4oo00q8m6dmof9lkhm1pe',
  lzz: 'kb4bjikh0806dnukh5mi1ohi0r',
  bua: '6jqrn7rl0r8if2qn1qmmmdggt3',
  xal: '85qv6a44mpthgrg7agl1693qdm',
  tyv: '22hjg9ej5ai09g5gd5psa5rjuf',
  kjh: '18plj9eq0agdah0ejtacvgq7tq',
  kaa: '2fu15k8h2if51f535cdp4pttse',
  crh: '4er6lstg8g16hmjedj5khhjl8r',
  gag: '3jcldf3creum7roseq6orahbee',
  kum: '52nlr0tdp33ca0iip51n01jeon',
  krc: '24phu3thasq5gtlset20jcm8sf',
  nog: '0vpie6036npadqfl8c8lltktn4',
};

const UI_CODE_SET = new Set(MAP_UI_LANGUAGES.map(l => l.code));

export function resolveNodeIdForLang(tag, nodes) {
  if (!tag) return null;
  const clean = String(tag).trim().toLowerCase().replace(/_/g, '-');
  const base = clean.split('-')[0];
  const candidates = [BCP47_NODE_MAP[clean], BCP47_NODE_MAP[base]];
  for (const id of candidates) {
    if (id && (!nodes || nodes[id])) return id;
  }
  return null;
}

/**
 * Auto-detects the visitor's preferred language from URL (?lang=), explicit saved choice,
 * and navigator.languages / navigator.language, resolving both the UI locale and the
 * exact focus target node on the genealogical tree.
 */
export function detectBrowserLanguage(nodes, { queryLang = null, savedLang = null, browserLangs = null } = {}) {
  const navList = Array.isArray(browserLangs)
    ? browserLangs
    : (typeof navigator !== 'undefined'
        ? [...(navigator.languages || []), navigator.language].filter(Boolean)
        : []);

  const pickUiLang = (tag) => {
    if (!tag) return null;
    const base = String(tag).trim().toLowerCase().replace(/_/g, '-').split('-')[0];
    if (base === 'iw') return 'he';
    return UI_CODE_SET.has(base) ? base : null;
  };

  // 1. Explicit URL parameter ?lang=xx (for testing & sharing)
  if (queryLang) {
    const clean = String(queryLang).trim().toLowerCase().replace(/_/g, '-');
    const nodeId = resolveNodeIdForLang(clean, nodes);
    const uiLang = pickUiLang(clean) || (clean.startsWith('ru') ? 'ru' : 'en');
    return {
      uiLang,
      nodeId,
      browserTag: clean,
      matched: Boolean(nodeId),
      source: 'query',
    };
  }

  // 2. Auto-detect from browser navigator.languages
  let detectedTag = null;
  let detectedNodeId = null;
  let detectedUiLang = null;

  for (const rawTag of navList) {
    const clean = String(rawTag).trim().toLowerCase().replace(/_/g, '-');
    if (!detectedUiLang) {
      const ui = pickUiLang(clean);
      if (ui) detectedUiLang = ui;
    }
    if (!detectedNodeId) {
      const nid = resolveNodeIdForLang(clean, nodes);
      if (nid) {
        detectedNodeId = nid;
        detectedTag = clean;
      }
    }
    if (detectedUiLang && detectedNodeId) break;
  }

  // If user previously chose a UI language explicitly, honor it for UI while still knowing target node
  if (savedLang && UI_CODE_SET.has(savedLang)) {
    const savedNodeId = resolveNodeIdForLang(savedLang, nodes);
    return {
      uiLang: savedLang,
      nodeId: savedNodeId || detectedNodeId,
      browserTag: savedLang,
      matched: Boolean(savedNodeId || detectedNodeId),
      source: 'saved',
    };
  }

  const finalUi = detectedUiLang || 'en';
  return {
    uiLang: finalUi,
    nodeId: detectedNodeId || null,
    browserTag: detectedTag || (navList[0] || finalUi).toLowerCase(),
    matched: Boolean(detectedNodeId),
    source: detectedNodeId ? 'browser' : 'fallback',
  };
}

const RU = {
  brandSub: 'Атлас генеалогии языков',
  navFamilies: '7 семей',
  navFan: 'Веер языков',
  navArchival: 'Архивные языки',
  searchShort: 'Поиск',
  heroEyebrow: 'Интерактивный генеалогический атлас · Ностратическая гипотеза',
  heroTitle: 'Веер происхождения языков',
  heroSubtitle: 'От Праностратического корня до 1 777 ветвей, наречий и архивных памятников',
  heroLead: 'Исследуйте живые и вымершие языки Евразии, Африки и Арктики на интерактивном радиальном веере. Переключайтесь между языками самой карты, открывайте карточку каждого узла и статьи Википедии (у 1 062 узлов) и путешествуйте по Залу архивных языков †.',
  ctaExploreFan: 'Открыть веер языков',
  ctaArchival: 'Архивные языки',
  ctaChooseLang: 'Языки карты (34 + архив)',
  statNodes: 'узлов на карте',
  statLiving: 'живых ветвей и идиомов',
  statArchival: 'архивных узлов †',
  statLinks: 'узла со статьёй Википедии',
  hypothesisTag: 'Научное примечание',
  hypothesisText: 'Ностратическая и алтайская макросемьи представляют собой дискуссионные гипотезы макрокомпаративистики (В. М. Иллич-Свитыч, А. Б. Долгопольский, С. А. Старостин), а не общепринятый консенсус. Карта отражает одну из генеалогических реконструкций; спорные узлы помечены знаком «?», а вымершие знаком «†».',
  scrollCue: 'Листайте вниз',
  familiesKicker: 'Две макроветви · Семь семей',
  familiesTitle: 'Архитектура ностратического древа',
  familiesDesc: 'Нажмите на любую семью, чтобы мгновенно сфокусировать интерактивный веер на её ветвях, открыть описание или перейти к её архивным языкам.',
  macroWest: 'Западно-ностратические',
  macroEast: 'Восточно-ностратические',
  viewFan: 'Веер',
  viewTree: 'Древо',
  viewColumns: 'Колонки',
  searchPlaceholder: 'Найти любой из 1 777 языков, ветвей, диалектов...',
  depthLabel: 'Глубина',
  fitBtn: 'Сброс',
  toolsBtn: 'Фильтры',
  expandBranchBtn: 'Раскрыть ветвь',
  expandAllMapBtn: 'Все 1 777',
  collapseFanBtn: 'Обзор',
  myLangBtn: 'Мой язык',
  detectedPrefix: 'Автодетект языка',
  detectedFocusCta: 'Сфокусироваться на веере →',
  focusingBanner: 'Фокусировка на языке браузера',
  visibleNodesLabel: 'узлов на веере',
  filterAll: 'Все узлы',
  filterLiving: 'Живые',
  filterArchival: '† Архивные',
  filterUncertain: '? Спорные',
  filterNotes: 'С заметками',
  filterSemitic: '⇄ 13 связей семитских',
  filterSpeakerWidth: 'Толщина ≈ носители',
  speakerLegendTitle: 'Толщина ветви ≈ носителей (L1)',
  passSpeakers: '≈ Носителей (L1)',
  speakersUnitShort: 'нос.',
  canvasHint: 'Колесо мыши: масштаб · Перетаскивание: панорама · Клик: описание и раскрытие',
  btnFocusNode: 'Центрировать на веере',
  btnToggleBranch: 'Раскрыть / свернуть',
  btnCopyLink: 'Ссылка',
  noteLabel: 'Примечание карты',
  crossLinksTitle: 'Соответствие в параллельной классификации',
  linksTitle: 'Ссылки и источники',
  childrenTitle: 'Входящие ветви и языки',
  archivalKicker: 'Зал исторической памяти · Вымершие и исчезающие языки',
  archivalTitle: 'Архивные языки карты',
  archivalDesc: 'Все 322 вымерших (†) и находящихся на грани исчезновения / возрождаемых ((†)) языка и диалекта карты: от древнеегипетского, аккадского, хеттского и санскрита до готского, тохарских, прусского и сиреникского.',
  archivalSearchPlaceholder: 'Поиск: хеттский, санскрит, готский, аккадский…',
  archivalOnlyLeaves: 'Только отдельные языки и диалекты (без групп)',
  showMore: 'Показать ещё',
  footerNote: 'Атлас построен из карты origin.of.languages.xmind (1 549 узлов) и дополнен по Glottolog ещё 228 узлами. У 1 062 узлов есть ссылка на Википедию.',
  footerGlottolog: 'Коды, статусы и добавленные языки: Glottolog 5.4, CC BY 4.0',
  backToTop: 'Наверх ↑',
  langModalTitle: 'Языки карты',
  langModalSub: 'Выберите живой язык для интерфейса и описаний Википедии или перейдите в раздел «Архивные языки †» для древних и вымерших языков.',
  tabLivingLangs: 'Живые языки карты (по 7 семьям)',
  tabArchivalLangs: 'Архивные языки (322)',
  tabAllMapLangs: 'Все 1 777 узлов карты',
  statusLiving: 'Живой',
  statusExtinct: 'Архивный · Вымерший †',
  statusEndangered: 'На грани исчезновения / возрождаемый (†)',
  statusUncertain: 'Дискуссионный ?',
  passDepth: 'Уровень',
  passChildren: 'Прямых ветвей',
  passDescendants: 'Всего потомков',
  focusOnFan: 'На веере →',
  openCard: 'Описание',
  copiedToast: 'Ссылка на узел скопирована',
  wikiLoading: 'Загрузка из Википедии…',
  wikiFallback: 'Структурная справка карты (без внешней статьи Википедии)',
  archivalGatewayTitle: 'Почему древние языки вынесены в «Архивные языки †»?',
  archivalGatewayDesc: 'Вымершие языки (древнеегипетский, аккадский, хеттский, тохарские, готский, прусский, сиреникский и др.) не используются как языки современного интерфейса, но каждый из 322 архивных узлов доступен с описанием, родословной и ссылками в Зале архивных языков.',
  archivalGatewayBtn: 'Перейти в Зал архивных языков †',
  allFamiliesTab: 'Все семьи',
  speakersNoData: 'нет данных',
  rootLabel: 'Корень карты',
  searchEmpty: 'Ничего не найдено',
  atlasEntry: 'Справка атласа',
  semiticTraditional: 'Семитская: традиционная',
  semiticHetzron: 'Семитская: Хецрон-Хунергард',
  originalWikiLink: 'Статья, указанная на карте (RU)',
  glottologLink: 'Glottolog: поиск в классификации',
  addedFromGlottolog: 'Добавлено по Glottolog',
  glottolog_threatened: 'под угрозой',
  glottolog_shifting: 'вытесняется',
  glottolog_moribund: 'отмирающий',
  glottolog_nearly_extinct: 'почти вымерший',
  glottolog_extinct: 'вымерший',
  enWikiLink: 'English Wikipedia: поиск',
  ruWikiLink: 'Русская Википедия: поиск',
  listTruncated: 'Показаны {shown} из {total}. Уточните запрос.',
  skipToMap: 'К карте языков',
  pageTitle: 'PRANOSTRATIC: интерактивный атлас и веер языков',
  uiInEnglish: 'интерфейс на английском',
  ariaHome: 'PRANOSTRATIC: наверх',
  ariaNav: 'Разделы',
  ariaTheme: 'Переключить тему',
  ariaScroll: 'К семи семьям',
  ariaViews: 'Режим отображения',
  ariaFamilies: 'Быстрый переход к семье',
  ariaStop: 'Остановить анимацию',
  ariaLegend: 'Шкала толщины ветвей по числу носителей',
  ariaCard: 'Карточка языка',
  ariaCloseCard: 'Закрыть карточку',
  ariaClose: 'Закрыть',
  titleSearch: 'Поиск (/)',
  titleTheme: 'Тёмная / пергаментная тема',
  titleDepth: 'Глубина раскрытия карты: 1-15',
  titleZoomOut: 'Отдалить (−)',
  titleFit: 'Вписать в экран',
  titleToolsHide: 'Скрыть фильтры и настройки карты',
  titleToolsShow: 'Показать фильтры и настройки карты',
  titleFullscreen: 'На весь экран',
  titleFullscreenExit: 'Выйти из полноэкранного режима (Esc)',
  titleZoomIn: 'Приблизить (+)',
  titleExpand: 'Раскрыть выбранную ветвь до всех конечных языков',
  titleExpandAll: 'Раскрыть все 1 777 узлов карты',
  titleMyLang: 'Показать язык вашего браузера',
  titleWidth: 'Толщина ветвей по примерному числу носителей (L1). Ветви без данных тонкие.',
  titleCounter: 'Раскрыть или свернуть все 1 777 узлов',
  ariaSearch: 'Поиск по карте',
  ariaArchivalSearch: 'Поиск по архивным языкам',
  ariaAllSearch: 'Поиск по всем узлам',
  mapAriaLabel: 'Карта языков. С клавиатуры и экранного диктора то же дерево доступно в режиме «Колонки». Стрелки: к предку, потомку и соседям, Enter: раскрыть ветвь',
};

const EN = {
  brandSub: 'Genealogical Atlas of Languages',
  navFamilies: '7 Families',
  navFan: 'Language Fan',
  navArchival: 'Archival Languages',
  searchShort: 'Search',
  heroEyebrow: 'Interactive Genealogical Atlas · Nostratic Hypothesis',
  heroTitle: 'The Fan of Language Origins',
  heroSubtitle: 'From the Pra-Nostratic root to 1,777 branches, dialects, and archival tongues',
  heroLead: 'Explore living and extinct languages of Eurasia, Africa, and the Arctic on an interactive radial fan. Switch between languages represented on the map, open a card for every node and Wikipedia articles for 1,062 of them, and walk through the Hall of Archival Languages †.',
  ctaExploreFan: 'Open Language Fan',
  ctaArchival: 'Archival Languages',
  ctaChooseLang: 'Map Languages (34 + Archive)',
  statNodes: 'mapped nodes',
  statLiving: 'living branches & idioms',
  statArchival: 'archival nodes †',
  statLinks: 'nodes with a Wikipedia article',
  hypothesisTag: 'Scholarly Note',
  hypothesisText: 'The Nostratic and Altaic macrofamilies are contested comparative-linguistics hypotheses (Illich-Svitych, Dolgopolsky, Starostin), not mainstream consensus. This atlas reflects one genealogical reading; uncertain nodes carry “?”, extinct languages carry “†”.',
  scrollCue: 'Scroll to explore',
  familiesKicker: 'Two Macro-Branches · Seven Families',
  familiesTitle: 'Architecture of the Nostratic Tree',
  familiesDesc: 'Select any family to fly the interactive fan directly to its branches, inspect its lineage, or browse its archival extinct languages.',
  macroWest: 'Western Nostratic',
  macroEast: 'Eastern Nostratic',
  viewFan: 'Radial Fan',
  viewTree: 'Cladogram',
  viewColumns: 'Columns',
  searchPlaceholder: 'Search any of 1,777 languages, branches, dialects...',
  depthLabel: 'Depth',
  fitBtn: 'Reset',
  toolsBtn: 'Filters',
  expandBranchBtn: 'Expand branch',
  expandAllMapBtn: 'All 1,777',
  collapseFanBtn: 'Overview',
  myLangBtn: 'My language',
  detectedPrefix: 'Detected language',
  detectedFocusCta: 'Focus on fan →',
  focusingBanner: 'Focusing on your browser language',
  visibleNodesLabel: 'visible nodes',
  filterAll: 'All nodes',
  filterLiving: 'Living',
  filterArchival: '† Archival',
  filterUncertain: '? Contested',
  filterNotes: 'Annotated',
  filterSemitic: '⇄ 13 Semitic links',
  filterSpeakerWidth: 'Width ≈ speakers',
  speakerLegendTitle: 'Branch width ≈ L1 speakers',
  passSpeakers: '≈ L1 speakers',
  speakersUnitShort: 'speakers',
  canvasHint: 'Scroll to zoom · Drag to pan · Click node for description & expand',
  btnFocusNode: 'Center on Fan',
  btnToggleBranch: 'Expand / Collapse',
  btnCopyLink: 'Copy link',
  noteLabel: 'Curator Note',
  crossLinksTitle: 'Parallel Classification Match',
  linksTitle: 'Links & Sources',
  childrenTitle: 'Sub-branches & Languages',
  archivalKicker: 'Hall of Historical Memory · Extinct & Endangered Tongues',
  archivalTitle: 'Archival Languages of the Map',
  archivalDesc: 'All 322 extinct (†) and critically endangered / revived ((†)) languages and dialects on the map, from Old Egyptian, Akkadian, Hittite, and Sanskrit to Gothic, Tocharian, Old Prussian, and Sirenik.',
  archivalSearchPlaceholder: 'Search: Hittite, Sanskrit, Gothic, Akkadian…',
  archivalOnlyLeaves: 'Individual languages & dialects only',
  showMore: 'Show more',
  footerNote: 'The atlas is built from the origin.of.languages.xmind map (1,549 nodes) with 228 more nodes added from Glottolog. 1,062 nodes are linked to Wikipedia.',
  footerGlottolog: 'Codes, statuses and added languages: Glottolog 5.4, CC BY 4.0',
  backToTop: 'Back to top ↑',
  langModalTitle: 'Languages of the Map',
  langModalSub: 'Pick a living language for the interface and Wikipedia summaries, or open Archival Languages † for extinct and historical tongues.',
  tabLivingLangs: 'Living Languages (7 Families)',
  tabArchivalLangs: 'Archival Languages (322)',
  tabAllMapLangs: 'All 1,777 Map Nodes',
  statusLiving: 'Living',
  statusExtinct: 'Archival · Extinct †',
  statusEndangered: 'Critically Endangered / Revived (†)',
  statusUncertain: 'Contested ?',
  passDepth: 'Depth',
  passChildren: 'Direct children',
  passDescendants: 'Descendants',
  focusOnFan: 'On Fan →',
  openCard: 'Inspect',
  copiedToast: 'Node link copied',
  wikiLoading: 'Loading Wikipedia summary…',
  wikiFallback: 'Structured map entry (no external Wikipedia summary)',
  archivalGatewayTitle: 'Why are ancient tongues placed in “Archival Languages †”?',
  archivalGatewayDesc: 'Extinct languages (Old Egyptian, Akkadian, Hittite, Tocharian, Gothic, Old Prussian, Sirenik, etc.) are not modern UI locales, yet every single one of the 322 archival nodes has its own card, lineage, and links in the Archival Hall.',
  archivalGatewayBtn: 'Open Archival Languages Hall †',
  allFamiliesTab: 'All families',
  speakersNoData: 'no data',
  rootLabel: 'Map root',
  searchEmpty: 'Nothing found',
  atlasEntry: 'Atlas entry',
  semiticTraditional: 'Semitic: traditional',
  semiticHetzron: 'Semitic: Hetzron-Huehnergard',
  originalWikiLink: 'Article given on the map (RU)',
  glottologLink: 'Glottolog: search the classification',
  addedFromGlottolog: 'Added from Glottolog',
  glottolog_threatened: 'threatened',
  glottolog_shifting: 'shifting',
  glottolog_moribund: 'moribund',
  glottolog_nearly_extinct: 'nearly extinct',
  glottolog_extinct: 'extinct',
  enWikiLink: 'English Wikipedia: search',
  ruWikiLink: 'Russian Wikipedia: search',
  listTruncated: 'Showing {shown} of {total}. Refine the search.',
  skipToMap: 'Skip to the map',
  pageTitle: 'PRANOSTRATIC: interactive atlas and fan of languages',
  uiInEnglish: 'interface in English',
  ariaHome: 'PRANOSTRATIC: back to top',
  ariaNav: 'Sections',
  ariaTheme: 'Switch theme',
  ariaScroll: 'To the seven families',
  ariaViews: 'View',
  ariaFamilies: 'Jump to a family',
  ariaStop: 'Stop the animation',
  ariaLegend: 'Branch width by number of speakers',
  ariaCard: 'Language card',
  ariaCloseCard: 'Close the card',
  ariaClose: 'Close',
  titleSearch: 'Search (/)',
  titleTheme: 'Dark / parchment theme',
  titleDepth: 'How many levels are open: 1-15',
  titleZoomOut: 'Zoom out (−)',
  titleFit: 'Fit to screen',
  titleToolsHide: 'Hide the filters and map controls',
  titleToolsShow: 'Show the filters and map controls',
  titleFullscreen: 'Full screen',
  titleFullscreenExit: 'Leave full screen (Esc)',
  titleZoomIn: 'Zoom in (+)',
  titleExpand: 'Open the selected branch down to its last languages',
  titleExpandAll: 'Open all 1,777 nodes of the map',
  titleMyLang: 'Show the language of your browser',
  titleWidth: 'Branch width by approximate number of L1 speakers. Branches without data are thin.',
  titleCounter: 'Open or close all 1,777 nodes',
  ariaSearch: 'Search the map',
  ariaArchivalSearch: 'Search the archival languages',
  ariaAllSearch: 'Search all nodes',
  mapAriaLabel: 'Map of languages. For keyboard and screen reader the same tree is available in the Columns view. Arrow keys: parent, child and siblings; Enter: open the branch',
  familySummary_afroasiatic: 'One of the oldest attested macrofamilies: the Egyptian, Semitic, Berber-Canarian, Chadic, Cushitic and Omotic branches. Classical Nostratic theory puts it in Western Nostratic; S. Starostin’s Borean hypothesis treats it as a sister macrofamily.',
  familySummary_indoeuropean: 'The largest language family by number of speakers, with 10 main branches: from the ancient Anatolian and Tocharian to Aryan, Balto-Slavic, Germanic, Italic-Romance, Celtic, Greek-Armenian and Paleo-Balkan.',
  familySummary_kartvelian: 'The South Caucasian family with a centuries-old written tradition: the archaic Svan branch and the Georgian-Zan branch (Georgian, Mingrelian, Laz).',
  familySummary_altaic: 'A hypothetical, disputed macrofamily that joins the Turkic, Mongolic and Tungusic languages and, in its wider version, Japonic and Korean.',
  familySummary_dravidian: 'An independent family of South Asia with a rich ancient literature (Tamil, Malayalam, Kannada, Telugu) and a northern enclave, Brahui, in Balochistan.',
  familySummary_uralic: 'The Finno-Ugric and Samoyedic languages: from Hungarian, Finnish and Estonian to Sami, Permic, Mordvinic, Mari, Ob-Ugric and the Arctic Samoyedic languages.',
  familySummary_eskimo_aleut: 'A circumpolar family: the Aleut branch and the Eskimo branch (Yupik, the extinct Sirenik and the Inuit dialect continuum as far as Greenland).',
};

// Focused translations for major world languages across all 7 families (falls back smoothly to EN)
const LOCALE_OVERRIDES = {
  de: {
    brandSub: 'Genealogischer Sprachatlas',
    navFamilies: '7 Familien', navFan: 'Sprachfächer', navArchival: 'Archivsprachen',
    heroTitle: 'Der Fächer der Sprachursprünge',
    ctaExploreFan: 'Sprachfächer öffnen', ctaArchival: 'Archivsprachen',
    viewFan: 'Fächer', viewTree: 'Stammbaum', viewColumns: 'Spalten',
    archivalTitle: 'Archivsprachen der Karte', langModalTitle: 'Sprachen der Karte',
    linksTitle: 'Links & Quellen', childrenTitle: 'Unterzweige & Sprachen',
  },
  fr: {
    brandSub: 'Atlas généalogique des langues',
    navFamilies: '7 Familles', navFan: 'Éventail', navArchival: 'Langues d’archive',
    heroTitle: 'L’Éventail des origines des langues',
    ctaExploreFan: 'Ouvrir l’éventail', ctaArchival: 'Langues d’archive',
    viewFan: 'Éventail', viewTree: 'Arbre', viewColumns: 'Colonnes',
    archivalTitle: 'Langues d’archive de la carte', langModalTitle: 'Langues de la carte',
    linksTitle: 'Liens et sources', childrenTitle: 'Branches et langues',
  },
  es: {
    brandSub: 'Atlas genealógico de las lenguas',
    navFamilies: '7 Familias', navFan: 'Abanico', navArchival: 'Lenguas de archivo',
    heroTitle: 'El Abanico del origen de las lenguas',
    ctaExploreFan: 'Abrir abanico', ctaArchival: 'Lenguas de archivo',
    viewFan: 'Abanico', viewTree: 'Árbol', viewColumns: 'Columnas',
    archivalTitle: 'Lenguas de archivo del mapa', langModalTitle: 'Lenguas del mapa',
    linksTitle: 'Enlaces y fuentes', childrenTitle: 'Ramas y lenguas',
  },
  it: {
    brandSub: 'Atlante genealogico delle lingue',
    navFamilies: '7 Famiglie', navFan: 'Ventaglio', navArchival: 'Lingue d’archivio',
    heroTitle: 'Il Ventaglio delle origini delle lingue',
    ctaExploreFan: 'Apri ventaglio', ctaArchival: 'Lingue d’archivio',
    viewFan: 'Ventaglio', viewTree: 'Albero', viewColumns: 'Colonne',
    archivalTitle: 'Lingue d’archivio della mappa', langModalTitle: 'Lingue della mappa',
  },
  pt: {
    brandSub: 'Atlas genealógico das línguas',
    navFamilies: '7 Famílias', navFan: 'Leque', navArchival: 'Línguas de arquivo',
    heroTitle: 'O Leque da origem das línguas',
    ctaExploreFan: 'Abrir leque', ctaArchival: 'Línguas de arquivo',
    viewFan: 'Leque', viewTree: 'Árvore', viewColumns: 'Colunas',
  },
  uk: {
    brandSub: 'Генеалогічний атлас мов',
    navFamilies: '7 сімей', navFan: 'Віяло мов', navArchival: 'Архівні мови',
    heroTitle: 'Віяло походження мов',
    ctaExploreFan: 'Відкрити віяло мов', ctaArchival: 'Архівні мови',
    viewFan: 'Віяло', viewTree: 'Дерево', viewColumns: 'Колонки',
    archivalTitle: 'Архівні мови карти', langModalTitle: 'Мови карти',
  },
  pl: {
    brandSub: 'Genealogiczny atlas języków',
    navFamilies: '7 Rodzin', navFan: 'Wachlarz', navArchival: 'Języki archiwalne',
    heroTitle: 'Wachlarz pochodzenia języków',
    viewFan: 'Wachlarz', viewTree: 'Drzewo', viewColumns: 'Kolumny',
  },
  ar: {
    brandSub: 'أطلس أنساب اللغات',
    navFamilies: '٧ عائلات', navFan: 'مروحة اللغات', navArchival: 'اللغات الأرشيفية',
    heroTitle: 'مروحة أصول اللغات',
    ctaExploreFan: 'افتح مروحة اللغات', ctaArchival: 'اللغات الأرشيفية',
    viewFan: 'مروحة', viewTree: 'شجرة', viewColumns: 'أعمدة',
    archivalTitle: 'اللغات الأرشيفية في الخريطة', langModalTitle: 'لغات الخريطة',
    linksTitle: 'الروابط والمصادر', childrenTitle: 'الفروع واللغات',
  },
  he: {
    brandSub: 'אטלס גנאלוגי של שפות',
    navFamilies: '7 משפחות', navFan: 'מניפת השפות', navArchival: 'שפות ארכיון',
    heroTitle: 'מניפת מקור השפות',
    ctaExploreFan: 'פתח את המניפה', ctaArchival: 'שפות ארכיון',
    viewFan: 'מניפה', viewTree: 'עץ', viewColumns: 'עמודות',
    archivalTitle: 'שפות ארכיון במפה', langModalTitle: 'שפות המפה',
  },
  fa: {
    brandSub: 'اطلس تبارشناسی زبان‌ها',
    navFamilies: '۷ خانواده', navFan: 'بادبزن زبان‌ها', navArchival: 'زبان‌های بایگانی',
    heroTitle: 'بادبزن خاستگاه زبان‌ها',
    viewFan: 'بادبزن', viewTree: 'درخت', viewColumns: 'ستون‌ها',
  },
  ka: {
    brandSub: 'ენათა გენეალოგიური ატლასი',
    navFamilies: '7 ოჯახი', navFan: 'ენათა მარაო', navArchival: 'საარქივო ენები',
    heroTitle: 'ენათა წარმოშობის მარაო',
    ctaExploreFan: 'მარაოს გახსნა', ctaArchival: 'საარქივო ენები',
    archivalTitle: 'რუკის საარქივო ენები', langModalTitle: 'რუკის ენები',
  },
  tr: {
    brandSub: 'Dillerin Soykütüğü Atlası',
    navFamilies: '7 Aile', navFan: 'Dil Yelpazesi', navArchival: 'Arşiv Dilleri',
    heroTitle: 'Dillerin Kökeni Yelpazesi',
    ctaExploreFan: 'Yelpazeyi Aç', ctaArchival: 'Arşiv Dilleri',
    viewFan: 'Yelpaze', viewTree: 'Ağaç', viewColumns: 'Sütunlar',
    archivalTitle: 'Haritanın Arşiv Dilleri', langModalTitle: 'Harita Dilleri',
  },
  ja: {
    brandSub: '言語系統アトラス',
    navFamilies: '7語族', navFan: '言語の扇', navArchival: 'アーカイブ言語',
    heroTitle: '言語の起源・インタラクティブ扇図',
    ctaExploreFan: '言語の扇を開く', ctaArchival: 'アーカイブ言語 †',
    viewFan: '扇図', viewTree: '系統樹', viewColumns: 'カラム',
    archivalTitle: 'アーカイブ言語（死語・絶滅危惧）', langModalTitle: 'マップの言語',
    linksTitle: 'リンク・出典', childrenTitle: '下位の語派・言語',
  },
  ko: {
    brandSub: '언어 계통 아틀라스',
    navFamilies: '7개 어족', navFan: '언어 부채꼴', navArchival: '아카이브 언어',
    heroTitle: '언어의 기원 인터랙티브 부채꼴',
    ctaExploreFan: '언어 부채꼴 열기', ctaArchival: '아카이브 언어 †',
    viewFan: '부채꼴', viewTree: '계통수', viewColumns: '열 보기',
    archivalTitle: '지도의 아카이브 언어', langModalTitle: '지도의 언어',
  },
  hi: {
    brandSub: 'भाषा वंशावली एटलस',
    navFamilies: '7 परिवार', navFan: 'भाषा पंखा', navArchival: 'अभिलेखीय भाषाएँ',
    heroTitle: 'भाषाओं की उत्पत्ति का पंखा',
    ctaExploreFan: 'भाषा पंखा खोलें', ctaArchival: 'अभिलेखीय भाषाएँ †',
    archivalTitle: 'मानचित्र की अभिलेखीय भाषाएँ', langModalTitle: 'मानचित्र की भाषाएँ',
  },
  ta: {
    brandSub: 'மொழி வம்சாவளி அட்லஸ்',
    navFamilies: '7 குடும்பங்கள்', navFan: 'மொழி விசிறி', navArchival: 'ஆவண மொழிகள்',
    heroTitle: 'மொழிகளின் தோற்ற விசிறி',
    archivalTitle: 'வரைபடத்தின் ஆவண மொழிகள்', langModalTitle: 'வரைபட மொழிகள்',
  },
  fi: {
    brandSub: 'Kielten sukupuuatlas',
    navFamilies: '7 Kielikuntaa', navFan: 'Kieliviuhka', navArchival: 'Arkistokielet',
    heroTitle: 'Kielten alkuperän viuhka',
    viewFan: 'Viuhka', viewTree: 'Puu', viewColumns: 'Sarakkeet',
  },
  hu: {
    brandSub: 'Nyelvcsaládfa-atlasz',
    navFamilies: '7 Nyelvcsalád', navFan: 'Nyelvlegyező', navArchival: 'Archív nyelvek',
    heroTitle: 'A nyelvek eredetének legyezője',
    viewFan: 'Legyező', viewTree: 'Családfa', viewColumns: 'Oszlopok',
  },
  el: {
    brandSub: 'Γενεαλογικός Άτλας Γλωσσών',
    navFamilies: '7 Οικογένειες', navFan: 'Βεντάλια Γλωσσών', navArchival: 'Αρχειακές Γλώσσες',
    heroTitle: 'Η Βεντάλια της Προέλευσης των Γλωσσών',
  },
  hy: {
    brandSub: 'Լեզուների ծագումնաբանական ատլաս',
    navFamilies: '7 ընտանիք', navFan: 'Լեզուների հովհար', navArchival: 'Արխիվային լեզուներ',
    heroTitle: 'Լեզուների ծագման հովհար',
  },
  sv: {
    brandSub: 'Genealogisk språkatlas',
    navFamilies: '7 familjer', navFan: 'Språksolfjäder', navArchival: 'Arkiverade språk',
    heroTitle: 'Solfjädern över språkens ursprung',
    ctaExploreFan: 'Öppna språksolfjädern', ctaArchival: 'Arkiverade språk',
    viewFan: 'Solfjäder', viewTree: 'Träd', viewColumns: 'Kolumner',
    archivalTitle: 'Kartans arkiverade språk', langModalTitle: 'Kartans språk',
    linksTitle: 'Länkar och källor', childrenTitle: 'Undergrenar och språk',
  },
  cy: {
    brandSub: 'Atlas achyddol yr ieithoedd',
    navFamilies: '7 teulu', navFan: 'Gwyntyll ieithoedd', navArchival: 'Ieithoedd archifol',
    heroTitle: 'Gwyntyll tarddiad yr ieithoedd',
    ctaExploreFan: 'Agor y wyntyll ieithoedd', ctaArchival: 'Ieithoedd archifol',
    viewFan: 'Gwyntyll', viewTree: 'Coeden', viewColumns: 'Colofnau',
    archivalTitle: 'Ieithoedd archifol y map', langModalTitle: 'Ieithoedd y map',
    linksTitle: 'Dolenni a ffynonellau', childrenTitle: 'Is-ganghennau ac ieithoedd',
  },
  ga: {
    brandSub: 'Atlas ginealaigh na dteangacha',
    navFamilies: '7 bhfine', navFan: 'Fean na dteangacha', navArchival: 'Teangacha cartlainne',
    heroTitle: 'Fean bhunús na dteangacha',
    ctaExploreFan: 'Oscail fean na dteangacha', ctaArchival: 'Teangacha cartlainne',
    viewFan: 'Fean', viewTree: 'Crann', viewColumns: 'Colúin',
    archivalTitle: 'Teangacha cartlainne na léarscáile', langModalTitle: 'Teangacha na léarscáile',
    linksTitle: 'Naisc agus foinsí', childrenTitle: 'Fochraobhacha agus teangacha',
  },
  am: {
    brandSub: 'የቋንቋዎች የዘር ሐረግ አትላስ',
    navFamilies: '7 ቤተሰቦች', navFan: 'የቋንቋዎች ማራገቢያ', navArchival: 'የቤተ መዛግብት ቋንቋዎች',
    heroTitle: 'የቋንቋዎች አመጣጥ ማራገቢያ',
    ctaExploreFan: 'የቋንቋዎችን ማራገቢያ ክፈት', ctaArchival: 'የቤተ መዛግብት ቋንቋዎች',
    viewFan: 'ማራገቢያ', viewTree: 'ዛፍ', viewColumns: 'ዓምዶች',
    archivalTitle: 'የካርታው የቤተ መዛግብት ቋንቋዎች', langModalTitle: 'የካርታው ቋንቋዎች',
    linksTitle: 'አገናኞች እና ምንጮች', childrenTitle: 'ንዑስ ቅርንጫፎች እና ቋንቋዎች',
  },
  ha: {
    brandSub: 'Atlas na nasabar harsuna',
    navFamilies: 'Dangogi 7', navFan: 'Maficin harsuna', navArchival: 'Harsunan taskar tarihi',
    heroTitle: 'Maficin asalin harsuna',
    ctaExploreFan: 'Buɗe maficin harsuna', ctaArchival: 'Harsunan taskar tarihi',
    viewFan: 'Mafici', viewTree: 'Bishiya', viewColumns: 'Ginshiƙai',
    archivalTitle: 'Harsunan taskar tarihi na kan taswira', langModalTitle: 'Harsunan da ke kan taswira',
    linksTitle: 'Majiyoyi da hanyoyin haɗi', childrenTitle: 'Ƙananan rassa da harsuna',
  },
  kk: {
    brandSub: 'Тілдер шежіресінің атласы',
    navFamilies: '7 тіл ұясы', navFan: 'Тілдер желпуіші', navArchival: 'Архивтік тілдер',
    heroTitle: 'Тілдердің шығу тегінің желпуіші',
    ctaExploreFan: 'Тілдер желпуішін ашу', ctaArchival: 'Архивтік тілдер',
    viewFan: 'Желпуіш', viewTree: 'Ағаш', viewColumns: 'Бағандар',
    archivalTitle: 'Картадағы архивтік тілдер', langModalTitle: 'Картадағы тілдер',
    linksTitle: 'Сілтемелер мен дереккөздер', childrenTitle: 'Тармақтар мен тілдер',
  },
  mn: {
    brandSub: 'Хэлнүүдийн угийн бичгийн атлас',
    navFamilies: 'Хэлний 7 язгуур', navFan: 'Хэлний дэвүүр', navArchival: 'Архивын хэлнүүд',
    heroTitle: 'Хэлнүүдийн гарал үүслийн дэвүүр',
    ctaExploreFan: 'Хэлний дэвүүрийг нээх', ctaArchival: 'Архивын хэлнүүд',
    viewFan: 'Дэвүүр', viewTree: 'Мод', viewColumns: 'Багана',
    archivalTitle: 'Зураглал дахь архивын хэлнүүд', langModalTitle: 'Зураглал дахь хэлнүүд',
    linksTitle: 'Холбоос ба эх сурвалж', childrenTitle: 'Дэд салбар ба хэлнүүд',
  },
  te: {
    brandSub: 'భాషల వంశవృక్ష అట్లాస్',
    navFamilies: '7 కుటుంబాలు', navFan: 'భాషల విసనకర్ర', navArchival: 'ఆర్కైవ్ భాషలు',
    heroTitle: 'భాషల మూలాల విసనకర్ర',
    ctaExploreFan: 'భాషల విసనకర్రను తెరవండి', ctaArchival: 'ఆర్కైవ్ భాషలు',
    viewFan: 'విసనకర్ర', viewTree: 'వృక్షం', viewColumns: 'నిలువు వరుసలు',
    archivalTitle: 'పటంలోని ఆర్కైవ్ భాషలు', langModalTitle: 'పటంలోని భాషలు',
    linksTitle: 'లింకులు, మూలాలు', childrenTitle: 'ఉపశాఖలు, భాషలు',
  },
  kn: {
    brandSub: 'ಭಾಷೆಗಳ ವಂಶವೃಕ್ಷ ಅಟ್ಲಾಸ್',
    navFamilies: '7 ಕುಟುಂಬಗಳು', navFan: 'ಭಾಷೆಗಳ ಬೀಸಣಿಗೆ', navArchival: 'ಆರ್ಕೈವ್ ಭಾಷೆಗಳು',
    heroTitle: 'ಭಾಷೆಗಳ ಉಗಮದ ಬೀಸಣಿಗೆ',
    ctaExploreFan: 'ಭಾಷೆಗಳ ಬೀಸಣಿಗೆಯನ್ನು ತೆರೆಯಿರಿ', ctaArchival: 'ಆರ್ಕೈವ್ ಭಾಷೆಗಳು',
    viewFan: 'ಬೀಸಣಿಗೆ', viewTree: 'ವೃಕ್ಷ', viewColumns: 'ಕಾಲಮ್‌ಗಳು',
    archivalTitle: 'ನಕ್ಷೆಯ ಆರ್ಕೈವ್ ಭಾಷೆಗಳು', langModalTitle: 'ನಕ್ಷೆಯ ಭಾಷೆಗಳು',
    linksTitle: 'ಲಿಂಕ್‌ಗಳು ಮತ್ತು ಮೂಲಗಳು', childrenTitle: 'ಉಪಶಾಖೆಗಳು ಮತ್ತು ಭಾಷೆಗಳು',
  },
  et: {
    brandSub: 'Keelte genealoogiline atlas',
    navFamilies: '7 keelkonda', navFan: 'Keelte lehvik', navArchival: 'Arhiivikeeled',
    heroTitle: 'Keelte päritolu lehvik',
    ctaExploreFan: 'Ava keelte lehvik', ctaArchival: 'Arhiivikeeled',
    viewFan: 'Lehvik', viewTree: 'Puu', viewColumns: 'Veerud',
    archivalTitle: 'Kaardi arhiivikeeled', langModalTitle: 'Kaardi keeled',
    linksTitle: 'Lingid ja allikad', childrenTitle: 'Alamharud ja keeled',
  },
  // Somali (so) and Greenlandic (kl) are left out on purpose: their strings need a speaker's review first
};

export function getLangMeta(code) {
  return MAP_UI_LANGUAGES.find(l => l.code === code) || MAP_UI_LANGUAGES[0];
}

export function hasOwnStrings(langCode) {
  return langCode === 'ru' || langCode === 'en' || Boolean(LOCALE_OVERRIDES[langCode]);
}

export function t(langCode, key) {
  if (langCode === 'ru') return RU[key] ?? EN[key] ?? key;
  const custom = LOCALE_OVERRIDES[langCode];
  if (custom && custom[key]) return custom[key];
  return EN[key] ?? RU[key] ?? key;
}

export function applyTranslations(langCode) {
  const meta = getLangMeta(langCode);
  // A language without strings of its own (now Somali and Greenlandic) shows English page text
  document.documentElement.lang = hasOwnStrings(langCode) ? meta.code : 'en';
  document.documentElement.dir = meta.dir;

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.getAttribute('data-i18n');
    el.textContent = t(langCode, k);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const k = el.getAttribute('data-i18n-placeholder');
    el.setAttribute('placeholder', t(langCode, k));
  });
  for (const [attr, target] of [['data-i18n-aria', 'aria-label'], ['data-i18n-title', 'title']]) {
    document.querySelectorAll(`[${attr}]`).forEach(el => {
      el.setAttribute(target, t(langCode, el.getAttribute(attr)));
    });
  }
  document.title = t(langCode, 'pageTitle');
}
