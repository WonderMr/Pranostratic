import { MAP_UI_LANGUAGES, BCP47_NODE_MAP, pickSiteLanguage, pickMapLanguage, getLangMeta, hasOwnStrings, t, setText, applyTranslations } from './i18n.js';
import { FanRenderer } from './fan-renderer.js';
import { fetchNodeWikiSummary } from './wiki-enricher.js';

const SEMITIC_ID = '602trhubjjcbk2ilh4ah25k7pn';

const state = {
  data: null,
  familyMap: {},
  familyColorMap: {},
  lang: 'ru', // language of the site: interface and Wikipedia texts
  mapLang: { nodeId: null, chosen: false }, // language to find on the map: chosen by the visitor or taken from the browser
  langDialog: { mode: 'map', tab: 'living' }, // mode: site | map; tab: living | archival | all
  hasPlayedAutoFocus: false,
  autoEntryCancelled: false,
  view: 'fan', // fan | tree | columns
  toolsHidden: false,
  fullscreen: null, // while on: { scrollY, toolsHidden } to return to
  selectedId: null,
  archivalFamily: 'all',
  archivalQuery: '',
  archivalOnlyLeaves: false,
  archivalLimit: 48,
  wikiAbort: null,
  renderer: null,
};

const els = {
  heroCanvas: document.getElementById('heroCanvas'),
  heroDetectedPill: document.getElementById('heroDetectedPill'),
  heroDetectedPrefix: document.getElementById('heroDetectedPrefix'),
  heroDetectedName: document.getElementById('heroDetectedName'),
  heroDetectedPath: document.getElementById('heroDetectedPath'),
  statTotal: document.getElementById('statTotal'),
  statLiving: document.getElementById('statLiving'),
  statArchival: document.getElementById('statArchival'),
  statWiki: document.getElementById('statWiki'),
  westCountBadge: document.getElementById('westCountBadge'),
  eastCountBadge: document.getElementById('eastCountBadge'),
  westFamiliesGrid: document.getElementById('westFamiliesGrid'),
  eastFamiliesGrid: document.getElementById('eastFamiliesGrid'),

  svgViewport: document.getElementById('svgViewport'),
  atlasSvg: document.getElementById('atlasSvg'),
  columnsViewport: document.getElementById('columnsViewport'),
  columnsTrack: document.getElementById('columnsTrack'),
  canvasControls: document.getElementById('canvasControls'),
  atlasSection: document.getElementById('atlas'),
  toggleToolsBtn: document.getElementById('toggleToolsBtn'),
  fullscreenBtn: document.getElementById('fullscreenBtn'),
  canvasBreadcrumb: document.getElementById('canvasBreadcrumb'),
  nodeTooltip: document.getElementById('nodeTooltip'),

  depthSlider: document.getElementById('depthSlider'),
  depthVal: document.getElementById('depthVal'),
  zoomInBtn: document.getElementById('zoomInBtn'),
  zoomOutBtn: document.getElementById('zoomOutBtn'),
  zoomFitBtn: document.getElementById('zoomFitBtn'),
  expandAllVisibleBtn: document.getElementById('expandAllVisibleBtn'),
  expandAllMapBtn: document.getElementById('expandAllMapBtn'),
  focusMyLangBtn: document.getElementById('focusMyLangBtn'),
  focusMyLangLabel: document.getElementById('focusMyLangLabel'),
  visibleNodesCounter: document.getElementById('visibleNodesCounter'),
  visibleNodesCountVal: document.getElementById('visibleNodesCountVal'),
  autoFocusBanner: document.getElementById('autoFocusBanner'),
  autoFocusStep: document.getElementById('autoFocusStep'),
  autoFocusStopBtn: document.getElementById('autoFocusStopBtn'),
  toggleSemiticLinksBtn: document.getElementById('toggleSemiticLinksBtn'),
  toggleSpeakerWidthBtn: document.getElementById('toggleSpeakerWidthBtn'),
  speakerLegend: document.getElementById('speakerLegend'),
  familyQuickBar: document.getElementById('familyQuickBar'),
  statusFilterPills: document.getElementById('statusFilterPills'),

  atlasSearchInput: document.getElementById('atlasSearchInput'),
  searchDropdown: document.getElementById('searchDropdown'),
  openSearchBtn: document.getElementById('openSearchBtn'),

  inspector: document.getElementById('inspector'),
  inspectorCloseBtn: document.getElementById('inspectorCloseBtn'),
  inspectorBadges: document.getElementById('inspectorBadges'),
  inspectorBreadcrumb: document.getElementById('inspectorBreadcrumb'),
  inspectorTitle: document.getElementById('inspectorTitle'),
  inspectorAlts: document.getElementById('inspectorAlts'),
  inspectorFocusBtn: document.getElementById('inspectorFocusBtn'),
  inspectorToggleExpandBtn: document.getElementById('inspectorToggleExpandBtn'),
  inspectorCopyLinkBtn: document.getElementById('inspectorCopyLinkBtn'),
  inspectorNoteBox: document.getElementById('inspectorNoteBox'),
  inspectorNoteText: document.getElementById('inspectorNoteText'),
  inspectorPassport: document.getElementById('inspectorPassport'),
  wikiLangBadge: document.getElementById('wikiLangBadge'),
  wikiLoadStatus: document.getElementById('wikiLoadStatus'),
  wikiThumb: document.getElementById('wikiThumb'),
  wikiExtract: document.getElementById('wikiExtract'),
  inspectorCrossSection: document.getElementById('inspectorCrossSection'),
  inspectorCrossList: document.getElementById('inspectorCrossList'),
  inspectorLinks: document.getElementById('inspectorLinks'),
  inspectorChildrenSection: document.getElementById('inspectorChildrenSection'),
  inspectorChildrenCount: document.getElementById('inspectorChildrenCount'),
  inspectorChildrenList: document.getElementById('inspectorChildrenList'),

  archivalSearchInput: document.getElementById('archivalSearchInput'),
  archivalFamilyTabs: document.getElementById('archivalFamilyTabs'),
  archivalCountDisplay: document.getElementById('archivalCountDisplay'),
  archivalOnlyLeaves: document.getElementById('archivalOnlyLeaves'),
  archivalGrid: document.getElementById('archivalGrid'),
  archivalMoreWrap: document.getElementById('archivalMoreWrap'),
  archivalShowMoreBtn: document.getElementById('archivalShowMoreBtn'),

  openLangModalBtn: document.getElementById('openLangModalBtn'),
  heroOpenLangsBtn: document.getElementById('heroOpenLangsBtn'),
  activeLangLabel: document.getElementById('activeLangLabel'),
  openMapLangsBtn: document.getElementById('openMapLangsBtn'),
  langModal: document.getElementById('langModal'),
  closeLangModalBtn: document.getElementById('closeLangModalBtn'),
  langModalTitle: document.getElementById('langModalTitle'),
  langModalSub: document.getElementById('langModalSub'),
  langModeSwitchBtn: document.getElementById('langModeSwitchBtn'),
  langSearchInput: document.getElementById('langSearchInput'),
  langTabs: document.getElementById('langTabs'),
  langPanel: document.getElementById('langPanel'),

  themeToggleBtn: document.getElementById('themeToggleBtn'),
  toast: document.getElementById('toast'),
};

function esc(str = '') {
  return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function fmtNum(n) {
  return Number(n).toLocaleString(state.lang === 'ru' ? 'ru-RU' : 'en-US');
}

function formatSpeakers(n, status = 'living') {
  const val = Number(n || 0);
  if (status === 'extinct') return '† 0';
  if (val <= 0) return t(state.lang, 'speakersNoData');
  const isRu = state.lang === 'ru';
  if (val >= 1e9) {
    const s = (val / 1e9).toFixed(val >= 1e10 ? 1 : 2).replace(/\.0+$/, '');
    return isRu ? `≈ ${s.replace('.', ',')} млрд` : `≈ ${s}B`;
  }
  if (val >= 1e6) {
    const s = (val / 1e6).toFixed(val >= 1e7 ? 0 : 1).replace(/\.0$/, '');
    return isRu ? `≈ ${s.replace('.', ',')} млн` : `≈ ${s}M`;
  }
  if (val >= 1e3) {
    const s = (val / 1e3).toFixed(val >= 1e4 ? 0 : 1).replace(/\.0$/, '');
    return isRu ? `≈ ${s.replace('.', ',')} тыс.` : `≈ ${s}K`;
  }
  return `≈ ${fmtNum(val)}`;
}

/** Node name in the visitor's language where one is known: Russian as on the map, English for the other interfaces. */
function nodeName(node) {
  if (state.lang === 'ru' || !node.titleEn) return node.title;
  const mark = node.title.includes('(†)') ? ' (†)' : node.title.includes('†') ? ' †' : '';
  return `${node.titleEn}${mark}${node.uncertain && !node.titleEn.includes('?') ? ' ?' : ''}`;
}

function famName(fam) {
  return state.lang === 'ru' ? fam.nameRu : fam.nameEn;
}

/** One-line summary shown in the hover tooltip of the fan and the tree. */
function describeNodeMeta(node) {
  const fam = node.familyId ? state.familyMap[node.familyId] : null;
  const status = { extinct: 'statusExtinct', endangered: 'statusEndangered' }[node.status] || 'statusLiving';
  const parts = [
    fam && famName(fam),
    t(state.lang, status),
    node.status !== 'extinct' && `${formatSpeakers(node.speakersTotal, node.status)}${node.speakersTotal ? ` ${t(state.lang, 'speakersUnitShort')}` : ''}`,
    node.descendants > 0 && `${t(state.lang, 'passDescendants')}: ${fmtNum(node.descendants)}`,
    node.note && `★ ${t(state.lang, 'noteLabel')}`,
  ];
  return parts.filter(Boolean).join(' · ');
}

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { els.toast.hidden = true; }, 2400);
}

function prefersReducedMotion() {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

// Browsers throw on any access to localStorage when the visitor has blocked site data
const store = {
  get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch { /* the choice lasts until the page is closed */ }
  },
};

function scrollToSection(id, behavior = prefersReducedMotion() ? 'auto' : 'smooth') {
  // On small screens the toolbar takes a third of the height: go to the map itself
  const target = id === 'atlas' && window.matchMedia('(max-width: 1024px)').matches ? 'atlasStage' : id;
  document.getElementById(target).scrollIntoView({ behavior });
}

/** Runs a change of the page's texts and leaves the section at the top of the window where it was. */
function keepScrollPlace(change) {
  const section = [...document.querySelectorAll('main > section, body > section')].find(el => el.getBoundingClientRect().bottom > 80);
  const before = section?.getBoundingClientRect().top;
  change();
  if (section) window.scrollBy({ top: section.getBoundingClientRect().top - before, behavior: 'instant' });
}

// Web fonts change the height of the sections above the map, so an automatic jump waits for them, but not for long
function whenLayoutSettles() {
  const fonts = new Promise((resolve) => requestAnimationFrame(() => (document.fonts?.ready ?? Promise.resolve()).then(resolve)));
  const limit = new Promise((resolve) => setTimeout(resolve, 2500));
  return Promise.race([fonts, limit]);
}

function getLineage(id) {
  const path = [];
  let cur = state.data.nodes[id];
  while (cur) {
    path.unshift(cur);
    cur = cur.parentId ? state.data.nodes[cur.parentId] : null;
  }
  return path;
}

/* ==========================================================================
   ANIMATED HERO RADIAL CONSTELLATION CANVAS
   ========================================================================== */
function startHeroCanvas(families) {
  const canvas = els.heroCanvas;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1;
  const rays = [];
  const colors = families.map(f => f.color);

  for (let i = 0; i < 64; i++) {
    rays.push({
      angle: (i / 64) * Math.PI * 2,
      speed: (i % 2 === 0 ? 1 : -1) * (0.00018 + (i % 7) * 0.00004),
      len: 0.24 + ((i * 37) % 100) / 300,
      color: colors[i % colors.length],
      dot: (i % 3 === 0),
    });
  }

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  let raf = null;
  let onScreen = true;
  const animated = () => onScreen && !prefersReducedMotion();
  const schedule = () => {
    if (raf === null) raf = requestAnimationFrame(tick);
  };

  const tick = (now) => {
    raf = null;
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h * 0.46;
    const maxR = Math.min(w, h) * 0.62;
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';

    // Subtle concentric rings
    ctx.strokeStyle = isLight ? 'rgba(130, 96, 40, 0.11)' : 'rgba(226, 185, 111, 0.09)';
    ctx.lineWidth = 1;
    [0.22, 0.42, 0.64, 0.86].forEach(f => {
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * f, 0, Math.PI * 2);
      ctx.stroke();
    });

    rays.forEach((ray, i) => {
      const a = ray.angle + now * ray.speed;
      const r1 = maxR * 0.12;
      const r2 = maxR * (ray.len + 0.36);
      const x1 = cx + Math.cos(a) * r1;
      const y1 = cy + Math.sin(a) * r1;
      const x2 = cx + Math.cos(a) * r2;
      const y2 = cy + Math.sin(a) * r2;

      ctx.strokeStyle = ray.color;
      ctx.globalAlpha = isLight ? 0.22 : 0.28;
      ctx.lineWidth = i % 5 === 0 ? 1.4 : 0.8;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      if (ray.dot) {
        ctx.fillStyle = ray.color;
        ctx.globalAlpha = isLight ? 0.45 : 0.65;
        ctx.beginPath();
        ctx.arc(x2, y2, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
    if (animated()) schedule();
  };

  resize();
  window.addEventListener('resize', () => {
    resize();
    schedule();
  });
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (animated()) schedule();
  }).observe(canvas);
  // The rays take their opacity from the theme, so a still picture is redrawn when it changes
  new MutationObserver(schedule).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  schedule();
}

/* ==========================================================================
   CHAPTER 2: RENDER 7 FAMILIES BENTO CARDS
   ========================================================================== */
function renderFamilyShowcase() {
  const westEl = els.westFamiliesGrid;
  const eastEl = els.eastFamiliesGrid;
  westEl.innerHTML = '';
  eastEl.innerHTML = '';

  const westTotal = state.data.nodes[state.data.meta.westId].descendants + 1;
  const eastTotal = state.data.nodes[state.data.meta.eastId].descendants + 1;
  els.westCountBadge.textContent = `${fmtNum(westTotal)}`;
  els.eastCountBadge.textContent = `${fmtNum(eastTotal)}`;

  for (const fam of state.data.families) {
    const livingPct = Math.round((fam.livingNodes / Math.max(1, fam.totalNodes)) * 100);
    const extinctPct = 100 - livingPct;
    const card = document.createElement('article');
    card.className = 'family-card reveal visible';
    card.style.setProperty('--fam-color', fam.color);
    card.innerHTML = `
      <div class="family-card-top">
        <h3 class="family-card-name">${esc(state.lang === 'ru' ? fam.nameRu : `${fam.nameEn} · ${fam.nameRu}`)}</h3>
        <span class="family-card-total">${fmtNum(fam.totalNodes)}</span>
      </div>
      <div class="family-card-speakers">${esc(formatSpeakers(fam.speakersTotal, 'living'))} ${esc(t(state.lang, 'speakersUnitShort'))} (L1)</div>
      <div class="family-scripts">${esc(fam.scripts)}</div>
      <p class="family-summary">${esc(state.lang === 'ru' ? fam.summaryRu : t(state.lang, `familySummary_${fam.key}`))}</p>
      <div class="family-bar-wrap">
        <div class="family-bar" aria-hidden="true">
          <div class="family-bar-living" style="width:${livingPct}%"></div>
          <div class="family-bar-extinct" style="width:${extinctPct}%"></div>
        </div>
        <div class="family-card-foot">
          <span>${fmtNum(fam.livingNodes)} ${t(state.lang, 'filterLiving').toLowerCase()} · ${fmtNum(fam.extinctNodes + fam.endangeredNodes)} †</span>
          <button type="button" class="family-action-link">${esc(t(state.lang, 'focusOnFan'))}</button>
        </div>
      </div>
    `;
    card.addEventListener('click', () => {
      jumpToNodeOnAtlas(fam.id, true);
    });
    (fam.macro === 'west' ? westEl : eastEl).appendChild(card);
  }
}

/* ==========================================================================
   FAMILY QUICK BAR & MILLER COLUMNS VIEW
   ========================================================================== */
function renderFamilyQuickBar() {
  els.familyQuickBar.innerHTML = '';
  for (const fam of state.data.families) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fam-chip';
    btn.style.setProperty('--fam-color', fam.color);
    btn.innerHTML = `<span class="fam-dot"></span><span>${esc(famName(fam))}</span>`;
    btn.addEventListener('click', () => {
      if (state.view === 'columns') {
        selectNode(fam.id);
      } else {
        state.renderer.expandSubtree(fam.id, 1);
        state.renderer.focusNode(fam.id, 0.78);
        selectNode(fam.id, { skipFocus: true });
      }
    });
    els.familyQuickBar.appendChild(btn);
  }
}

function renderMillerColumns() {
  const track = els.columnsTrack;
  track.innerHTML = '';
  const lineage = getLineage(state.selectedId || state.data.meta.rootId);

  // Build column for root's children, then each selected node's children along the lineage
  const columns = [];
  columns.push({ parent: null, title: t(state.lang, 'rootLabel'), items: [state.data.meta.rootId] });
  for (const node of lineage) {
    if (node.children.length > 0) {
      columns.push({ parent: node, title: nodeName(node), items: node.children });
    }
  }

  const activeSet = new Set(lineage.map(n => n.id));

  columns.forEach((col) => {
    const colEl = document.createElement('div');
    colEl.className = 'miller-col';
    colEl.innerHTML = `
      <div class="miller-col-head">
        <span>${esc(col.title.slice(0, 26))}</span>
        <span>${col.items.length}</span>
      </div>
    `;
    const listEl = document.createElement('div');
    listEl.className = 'miller-col-list';

    col.items.forEach(nid => {
      const n = state.data.nodes[nid];
      if (!n) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `miller-item${activeSet.has(nid) ? ' active' : ''}${n.status === 'extinct' ? ' extinct' : ''}`;
      btn.innerHTML = `
        <span>${esc(nodeName(n))}</span>
        <span class="miller-item-meta">${n.children.length > 0 ? `${n.children.length} ›` : (n.wikiUrl ? '↗' : '')}</span>
      `;
      btn.addEventListener('click', () => {
        selectNode(nid, { skipFocus: true });
        // The columns are rebuilt on selection: give keyboard focus back to the chosen item
        track.querySelector(`[data-id="${nid}"]`)?.focus({ preventScroll: true });
      });
      btn.dataset.id = nid;
      listEl.appendChild(btn);
    });

    colEl.appendChild(listEl);
    track.appendChild(colEl);
  });

  // Smooth horizontal scroll to latest column
  requestAnimationFrame(() => {
    track.querySelectorAll('.miller-item.active').forEach((el) => {
      const list = el.parentElement;
      list.scrollTop = el.offsetTop - list.offsetTop - (list.clientHeight - el.offsetHeight) / 2;
    });
    els.columnsViewport.scrollTo({ left: track.scrollWidth, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  });
}

/* ==========================================================================
   SLIDE-OVER INSPECTOR PANEL + LIVE WIKIPEDIA ENRICHMENT
   ========================================================================== */
function buildStructuredFallbackDescription(node) {
  const lineage = getLineage(node.id);
  const fam = node.familyId ? state.familyMap[node.familyId] : null;
  const parent = node.parentId ? state.data.nodes[node.parentId] : null;
  const statusStr = node.status === 'extinct' ? 'вымерший (архивный) языковой узел †'
    : node.status === 'endangered' ? 'находящийся на грани исчезновения / возрождаемый языковой узел (†)'
    : 'живой языковой узел';

  if (state.lang !== 'ru') {
    const stEn = node.status === 'extinct' ? 'extinct (archival) node †'
      : node.status === 'endangered' ? 'critically endangered / revived node (†)'
      : 'living node';
    return `${nodeName(node)}: ${stEn}${fam ? ` within the ${fam.nameEn} family` : ''}${parent ? `, under “${nodeName(parent)}”` : ''}.` +
      (node.descendants > 0 ? ` Contains ${node.descendants} nested branches and languages (${node.extinctDescendants} archival †).` : ' Terminal language or dialect on the genealogical tree.') +
      ` Lineage depth: ${lineage.length - 1}.`;
  }

  return `${node.title}: ${statusStr}` +
    `${fam ? ` в составе семьи «${fam.nameRu}»` : ''}` +
    `${parent ? ` (родительская ветвь: «${parent.title}»)` : ''}. ` +
    (node.descendants > 0
      ? `Объединяет ${fmtNum(node.descendants)} вложенных узлов (${fmtNum(node.extinctDescendants)} вымерших †).`
      : 'Конечный язык или диалект на генеалогическом древе.');
}

/** The text in the card is the atlas's own, not Wikipedia's. */
function showAtlasEntryBadge() {
  els.wikiLangBadge.textContent = t(state.lang, 'atlasEntry');
  els.wikiLoadStatus.textContent = '';
}

async function loadWikiIntoInspector(node) {
  if (state.wikiAbort) state.wikiAbort.abort();
  state.wikiAbort = new AbortController();
  const signal = state.wikiAbort.signal;

  els.wikiThumb.hidden = true;
  els.wikiThumb.removeAttribute('src');

  // No article, or a link to a section of an overview article, whose lead would describe something else
  if (!node.wikiTitle) {
    showAtlasEntryBadge();
    els.wikiExtract.textContent = buildStructuredFallbackDescription(node);
    return;
  }

  els.wikiLangBadge.textContent = `Wikipedia (${state.lang.toUpperCase()})`;
  els.wikiLoadStatus.textContent = t(state.lang, 'wikiLoading');
  els.wikiExtract.textContent = buildStructuredFallbackDescription(node);
  els.wikiExtract.removeAttribute('lang');

  try {
    const summary = await fetchNodeWikiSummary(node, state.lang, signal);
    if (signal.aborted) return;
    if (summary && summary.extract) {
      els.wikiLangBadge.textContent = `Wikipedia · ${summary.lang.toUpperCase()}`;
      els.wikiLoadStatus.textContent = summary.description ? summary.description.slice(0, 48) : '✓';
      els.wikiExtract.textContent = summary.extract;
      els.wikiExtract.lang = summary.lang;
      if (summary.thumbnail) {
        els.wikiThumb.src = summary.thumbnail;
        els.wikiThumb.alt = summary.title;
        els.wikiThumb.hidden = false;
      }
      // Update dynamic localized wiki link if translated
      const localizedAnchor = els.inspectorLinks.querySelector('[data-wiki-primary]');
      if (localizedAnchor && summary.url) {
        localizedAnchor.href = summary.url;
        localizedAnchor.querySelector('span').textContent = `Wikipedia (${summary.lang.toUpperCase()}): ${summary.title}`;
      }
    } else {
      showAtlasEntryBadge();
    }
  } catch (err) {
    if (err.name !== 'AbortError') showAtlasEntryBadge();
  }
}

function selectNode(id, { skipFocus = false, keepHash = false } = {}) {
  const node = state.data.nodes[id];
  if (!node) return;
  state.selectedId = id;
  els.inspector.classList.remove('collapsed');

  // Update URL hash cleanly without scrolling jump
  if (!keepHash && window.location.hash !== `#node=${id}`) {
    history.replaceState(null, '', `#node=${id}`);
  }

  // Update canvas breadcrumb
  const lineage = getLineage(id);
  renderBreadcrumbs(lineage);

  // Badges
  const fam = node.familyId ? state.familyMap[node.familyId] : null;
  const badges = [];
  if (fam) {
    badges.push(`<span class="badge badge-family" style="--fam-color:${fam.color}">${esc(famName(fam))}</span>`);
  }
  if (node.status === 'extinct') {
    badges.push(`<span class="badge badge-extinct">${esc(t(state.lang, 'statusExtinct'))}</span>`);
  } else if (node.status === 'endangered') {
    badges.push(`<span class="badge badge-endangered">${esc(t(state.lang, 'statusEndangered'))}</span>`);
  } else {
    badges.push(`<span class="badge badge-living">${esc(t(state.lang, 'statusLiving'))}</span>`);
  }
  if (node.uncertain) {
    badges.push(`<span class="badge badge-uncertain">${esc(t(state.lang, 'statusUncertain'))}</span>`);
  }
  if (node.style === 'semitic-traditional') {
    badges.push(`<span class="badge" style="color:#7CCBFF;border-color:#7CCBFF55">${esc(t(state.lang, 'semiticTraditional'))}</span>`);
  } else if (node.style === 'semitic-hetzron') {
    badges.push(`<span class="badge" style="color:#D0A8FF;border-color:#D0A8FF55">${esc(t(state.lang, 'semiticHetzron'))}</span>`);
  }
  // Glottolog tells degrees of endangerment apart; show its word where it says more than the badge above
  const glottologStatus = node.glottologStatus;
  if (glottologStatus && glottologStatus !== 'not_endangered' && glottologStatus !== node.status) {
    badges.push(`<span class="badge badge-endangered">Glottolog: ${esc(t(state.lang, `glottolog_${glottologStatus}`))}</span>`);
  }
  if (node.added && node.glottocode) {
    badges.push(`<span class="badge badge-added">${esc(t(state.lang, 'addedFromGlottolog'))}</span>`);
  }
  els.inspectorBadges.innerHTML = badges.join('');

  // Title & alternative names
  els.inspectorTitle.textContent = nodeName(node);
  // Next to an English name, show the name the map itself uses
  const altNames = nodeName(node) === node.title ? node.altNames : [node.title];
  els.inspectorAlts.innerHTML = altNames.map(a => `<span class="alt-chip">${esc(a)}</span>`).join('');

  // Note
  if (node.note) {
    els.inspectorNoteBox.hidden = false;
    els.inspectorNoteText.textContent = node.note;
  } else {
    els.inspectorNoteBox.hidden = true;
  }

  // Passport stats (4 tiles including approximate L1 speakers)
  els.inspectorPassport.innerHTML = `
    <div class="pass-item pass-item-speakers" title="${esc(t(state.lang, 'speakerLegendTitle'))}">
      <span class="pass-val"><bdi>${esc(formatSpeakers(node.speakersTotal, node.status))}</bdi></span>
      <span class="pass-key">${esc(t(state.lang, 'passSpeakers'))}</span>
    </div>
    <div class="pass-item"><span class="pass-val">${node.depth}</span><span class="pass-key">${esc(t(state.lang, 'passDepth'))}</span></div>
    <div class="pass-item"><span class="pass-val">${fmtNum(node.children.length)}</span><span class="pass-key">${esc(t(state.lang, 'passChildren'))}</span></div>
    <div class="pass-item"><span class="pass-val">${fmtNum(node.descendants)}</span><span class="pass-key">${esc(t(state.lang, 'passDescendants'))}</span></div>
  `;

  // Toggle expand button visibility
  els.inspectorToggleExpandBtn.hidden = node.children.length === 0;

  // Cross-links (13 Semitic relationships)
  const crossMatches = state.data.relationships
    .filter(r => r.end1 === id || r.end2 === id)
    .map(r => state.data.nodes[r.end1 === id ? r.end2 : r.end1])
    .filter(Boolean);
  if (crossMatches.length > 0) {
    els.inspectorCrossSection.hidden = false;
    els.inspectorCrossList.innerHTML = '';
    crossMatches.forEach(peer => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'child-row';
      btn.innerHTML = `<span>⇄ ${esc(nodeName(peer))}</span><span class="child-row-count">→</span>`;
      btn.addEventListener('click', () => jumpToNodeOnAtlas(peer.id, false));
      els.inspectorCrossList.appendChild(btn);
    });
  } else {
    els.inspectorCrossSection.hidden = true;
  }

  // External Links
  const linksHtml = [];
  if (node.wikiUrl) {
    linksHtml.push(
      `<a class="ext-link-btn" data-wiki-primary="1" href="${esc(node.wikiUrl)}" target="_blank" rel="noopener noreferrer">` +
      `<span>Wikipedia (${(node.wikiLang || 'ru').toUpperCase()}): ${esc(node.wikiTitle || nodeName(node))}</span><span>↗</span></a>`
    );
    if (state.lang !== (node.wikiLang || 'ru')) {
      linksHtml.push(
        `<a class="ext-link-btn" href="${esc(node.wikiUrl)}" target="_blank" rel="noopener noreferrer">` +
        `<span>${esc(t(state.lang, 'originalWikiLink'))}</span><span>↗</span></a>`
      );
    }
  }
  const searchLink = (url, query, labelKey) => linksHtml.push(
    `<a class="ext-link-btn" href="${url}${encodeURIComponent(query)}" target="_blank" rel="noopener noreferrer">` +
    `<span>${esc(t(state.lang, labelKey))}</span><span>↗</span></a>`
  );
  if (node.glottocode) {
    linksHtml.push(
      `<a class="ext-link-btn" href="https://glottolog.org/resource/languoid/id/${node.glottocode}" target="_blank" rel="noopener noreferrer">` +
      `<span>Glottolog: ${node.glottocode}</span><span>↗</span></a>`
    );
  }
  // Glottolog and English Wikipedia find nothing by a Russian name
  const englishName = node.titleEn || node.wikiEn;
  if (englishName) {
    if (!node.glottocode && !node.added) searchLink('https://glottolog.org/glottolog?search=', englishName.replace(/ (languages?|dialects?|(sub-)?branch|(sub)?group)$/, ''), 'glottologLink');
    searchLink('https://en.wikipedia.org/w/index.php?search=', englishName, 'enWikiLink');
  } else {
    searchLink('https://ru.wikipedia.org/w/index.php?search=', node.title.replace(/[†?()]/g, '').split('/')[0].trim(), 'ruWikiLink');
  }
  els.inspectorLinks.innerHTML = linksHtml.join('');

  // Direct Children list
  if (node.children.length > 0) {
    els.inspectorChildrenSection.hidden = false;
    els.inspectorChildrenCount.textContent = fmtNum(node.children.length);
    els.inspectorChildrenList.innerHTML = '';
    node.children.forEach(cid => {
      const ch = state.data.nodes[cid];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `child-row${ch.status === 'extinct' ? ' extinct' : ''}`;
      btn.innerHTML = `<span>${esc(nodeName(ch))}</span><span class="child-row-count">${ch.descendants > 0 ? `+${ch.descendants}` : '•'}</span>`;
      btn.addEventListener('click', () => {
        if (state.view === 'columns') {
          selectNode(cid, { skipFocus: true });
        } else {
          state.renderer.focusNode(cid);
          selectNode(cid, { skipFocus: true });
        }
      });
      els.inspectorChildrenList.appendChild(btn);
    });
  } else {
    els.inspectorChildrenSection.hidden = true;
  }

  // Sync columns or fan focus
  if (state.view === 'columns') {
    renderMillerColumns();
  } else if (!skipFocus && state.renderer) {
    state.renderer.focusNode(id);
  }

  // Fetch Wikipedia live summary asynchronously
  loadWikiIntoInspector(node);
}

function renderBreadcrumbs(lineage) {
  const buildTrail = (container) => {
    container.innerHTML = '';
    lineage.forEach((n, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.className = 'crumb-sep';
        sep.textContent = '›';
        container.appendChild(sep);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `crumb-btn${idx === lineage.length - 1 ? ' current' : ''}`;
      const name = nodeName(n);
      btn.textContent = name.length > 26 ? name.slice(0, 25) + '…' : name;
      btn.addEventListener('click', () => selectNode(n.id));
      container.appendChild(btn);
    });
  };
  buildTrail(els.canvasBreadcrumb);
  // Show the end of a long trail; scrollIntoView() here would stop the page's own smooth scroll
  const rtl = document.documentElement.dir === 'rtl';
  els.canvasBreadcrumb.scrollLeft = els.canvasBreadcrumb.scrollWidth * (rtl ? -1 : 1);
  buildTrail(els.inspectorBreadcrumb);
}

function jumpToNodeOnAtlas(id, expandChildren = false) {
  // The visitor has chosen where to go: the automatic language focus must not take the map away
  state.hasPlayedAutoFocus = true;
  scrollToSection('atlas');
  if (state.view !== 'columns' && state.renderer) {
    if (expandChildren) {
      state.renderer.expandSubtree(id, 1);
    }
    state.renderer.focusNode(id, 0.85);
    selectNode(id, { skipFocus: true });
  } else {
    selectNode(id, { skipFocus: true });
  }
}

/* ==========================================================================
   INSTANT FUZZY SEARCH ACROSS ALL NODES
   ========================================================================== */
function foldText(str) {
  return str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * Names of the languages in every language of the site and in their own, so that the search does not depend
 * on the interface: "армянский", "Armenian" and "հայերեն" find the same node.
 */
function getLanguageNames() {
  if (getLanguageNames.cache) return getLanguageNames.cache;
  const aliases = new Map();
  const autonyms = new Map();
  const add = (id, name) => {
    if (!id || !name) return;
    if (!aliases.has(id)) aliases.set(id, new Set());
    aliases.get(id).add(foldText(name));
  };
  const addOwn = (id, name) => {
    add(id, name);
    if (name && !autonyms.has(id)) autonyms.set(id, name);
  };
  for (const l of MAP_UI_LANGUAGES) {
    addOwn(l.nodeId, l.native);
    add(l.nodeId, l.label);
  }
  for (const fam of state.data.families) add(fam.id, fam.nameEn);
  if (typeof Intl.DisplayNames === 'function') {
    const nameIn = (locale, tag) => {
      try {
        return new Intl.DisplayNames([locale], { type: 'language', fallback: 'none' }).of(tag);
      } catch {
        return null; // tag unknown to this browser
      }
    };
    const known = (tag) => Intl.DisplayNames.supportedLocalesOf([tag]).length > 0;
    const tags = Object.entries(BCP47_NODE_MAP);
    for (const [tag, id] of tags) if (!tag.includes('-') && known(tag)) addOwn(id, nameIn(tag, tag));
    for (const locale of MAP_UI_LANGUAGES.map(l => l.code).filter(known)) {
      const names = new Intl.DisplayNames([locale], { type: 'language', fallback: 'none' });
      for (const [tag, id] of tags) {
        try { add(id, names.of(tag)); } catch { /* tag unknown to this browser */ }
      }
    }
  }
  getLanguageNames.cache = { aliases, autonyms };
  return getLanguageNames.cache;
}

/** How well a folded name answers a folded query: 0 is no match. */
function rankName(name, q) {
  if (name === q) return 100;
  if (name.startsWith(q)) return 80;
  if (name.includes(` ${q}`)) return 60;
  return name.includes(q) ? 50 : 0;
}

/** A name in a foreign language counts from the start of a word only: inside words short queries match by accident. */
function rankAliases(nodeId, q) {
  let best = 0;
  for (const alias of getLanguageNames().aliases.get(nodeId) || []) best = Math.max(best, rankName(alias, q));
  return best >= 60 ? best : 0;
}

function searchNodes(query, { limit = Infinity, inNotes = false } = {}) {
  const q = foldText(query.trim());
  if (!q) return [];
  const results = [];
  for (const n of Object.values(state.data.nodes)) {
    let score = Math.max(rankName(foldText(n.title), q), rankName(foldText(n.titleEn || ''), q), n.wikiEn ? rankName(foldText(n.wikiEn), q) * 0.9 : 0);
    score = Math.max(score, rankAliases(n.id, q));
    if (!score && inNotes && n.note && foldText(n.note).includes(q)) score = 20;
    if (score > 0) results.push({ node: n, score });
  }
  results.sort((a, b) => b.score - a.score || a.node.depth - b.node.depth);
  return results.slice(0, limit).map(r => r.node);
}

function bindSearch() {
  const input = els.atlasSearchInput;
  const dd = els.searchDropdown;

  const update = () => {
    const matches = searchNodes(input.value, { limit: 24, inNotes: true });
    if (!input.value.trim()) {
      dd.hidden = true;
      return;
    }
    dd.innerHTML = '';
    if (matches.length === 0) {
      dd.innerHTML = `<div class="search-item"><span class="search-item-path">${esc(t(state.lang, 'searchEmpty'))}</span></div>`;
    } else {
      matches.forEach(n => {
        const fam = n.familyId ? state.familyMap[n.familyId] : null;
        const path = getLineage(n.id).slice(1, -1).map(nodeName).join(' › ');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'search-item';
        btn.innerHTML = `
          <span class="search-item-main">
            <span class="search-item-title">${esc(nodeName(n))}</span>
            <span class="search-item-path">${esc(path || t(state.lang, 'rootLabel'))}</span>
          </span>
          <span class="search-item-dot" style="background:${fam ? fam.color : '#E2B96F'}"></span>
        `;
        btn.addEventListener('click', () => {
          dd.hidden = true;
          input.value = '';
          jumpToNodeOnAtlas(n.id, false);
        });
        dd.appendChild(btn);
      });
    }
    dd.hidden = false;
  };

  const openSearch = () => {
    document.getElementById('atlas').scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    input.focus({ preventScroll: true });
  };

  input.addEventListener('input', update);
  input.addEventListener('focus', update);
  // Enter opens the first match; the arrows walk through the list
  els.atlasSearchInput.closest('.atlas-search-wrap').addEventListener('keydown', (e) => {
    const items = [...dd.querySelectorAll('button.search-item')];
    if (dd.hidden || items.length === 0) return;
    if (e.key === 'Enter' && e.target === input) {
      e.preventDefault();
      items[0].click();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = items.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1);
      (items[next] || (next < 0 ? input : items[items.length - 1])).focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.atlas-search-wrap')) dd.hidden = true;
  });

  // The map from the keyboard: arrows walk the tree, Enter opens and closes a branch
  document.getElementById('atlasSvg').addEventListener('keydown', (e) => {
    const node = state.data.nodes[state.selectedId] || state.data.nodes[state.data.meta.rootId];
    const siblings = state.data.nodes[node.parentId]?.children || [node.id];
    const step = (delta) => siblings[(siblings.indexOf(node.id) + delta + siblings.length) % siblings.length];
    const target = {
      ArrowLeft: node.parentId, ArrowRight: node.children[0], ArrowUp: step(-1), ArrowDown: step(1),
    }[e.key];
    if (target) {
      e.preventDefault();
      state.renderer.focusNode(target);
      selectNode(target, { skipFocus: true });
    } else if ((e.key === 'Enter' || e.key === ' ') && node.children.length) {
      e.preventDefault();
      state.renderer.toggleExpand(node.id);
    }
  });

  // Keyboard shortcut `/` or Cmd+K
  document.addEventListener('keydown', (e) => {
    if (!els.langModal.hidden && e.key !== 'Escape') return;
    if ((e.key === '/' && document.activeElement.tagName !== 'INPUT') || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      openSearch();
    } else if (e.key === 'Escape') {
      const nothingOpen = dd.hidden && els.langModal.hidden;
      dd.hidden = true;
      closeLangModal();
      if (nothingOpen) setFullscreen(false);
    }
  });

  els.openSearchBtn.addEventListener('click', () => {
    openSearch();
  });
}

/* ==========================================================================
   CHAPTER 4: DEDICATED ARCHIVAL LANGUAGES HALL
   ========================================================================== */
function getFilteredArchivalNodes() {
  const q = foldText(state.archivalQuery.trim());
  return Object.values(state.data.nodes).filter(n => {
    if (n.status !== 'extinct' && n.status !== 'endangered') return false;
    if (state.archivalFamily !== 'all' && n.familyId !== state.archivalFamily) return false;
    if (state.archivalOnlyLeaves && !n.isLeaf) return false;
    if (q) {
      const hay = foldText(`${n.title} ${n.titleEn || ''} ${n.wikiEn || ''} ${n.note || ''}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  }).sort((a, b) => a.depth - b.depth || nodeName(a).localeCompare(nodeName(b), state.lang));
}

function renderArchivalTabs() {
  els.archivalFamilyTabs.innerHTML = '';
  const allBtn = document.createElement('button');
  allBtn.type = 'button';
  allBtn.className = `filter-pill pill-archival${state.archivalFamily === 'all' ? ' active' : ''}`;
  allBtn.textContent = `${t(state.lang, 'allFamiliesTab')} (${state.data.meta.counts.archival})`;
  allBtn.addEventListener('click', () => {
    state.archivalFamily = 'all';
    state.archivalLimit = 48;
    renderArchivalTabs();
    renderArchivalGrid();
  });
  els.archivalFamilyTabs.appendChild(allBtn);

  for (const fam of state.data.families) {
    const count = fam.extinctNodes + fam.endangeredNodes;
    if (count === 0) continue;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `filter-pill${state.archivalFamily === fam.id ? ' active' : ''}`;
    btn.innerHTML = `<span class="fam-dot" style="display:inline-block;margin-inline-end:6px;background:${fam.color}"></span>${esc(famName(fam))} (${count})`;
    btn.addEventListener('click', () => {
      state.archivalFamily = fam.id;
      state.archivalLimit = 48;
      renderArchivalTabs();
      renderArchivalGrid();
    });
    els.archivalFamilyTabs.appendChild(btn);
  }
}

function renderArchivalGrid() {
  const list = getFilteredArchivalNodes();
  els.archivalCountDisplay.textContent = `${fmtNum(list.length)} †`;
  const slice = list.slice(0, state.archivalLimit);
  els.archivalGrid.innerHTML = '';

  slice.forEach(n => {
    const fam = n.familyId ? state.familyMap[n.familyId] : null;
    const path = getLineage(n.id).slice(2, -1).map(nodeName).join(' › ');
    const card = document.createElement('article');
    card.className = 'archival-card';
    card.style.setProperty('--fam-color', fam ? fam.color : '#D88C72');
    card.innerHTML = `
      <div class="archival-card-top">
        <h3 class="archival-card-title">${esc(nodeName(n))}</h3>
        <span class="badge ${n.status === 'endangered' ? 'badge-endangered' : 'badge-extinct'}">${n.status === 'endangered' ? '(†)' : '†'}</span>
      </div>
      <div class="archival-card-path">${esc(path || (fam ? famName(fam) : ''))}</div>
      ${n.note ? `<p class="archival-card-note">${esc(n.note)}</p>` : ''}
      <div class="archival-card-actions">
        <button type="button" class="archival-btn" data-act="inspect">${esc(t(state.lang, 'openCard'))}</button>
        <div>
          ${n.wikiUrl ? `<a class="archival-btn" href="${esc(n.wikiUrl)}" target="_blank" rel="noopener noreferrer">Wikipedia ↗</a>` : ''}
          <button type="button" class="archival-btn" data-act="fan">${esc(t(state.lang, 'focusOnFan'))}</button>
        </div>
      </div>
    `;
    card.querySelector('[data-act="inspect"]').addEventListener('click', () => jumpToNodeOnAtlas(n.id, false));
    card.querySelector('[data-act="fan"]').addEventListener('click', () => jumpToNodeOnAtlas(n.id, false));
    els.archivalGrid.appendChild(card);
  });

  els.archivalMoreWrap.hidden = list.length <= state.archivalLimit;
}

/* ==========================================================================
   LANGUAGE WINDOW: THE LANGUAGE OF THE SITE, OR THE LANGUAGES OF THE MAP
   ========================================================================== */
const LANG_LIST_LIMIT = 90;

const MAP_LANG_TABS = {
  living: (n) => n.isLanguage,
  archival: (n) => n.status !== 'living',
  all: () => true,
};

const ICONIC_ARCHIVAL_IDS = [
  '6po9ren035158vfg9r9ju0j9rs', // староегипетский ранний †
  '776fe12vkmk3tpnjh1ovrm8mu0', // аккадский †
  '0sf0djdj1ohja5vjvgglm8ibjv', // эблаитский †
  '4ammpcbq1rm9kv9gei6toh7kl0', // угаритский †
  '1lpks7g2dm5618fsls84dgkfd6', // финикийский †
  '2l7uvam6ki76dli0a9eiahce8p', // авестийский †
  '57nsk5dj47kqua9nlnlbcbgpe2', // древнегреческий †
  '0cogpr0h4mbbtfram888jtc8qp', // прусский †
  '6f5gmv2f37i0rotcm6or6rvmqn', // тохарская ветвь †
  '1loiiolbf3f4skfdklv0uurp7n', // анатолийская ветвь †
  '2d1nil4svq08cdbh1gkit8aj78', // восточногерманская группа †
  '5h2gqre6qqrh55le8k8323chl2', // латино-фалискская группа †
];

function langLabel(lang) {
  if (state.lang === 'ru') return lang.code === 'ru' ? 'Русский' : lang.label;
  return (typeof Intl.DisplayNames === 'function' && new Intl.DisplayNames([state.lang, 'en'], { type: 'language' }).of(lang.code)) || lang.code.toUpperCase();
}

function langButton({ name, details, className = '', active = false, onPick }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `lang-option ${className}${active ? ' active' : ''}`;
  if (active) btn.setAttribute('aria-current', 'true');
  // <bdi> keeps a right-to-left name from pulling the number beside it into its own order
  const detail = details.filter(Boolean).map(part => `<bdi>${esc(part)}</bdi>`).join(' · ');
  btn.innerHTML = `<span class="lang-native">${esc(name)}</span><span class="lang-en">${detail}</span>`;
  btn.addEventListener('click', onPick);
  return btn;
}

function langNote(text) {
  const note = document.createElement('p');
  note.className = 'modal-list-note';
  note.textContent = text;
  return note;
}

function langGrid(buttons) {
  const grid = document.createElement('div');
  grid.className = 'lang-grid';
  grid.append(...buttons);
  return grid;
}

/** One block per family, in the order of the map. */
function langFamilyBlocks(items, familyKeyOf, toButton, remark) {
  return state.data.families.flatMap((fam) => {
    const own = items.filter(item => familyKeyOf(item) === fam.key);
    if (own.length === 0) return [];
    const block = document.createElement('div');
    block.className = 'lang-family-block';
    block.innerHTML = `
      <h4 class="lang-family-title" style="--fam-color:${fam.color}">
        <span class="fam-dot" style="background:${fam.color}"></span>
        <span>${esc(famName(fam))}</span>
        <span class="lang-family-remark">${esc(remark(fam, own))}</span>
      </h4>
    `;
    block.appendChild(langGrid(own.map(toButton)));
    return [block];
  });
}

/** Buttons that scroll a long list to one of its family blocks. */
function langJumpBar(blocks) {
  const bar = document.createElement('div');
  bar.className = 'lang-jump';
  for (const block of blocks) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'modal-tab';
    btn.append(...[...block.querySelector('.lang-family-title').children].slice(0, 2).map(el => el.cloneNode(true)));
    btn.addEventListener('click', () => block.scrollIntoView({ block: 'start' }));
    bar.appendChild(btn);
  }
  return bar;
}

function siteLangButton(lang) {
  return langButton({
    name: lang.native,
    details: [langLabel(lang), !hasOwnStrings(lang.code) && t(state.lang, 'uiInEnglish')],
    active: lang.code === state.lang,
    onPick: () => {
      store.set('pranostratic_lang', lang.code);
      closeLangModal();
      keepScrollPlace(() => setLanguage(lang.code));
    },
  });
}

function renderSiteLanguages(query) {
  const q = foldText(query);
  if (!q) return langFamilyBlocks(MAP_UI_LANGUAGES, l => l.familyKey, siteLangButton, fam => `· ${fam.scripts}`);
  const found = MAP_UI_LANGUAGES
    .map(lang => ({ lang, score: Math.max(rankName(foldText(langLabel(lang)), q), rankAliases(lang.nodeId, q)) }))
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score);
  if (found.length > 0) return [langGrid(found.map(r => siteLangButton(r.lang)))];

  // Not a language of the site, but the visitor may be looking for it on the map
  const onMap = searchNodes(query).filter(MAP_LANG_TABS.living).length;
  if (onMap === 0) return [langNote(t(state.lang, 'searchEmpty'))];
  const go = document.createElement('button');
  go.type = 'button';
  go.className = 'btn btn-secondary lang-empty-action';
  go.textContent = t(state.lang, 'siteLangOnMap').replace('{n}', fmtNum(onMap));
  go.addEventListener('click', () => setLangDialog({ mode: 'map', tab: 'living' }));
  return [langNote(t(state.lang, 'siteLangMissing')), go];
}

function mapLangButton(n) {
  const isLanguage = state.langDialog.tab === 'living';
  const fam = n.familyId ? state.familyMap[n.familyId] : null;
  const ownName = getLanguageNames().autonyms.get(n.id);
  const details = isLanguage
    ? [ownName && foldText(ownName) !== foldText(nodeName(n)) ? ownName : nodeName(state.data.nodes[n.parentId]),
      n.speakersTotal > 0 && formatSpeakers(n.speakersTotal, n.status)]
    : [fam ? famName(fam) : t(state.lang, 'rootLabel'), { extinct: '†', endangered: '(†)' }[n.status]];
  return langButton({
    name: nodeName(n),
    details,
    className: `on-map${n.status === 'extinct' ? ' extinct' : ''}`,
    active: isLanguage && state.mapLang.nodeId === n.id,
    onPick: () => {
      closeLangModal();
      if (isLanguage) chooseMapLanguage(n.id);
      else jumpToNodeOnAtlas(n.id, state.langDialog.tab === 'archival');
    },
  });
}

function renderArchivalGateway() {
  const box = document.createElement('div');
  box.className = 'archival-gateway-box';
  box.innerHTML = `
    <div class="archival-gateway-text">
      <h4>${esc(t(state.lang, 'archivalGatewayTitle'))}</h4>
      <p>${esc(t(state.lang, 'archivalGatewayDesc'))}</p>
    </div>
    <button type="button" class="btn btn-secondary">${esc(t(state.lang, 'archivalGatewayBtn'))}</button>
  `;
  box.querySelector('button').addEventListener('click', () => {
    closeLangModal();
    scrollToSection('archival');
  });
  return [box, langGrid(ICONIC_ARCHIVAL_IDS.map(id => mapLangButton(state.data.nodes[id])))];
}

function renderMapLanguages(query, found) {
  const { tab } = state.langDialog;
  const list = found.filter(MAP_LANG_TABS[tab]);
  if (list.length === 0) return [langNote(t(state.lang, 'searchEmpty'))];
  if (!query && tab === 'archival') return renderArchivalGateway();
  if (!query && tab === 'living') {
    const collator = new Intl.Collator([state.lang, 'en']);
    const byName = list
      .map(node => ({ node, name: nodeName(node).replace(/^[^\p{L}]+/u, '') }))
      .sort((a, b) => collator.compare(a.name, b.name))
      .map(r => r.node);
    const blocks = langFamilyBlocks(byName, n => state.familyMap[n.familyId].key, mapLangButton, (_, own) => fmtNum(own.length));
    return [langJumpBar(blocks), ...blocks, langNote(t(state.lang, 'livingLangsNote'))];
  }
  const parts = [langGrid(list.slice(0, LANG_LIST_LIMIT).map(mapLangButton))];
  if (list.length > LANG_LIST_LIMIT) {
    parts.push(langNote(t(state.lang, 'listTruncated').replace('{shown}', fmtNum(LANG_LIST_LIMIT)).replace('{total}', fmtNum(list.length))));
  }
  return parts;
}

function renderLangDialog() {
  const { mode, tab } = state.langDialog;
  const onSite = mode === 'site';
  const query = els.langSearchInput.value.trim();
  setText(els.langModalTitle, state.lang, onSite ? 'siteLangTitle' : 'langModalTitle');
  els.langModalSub.textContent = t(state.lang, onSite ? 'siteLangSub' : 'langModalSub');
  els.langModeSwitchBtn.textContent = onSite
    ? t(state.lang, 'ctaChooseLang')
    : `${t(state.lang, 'siteLangTitle')}: ${getLangMeta(state.lang).native}`;
  els.langTabs.hidden = onSite;

  if (onSite) {
    els.langPanel.replaceChildren(...renderSiteLanguages(query));
  } else {
    const found = query ? searchNodes(query) : Object.values(state.data.nodes);
    // The numbers on the tabs follow the query and show where the matches are
    els.langTabs.querySelectorAll('.modal-tab').forEach((btn) => {
      const own = btn.dataset.langTab === tab;
      btn.classList.toggle('active', own);
      btn.setAttribute('aria-selected', String(own));
      btn.querySelector('.tab-count').textContent = fmtNum(found.filter(MAP_LANG_TABS[btn.dataset.langTab]).length);
    });
    els.langPanel.replaceChildren(...renderMapLanguages(query, found));
  }
  els.langPanel.scrollTop = 0;
}

function setLangDialog(change) {
  Object.assign(state.langDialog, change);
  renderLangDialog();
}

function openLangModal(mode) {
  openLangModal.opener = document.activeElement;
  els.langSearchInput.value = '';
  setLangDialog({ mode, tab: 'living' });
  els.langModal.hidden = false;
  document.body.classList.add('modal-open');
  // On a touch screen the keyboard would cover the list
  (window.matchMedia?.('(pointer: coarse)').matches ? els.closeLangModalBtn : els.langSearchInput).focus();
}

function closeLangModal() {
  if (els.langModal.hidden) return;
  els.langModal.hidden = true;
  document.body.classList.remove('modal-open');
  openLangModal.opener?.focus({ preventScroll: true });
}

function syncVisibleCounter({ visible, total }) {
  if (!els.visibleNodesCountVal) return;
  els.visibleNodesCountVal.textContent = `${fmtNum(visible)} / ${fmtNum(total)}`;
  const isAll = visible >= total;
  if (els.expandAllMapBtn) {
    els.expandAllMapBtn.classList.toggle('active', isAll);
    els.expandAllMapBtn.textContent = isAll ? t(state.lang, 'collapseFanBtn') : t(state.lang, 'expandAllMapBtn');
  }
}

function updateMapLanguageUI() {
  const { nodeId, chosen } = state.mapLang;
  const node = nodeId ? state.data?.nodes[nodeId] : null;
  if (!node) {
    if (els.heroDetectedPill) els.heroDetectedPill.hidden = true;
    if (els.focusMyLangBtn) els.focusMyLangBtn.hidden = true;
    return;
  }

  const lineage = getLineage(node.id);
  const shortTrail = lineage.slice(2, -1).map(n => nodeName(n).split('/')[0].trim()).join(' › ');
  if (els.heroDetectedPill) {
    els.heroDetectedPrefix.dataset.i18n = chosen ? 'chosenPrefix' : 'detectedPrefix';
    els.heroDetectedPrefix.textContent = t(state.lang, els.heroDetectedPrefix.dataset.i18n);
    els.heroDetectedName.textContent = nodeName(node);
    els.heroDetectedPath.textContent = shortTrail ? `· ${shortTrail}` : '';
    els.heroDetectedPill.hidden = false;
  }
  if (els.focusMyLangBtn) {
    const shortName = nodeName(node).split('(')[0].split('/')[0].replace(/ languages?$/, '').trim();
    els.focusMyLangLabel.textContent = `${t(state.lang, 'myLangBtn')}: ${shortName}`;
    setTitle(els.focusMyLangBtn, chosen ? 'titleChosenLang' : 'titleMyLang');
    els.focusMyLangBtn.hidden = false;
  }
}

async function runCinematicLanguageFocus(targetId, { scrollToAtlas = false } = {}) {
  const node = targetId && state.data?.nodes[targetId];
  if (!node || !state.renderer) return;

  state.hasPlayedAutoFocus = true;
  if (state.view === 'columns') setViewMode('fan');
  if (scrollToAtlas) {
    scrollToSection('atlas');
  }

  state.renderer.cancelCinematic();
  if (els.autoFocusBanner) {
    els.autoFocusStep.textContent = nodeName(node);
    els.autoFocusBanner.hidden = false;
  }

  await state.renderer.cinematicFocusNode(node.id, {
    expandChildren: true,
    onStep: (stepNode) => {
      if (els.autoFocusStep) {
        els.autoFocusStep.textContent = nodeName(stepNode);
      }
      renderBreadcrumbs(getLineage(stepNode.id));
    },
    onDone: (finalNode) => {
      if (els.autoFocusBanner) els.autoFocusBanner.hidden = true;
      selectNode(finalNode.id, { skipFocus: true, keepHash: window.location.hash === '' });
    },
  });
}

/** The language to find on the map. The language of the site stays as it is. */
function chooseMapLanguage(id) {
  state.mapLang = { nodeId: id, chosen: true };
  store.set('pranostratic_map_lang', id);
  updateMapLanguageUI();
  runCinematicLanguageFocus(id, { scrollToAtlas: true });
}

/** The language of the interface and of the Wikipedia texts. The map stays where it is. */
function setLanguage(code) {
  state.lang = code;
  els.activeLangLabel.textContent = getLangMeta(code).native;
  applyTranslations(code);
  renderFamilyShowcase();
  renderFamilyQuickBar();
  renderArchivalTabs();
  renderArchivalGrid();
  updateMapLanguageUI();
  if (state.renderer?.layoutNodes.size) state.renderer.render();
  if (state.selectedId) {
    const closed = els.inspector.classList.contains('collapsed');
    selectNode(state.selectedId, { skipFocus: true, keepHash: true });
    els.inspector.classList.toggle('collapsed', closed);
  }
}

/* ==========================================================================
   CONTROLS, THEME & INITIALIZATION
   ========================================================================== */
function markStatusFilter(filter) {
  document.querySelectorAll('#statusFilterPills .filter-pill[data-filter]').forEach((b) => {
    b.classList.toggle('active', b.dataset.filter === filter);
    b.setAttribute('aria-pressed', String(b.dataset.filter === filter));
  });
  // A mark on the button, so that a filter still at work is not forgotten behind the closed panel
  els.toggleToolsBtn.classList.toggle('has-filter', filter !== 'all');
}

/** A tooltip that changes with the state of its button and follows the language. */
function setTitle(btn, key) {
  btn.dataset.i18nTitle = key;
  btn.title = t(state.lang, key);
  if (btn.dataset.i18nAria) {
    btn.dataset.i18nAria = key;
    btn.setAttribute('aria-label', btn.title);
  }
}

function setToolsHidden(hidden) {
  state.toolsHidden = hidden;
  els.atlasSection.classList.toggle('tools-hidden', hidden);
  els.toggleToolsBtn.setAttribute('aria-expanded', String(!hidden));
  setTitle(els.toggleToolsBtn, hidden ? 'titleToolsShow' : 'titleToolsHide');
}

/**
 * The atlas over the whole window. The browser's own full screen is asked for on top of that:
 * iPhones do not offer it to pages, and there the atlas still covers everything the page has.
 */
function setFullscreen(on) {
  if (on === Boolean(state.fullscreen)) return;
  if (on) {
    state.fullscreen = { scrollY: window.scrollY, toolsHidden: state.toolsHidden };
  }
  document.body.classList.toggle('atlas-full', on);
  els.fullscreenBtn.setAttribute('aria-pressed', String(on));
  setTitle(els.fullscreenBtn, on ? 'titleFullscreenExit' : 'titleFullscreen');
  if (on) {
    setToolsHidden(true);
    document.documentElement.requestFullscreen?.()
      .then(() => (state.fullscreen || !document.fullscreenElement ? null : document.exitFullscreen()))
      .catch(() => { /* refused: the window-sized atlas stays */ });
  } else {
    const { scrollY, toolsHidden } = state.fullscreen;
    state.fullscreen = null;
    setToolsHidden(toolsHidden);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    window.scrollTo({ top: scrollY, behavior: 'instant' });
  }
}

function setViewMode(mode) {
  state.renderer?.cancelCinematic();
  state.view = mode;
  document.querySelectorAll('.seg-btn').forEach(b => {
    const active = b.dataset.view === mode;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
  });

  const isColumns = mode === 'columns';
  els.svgViewport.hidden = isColumns;
  els.columnsViewport.hidden = !isColumns;
  // Depth, zoom and the filters act on the drawn map only
  els.canvasControls.hidden = isColumns;
  els.statusFilterPills.hidden = isColumns;

  if (isColumns) {
    renderMillerColumns();
  } else if (state.renderer) {
    state.renderer.mode = mode;
    state.renderer.render();
    state.renderer.fitToView();
  }
}

function setupScrollReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

function bindUI() {
  // Theme
  const applyTheme = (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelector('meta[name="theme-color"]').content = theme === 'light' ? '#F6F1E7' : '#080A0F';
  };
  applyTheme(store.get('pranostratic_theme') === 'light' ? 'light' : 'dark');
  els.themeToggleBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    store.set('pranostratic_theme', next);
  });

  // View Switcher
  document.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => setViewMode(btn.dataset.view));
  });

  // Filters on/off and full screen
  setToolsHidden(store.get('pranostratic_tools') === 'hidden');
  els.toggleToolsBtn.addEventListener('click', () => {
    setToolsHidden(!state.toolsHidden);
    // Full screen opens without the filters by itself: that is not the visitor's choice for the page
    if (!state.fullscreen) store.set('pranostratic_tools', state.toolsHidden ? 'hidden' : 'shown');
  });
  els.fullscreenBtn.addEventListener('click', () => setFullscreen(!state.fullscreen));
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) setFullscreen(false);
  });

  // Depth slider (1 .. maxDepth of the data, all nodes)
  els.depthSlider.addEventListener('input', () => {
    state.renderer?.cancelCinematic();
    const d = Number(els.depthSlider.value);
    const maxD = Number(els.depthSlider.max) || 14;
    els.depthVal.textContent = d >= maxD ? `${d}` : String(d);
    state.renderer.maxDepth = d;
    state.renderer.expandedIds.clear();
    state.renderer.collapsedIds.clear();
    state.renderer.render();
    state.renderer.fitToView({ animate: true });
  });

  // Zoom / Fit / Expand Subtree / Expand All / Focus My Language
  els.zoomInBtn.addEventListener('click', () => state.renderer.zoomStep(1.32));
  els.zoomOutBtn.addEventListener('click', () => state.renderer.zoomStep(1 / 1.32));
  els.zoomFitBtn.addEventListener('click', () => {
    state.renderer?.cancelCinematic();
    state.renderer.fitToView({ animate: true });
  });
  els.expandAllVisibleBtn.addEventListener('click', () => {
    const target = state.selectedId || state.data.meta.rootId;
    state.renderer.expandSubtreeFull(target);
    state.renderer.focusNode(target, 0.92, { animate: true });
  });

  const toggleAllNodes = () => {
    state.renderer?.cancelCinematic();
    const { visible, total } = state.renderer.getVisibleCount();
    const maxD = state.data.meta.maxDepth || 14;
    if (visible >= total) {
      els.depthSlider.value = '3';
      els.depthVal.textContent = '3';
      state.renderer.collapseToDepth(3);
      state.renderer.fitToView({ animate: true });
    } else {
      els.depthSlider.value = String(maxD);
      els.depthVal.textContent = String(maxD);
      state.renderer.expandAllNodes();
      state.renderer.fitToView({ animate: true });
    }
  };
  els.expandAllMapBtn?.addEventListener('click', toggleAllNodes);
  els.visibleNodesCounter?.addEventListener('click', toggleAllNodes);

  const triggerMyLangFocus = () => {
    if (state.mapLang.nodeId) runCinematicLanguageFocus(state.mapLang.nodeId, { scrollToAtlas: true });
  };
  els.focusMyLangBtn?.addEventListener('click', triggerMyLangFocus);
  els.heroDetectedPill?.addEventListener('click', triggerMyLangFocus);
  els.autoFocusStopBtn?.addEventListener('click', () => {
    state.renderer?.cancelCinematic();
    state.renderer?.cancelCameraAnimation();
  });

  // Status filter pills
  document.querySelectorAll('#statusFilterPills .filter-pill[data-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.renderer?.cancelCinematic();
      markStatusFilter(btn.dataset.filter);
      state.renderer.statusFilter = btn.dataset.filter;
      state.renderer.render();
      state.renderer.fitToView();
    });
  });

  // Semitic 13 cross-links toggle
  els.toggleSemiticLinksBtn.addEventListener('click', () => {
    const next = !state.renderer.showSemiticArcs;
    state.renderer.showSemiticArcs = next;
    els.toggleSemiticLinksBtn.classList.toggle('active', next);
    els.toggleSemiticLinksBtn.setAttribute('aria-pressed', String(next));
    if (next) {
      for (const rel of state.data.relationships) {
        state.renderer.expandPathTo(rel.end1);
        state.renderer.expandPathTo(rel.end2);
      }
      state.renderer.focusNode(SEMITIC_ID, 0.7);
      selectNode(SEMITIC_ID, { skipFocus: true });
    } else {
      state.renderer.render();
    }
  });

  // Speaker-proportional branch width toggle
  els.toggleSpeakerWidthBtn?.addEventListener('click', () => {
    const next = !state.renderer.scaleBySpeakers;
    state.renderer.scaleBySpeakers = next;
    els.toggleSpeakerWidthBtn.classList.toggle('active', next);
    els.toggleSpeakerWidthBtn.setAttribute('aria-pressed', String(next));
    if (els.speakerLegend) els.speakerLegend.hidden = !next;
    state.renderer.render();
  });

  // Inspector buttons
  els.inspectorCloseBtn.addEventListener('click', () => els.inspector.classList.add('collapsed'));
  els.inspectorFocusBtn.addEventListener('click', () => {
    if (state.selectedId) {
      if (state.view === 'columns') setViewMode('fan');
      state.renderer.focusNode(state.selectedId, 1.0);
    }
  });
  els.inspectorToggleExpandBtn.addEventListener('click', () => {
    if (state.selectedId && state.renderer) {
      state.renderer.toggleExpand(state.selectedId);
    }
  });
  els.inspectorCopyLinkBtn.addEventListener('click', async () => {
    const url = `${window.location.origin}${window.location.pathname}#node=${state.selectedId}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(t(state.lang, 'copiedToast'));
    } catch {
      showToast(url);
    }
  });

  // Archival Hall controls
  els.archivalSearchInput.addEventListener('input', () => {
    state.archivalQuery = els.archivalSearchInput.value;
    state.archivalLimit = 48;
    renderArchivalGrid();
  });
  els.archivalOnlyLeaves.addEventListener('change', () => {
    state.archivalOnlyLeaves = els.archivalOnlyLeaves.checked;
    state.archivalLimit = 48;
    renderArchivalGrid();
  });
  els.archivalShowMoreBtn.addEventListener('click', () => {
    state.archivalLimit += 60;
    renderArchivalGrid();
  });

  // Language window: the header opens the languages of the site, the other buttons those of the map
  els.openLangModalBtn.addEventListener('click', () => openLangModal('site'));
  els.heroOpenLangsBtn.addEventListener('click', () => openLangModal('map'));
  els.openMapLangsBtn.addEventListener('click', () => openLangModal('map'));
  els.langModeSwitchBtn.addEventListener('click', () => {
    setLangDialog({ mode: state.langDialog.mode === 'site' ? 'map' : 'site', tab: 'living' });
  });
  els.langSearchInput.addEventListener('input', renderLangDialog);
  els.langSearchInput.addEventListener('keydown', (e) => {
    // Enter takes the first match
    if (e.key !== 'Enter' || !els.langSearchInput.value.trim()) return;
    e.preventDefault(); // focus goes back to the opening button, which would take the same key press and reopen the window
    els.langPanel.querySelector('button')?.click();
  });
  els.closeLangModalBtn.addEventListener('click', closeLangModal);
  els.langModal.addEventListener('click', (e) => {
    if (e.target === els.langModal) closeLangModal();
  });
  els.langModal.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const focusable = [...els.langModal.querySelectorAll('button, input, a[href]')].filter(el => el.offsetParent !== null);
    const edge = e.shiftKey ? focusable[0] : focusable[focusable.length - 1];
    if (document.activeElement === edge) {
      e.preventDefault();
      (e.shiftKey ? focusable[focusable.length - 1] : focusable[0]).focus();
    }
  });

  els.langTabs.querySelectorAll('.modal-tab').forEach(tab => {
    tab.addEventListener('click', () => setLangDialog({ tab: tab.dataset.langTab }));
  });

  bindSearch();
}

async function init() {
  setupScrollReveal();
  const resp = await fetch('./data/tree.json');
  if (!resp.ok) throw new Error(`Failed to load tree.json: HTTP ${resp.status}`);
  state.data = await resp.json();

  for (const fam of state.data.families) {
    state.familyMap[fam.id] = fam;
    state.familyColorMap[fam.id] = fam.color;
  }

  // Hydrate hero stats & exact depth ceiling from live dataset
  const c = state.data.meta.counts;
  const maxTreeDepth = Object.values(state.data.nodes).reduce((m, n) => Math.max(m, n.depth || 0), 0);
  state.data.meta.maxDepth = maxTreeDepth;
  els.depthSlider.max = String(maxTreeDepth);
  els.statTotal.textContent = fmtNum(c.total);
  els.statLiving.textContent = fmtNum(c.living);
  els.statArchival.textContent = fmtNum(c.archival);
  els.statWiki.textContent = fmtNum(c.withWiki);

  startHeroCanvas(state.data.families);

  state.renderer = new FanRenderer({
    svg: els.atlasSvg,
    viewport: els.svgViewport,
    tooltip: els.nodeTooltip,
    data: state.data,
    familyColorMap: state.familyColorMap,
    onSelectNode: (id) => selectNode(id, { skipFocus: true }),
    onToggleNode: () => {},
    onRender: (counts) => syncVisibleCounter(counts),
    describeNode: describeNodeMeta,
    onFilterReset: () => markStatusFilter('all'),
    onCinematicCancel: (id) => {
      els.autoFocusBanner.hidden = true;
      // The card shows the branch the flight has stopped on
      if (id !== state.selectedId) selectNode(id, { skipFocus: true });
    },
    nameOf: nodeName,
    overlay: () => (getComputedStyle(els.inspector).position === 'absolute' && !els.inspector.classList.contains('collapsed')
      ? els.inspector.getBoundingClientRect()
      : null),
  });

  bindUI();

  // Two separate choices, each with its own memory: the language of the site and the language to find on the map
  const params = new URLSearchParams(window.location.search);
  const queryLang = params.get('lang');
  state.mapLang = pickMapLanguage(state.data.nodes, { queryLang, savedId: store.get('pranostratic_map_lang') });
  setLanguage(pickSiteLanguage({ queryLang, savedLang: store.get('pranostratic_lang') }));

  state.renderer.render();
  // Before the entry below: a later fit would cancel its camera move
  state.renderer.fitToView();

  // Links to a node pasted into an open tab, and the browser's own edits of the address
  window.addEventListener('hashchange', () => {
    const id = window.location.hash.match(/^#node=([0-9a-z]{26})$/)?.[1];
    if (id && id !== state.selectedId && state.data.nodes[id]) jumpToNodeOnAtlas(id, false);
  });

  // Cancel auto-scroll intro immediately if the user manually interacts first
  const cancelAutoScroll = () => { state.autoEntryCancelled = true; };
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((evt) => {
    window.addEventListener(evt, cancelAutoScroll, { once: true, passive: true });
  });

  // Route entry choreography: #node= deep-link vs flight to the visitor's language
  const hash = window.location.hash;
  const hashMatch = hash.match(/^#node=([0-9a-z]{26})$/);
  if (hashMatch && state.data.nodes[hashMatch[1]]) {
    jumpToNodeOnAtlas(hashMatch[1], false);
    scrollToSection('atlas', 'instant');
    whenLayoutSettles().then(() => { if (!state.autoEntryCancelled) scrollToSection('atlas', 'instant'); });
  } else if (state.mapLang.nodeId) {
    const targetId = state.mapLang.nodeId;
    const isAtlasDirect = hash === '#atlas' || Boolean(queryLang);
    const isOtherAnchor = hash === '#archival' || hash === '#families';

    // Always play cinematic focus when #atlas first enters viewport if not yet played
    const atlasEl = document.getElementById('atlas');
    if (!isOtherAnchor && atlasEl && 'IntersectionObserver' in window) {
      const atlasObs = new IntersectionObserver((entries) => {
        if (entries.some(e => e.isIntersecting) && !state.hasPlayedAutoFocus) {
          atlasObs.disconnect();
          runCinematicLanguageFocus(targetId, { scrollToAtlas: false });
        }
      }, { threshold: 0.28 });
      atlasObs.observe(atlasEl);
    }

    if (isAtlasDirect) {
      // Entered directly into #atlas or with ?lang=: focus immediately
      whenLayoutSettles().then(() => {
        if (!state.hasPlayedAutoFocus) runCinematicLanguageFocus(targetId, { scrollToAtlas: !state.autoEntryCancelled });
      });
    } else if (!isOtherAnchor) {
      // Bare root entry: brief 750ms Hero welcome beat, then glide into Fan & unfurl to user's language
      if (prefersReducedMotion()) {
        state.hasPlayedAutoFocus = true;
        selectNode(targetId, { keepHash: true });
      } else {
        const heroBeat = new Promise((resolve) => setTimeout(resolve, 750));
        Promise.all([heroBeat, whenLayoutSettles()]).then(() => {
          if (!state.autoEntryCancelled && !state.hasPlayedAutoFocus) {
            runCinematicLanguageFocus(targetId, { scrollToAtlas: true });
          }
        });
      }
    } else {
      selectNode(state.data.meta.rootId, { skipFocus: true, keepHash: true });
      // The sections above have been filled in since the browser jumped to the anchor
      const toAnchor = () => { if (!state.autoEntryCancelled) document.querySelector(hash).scrollIntoView({ behavior: 'instant' }); };
      toAnchor();
      whenLayoutSettles().then(toAnchor);
    }
  } else {
    selectNode(state.data.meta.rootId, { skipFocus: true, keepHash: true });
  }
}

init().catch((err) => {
  console.error('Pranostratic Atlas boot failed:', err);
  const box = document.createElement('div');
  box.className = 'load-error';
  box.setAttribute('role', 'alert');
  box.innerHTML = '<p>Не удалось загрузить данные карты. · The map data could not be loaded.</p>';
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.className = 'btn btn-primary';
  retry.textContent = 'Повторить · Retry';
  retry.addEventListener('click', () => window.location.reload());
  box.appendChild(retry);
  document.body.appendChild(box);
});
