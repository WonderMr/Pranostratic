import { MAP_UI_LANGUAGES, detectBrowserLanguage, resolveNodeIdForLang, getLangMeta, t, applyTranslations } from './i18n.js';
import { FanRenderer } from './fan-renderer.js';
import { fetchNodeWikiSummary } from './wiki-enricher.js';

const SEMITIC_ID = '602trhubjjcbk2ilh4ah25k7pn';

const state = {
  data: null,
  familyMap: {},
  familyColorMap: {},
  lang: 'ru',
  detected: null, // { uiLang, nodeId, browserTag, matched, source }
  hasPlayedAutoFocus: false,
  autoEntryCancelled: false,
  view: 'fan', // fan | tree | columns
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
  langModal: document.getElementById('langModal'),
  closeLangModalBtn: document.getElementById('closeLangModalBtn'),
  langTabLiving: document.getElementById('langTabLiving'),
  langTabArchival: document.getElementById('langTabArchival'),
  langTabAllMap: document.getElementById('langTabAllMap'),
  modalAllMapSearch: document.getElementById('modalAllMapSearch'),
  modalAllMapList: document.getElementById('modalAllMapList'),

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
  if (status === 'extinct' || val <= 0) return '† 0';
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

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { els.toast.hidden = true; }, 2400);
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
  resize();
  window.addEventListener('resize', resize);

  const tick = (now) => {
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
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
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
      <p class="family-summary">${esc(fam.summaryRu)}</p>
      <div class="family-bar-wrap">
        <div class="family-bar" aria-hidden="true">
          <div class="family-bar-living" style="width:${livingPct}%"></div>
          <div class="family-bar-extinct" style="width:${extinctPct}%"></div>
        </div>
        <div class="family-card-foot">
          <span>${fmtNum(fam.livingNodes)} ${t(state.lang, 'filterLiving').toLowerCase()} · ${fmtNum(fam.extinctNodes + fam.endangeredNodes)} †</span>
          <span class="family-action-link">${esc(t(state.lang, 'focusOnFan'))}</span>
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
    btn.innerHTML = `<span class="fam-dot"></span><span>${esc(state.lang === 'ru' ? fam.nameRu : fam.nameEn)}</span>`;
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
  columns.push({ parent: null, title: 'Корень', items: [state.data.meta.rootId] });
  for (const node of lineage) {
    if (node.children.length > 0) {
      columns.push({ parent: node, title: node.title, items: node.children });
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
        <span>${esc(n.title)}</span>
        <span class="miller-item-meta">${n.children.length > 0 ? `${n.children.length} ›` : (n.wikiUrl ? '↗' : '')}</span>
      `;
      btn.addEventListener('click', () => {
        selectNode(nid, { skipFocus: true });
      });
      listEl.appendChild(btn);
    });

    colEl.appendChild(listEl);
    track.appendChild(colEl);
  });

  // Smooth horizontal scroll to latest column
  requestAnimationFrame(() => {
    els.columnsViewport.scrollTo({ left: track.scrollWidth, behavior: 'smooth' });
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
    return `${node.title} — ${stEn}${fam ? ` within the ${fam.nameEn} family` : ''}${parent ? `, under “${parent.title}”` : ''}.` +
      (node.descendants > 0 ? ` Contains ${node.descendants} nested branches and languages (${node.extinctDescendants} archival †).` : ' Terminal language or dialect on the genealogical tree.') +
      ` Lineage depth: ${lineage.length - 1}.`;
  }

  return `${node.title} — ${statusStr}` +
    `${fam ? ` в составе семьи «${fam.nameRu}»` : ''}` +
    `${parent ? ` (родительская ветвь: «${parent.title}»)` : ''}. ` +
    (node.descendants > 0
      ? `Объединяет ${fmtNum(node.descendants)} вложенных узлов (${fmtNum(node.extinctDescendants)} вымерших †).`
      : 'Конечный язык или диалект на генеалогическом древе.');
}

async function loadWikiIntoInspector(node) {
  if (state.wikiAbort) state.wikiAbort.abort();
  state.wikiAbort = new AbortController();
  const signal = state.wikiAbort.signal;

  els.wikiThumb.hidden = true;
  els.wikiThumb.src = '';

  if (!node.wikiUrl) {
    els.wikiLangBadge.textContent = state.lang === 'ru' ? 'Справка атласа' : 'Atlas Entry';
    els.wikiLoadStatus.textContent = '';
    els.wikiExtract.textContent = buildStructuredFallbackDescription(node);
    return;
  }

  els.wikiLangBadge.textContent = `Wikipedia (${state.lang.toUpperCase()})`;
  els.wikiLoadStatus.textContent = t(state.lang, 'wikiLoading');
  els.wikiExtract.textContent = buildStructuredFallbackDescription(node);

  try {
    const summary = await fetchNodeWikiSummary(node, state.lang, signal);
    if (signal.aborted) return;
    if (summary && summary.extract) {
      els.wikiLangBadge.textContent = `Wikipedia · ${summary.lang.toUpperCase()}`;
      els.wikiLoadStatus.textContent = summary.description ? summary.description.slice(0, 48) : '✓';
      els.wikiExtract.textContent = summary.extract;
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
      els.wikiLoadStatus.textContent = '';
    }
  } catch (err) {
    if (err.name !== 'AbortError') {
      els.wikiLoadStatus.textContent = 'offline';
    }
  }
}

function selectNode(id, { skipFocus = false } = {}) {
  const node = state.data.nodes[id];
  if (!node) return;
  state.selectedId = id;
  els.inspector.classList.remove('collapsed');

  // Update URL hash cleanly without scrolling jump
  if (window.location.hash !== `#node=${id}`) {
    history.replaceState(null, '', `#node=${id}`);
  }

  // Update canvas breadcrumb
  const lineage = getLineage(id);
  renderBreadcrumbs(lineage);

  // Badges
  const fam = node.familyId ? state.familyMap[node.familyId] : null;
  const badges = [];
  if (fam) {
    badges.push(`<span class="badge" style="color:${fam.color};border-color:${fam.color}55;background:${fam.color}18">${esc(state.lang === 'ru' ? fam.nameRu : fam.nameEn)}</span>`);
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
    badges.push(`<span class="badge" style="color:#7CCBFF;border-color:#7CCBFF55">Семитская: традиционная</span>`);
  } else if (node.style === 'semitic-hetzron') {
    badges.push(`<span class="badge" style="color:#D0A8FF;border-color:#D0A8FF55">Семитская: Хецрон–Хунергард</span>`);
  }
  els.inspectorBadges.innerHTML = badges.join('');

  // Title & alternative names
  els.inspectorTitle.textContent = node.title;
  els.inspectorAlts.innerHTML = node.altNames.map(a => `<span class="alt-chip">${esc(a)}</span>`).join('');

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
      <span class="pass-val">${esc(formatSpeakers(node.speakersTotal, node.status))}</span>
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
      btn.innerHTML = `<span>⇄ ${esc(peer.title)}</span><span class="child-row-count">→</span>`;
      btn.addEventListener('click', () => jumpToNodeOnAtlas(peer.id, false));
      els.inspectorCrossList.appendChild(btn);
    });
  } else {
    els.inspectorCrossSection.hidden = true;
  }

  // External Links
  const cleanQuery = encodeURIComponent(node.title.replace(/[†?()]/g, '').split('/')[0].trim());
  const linksHtml = [];
  if (node.wikiUrl) {
    linksHtml.push(
      `<a class="ext-link-btn" data-wiki-primary="1" href="${esc(node.wikiUrl)}" target="_blank" rel="noopener noreferrer">` +
      `<span>Wikipedia (${(node.wikiLang || 'ru').toUpperCase()}): ${esc(node.wikiTitle || node.title)}</span><span>↗</span></a>`
    );
    if (state.lang !== (node.wikiLang || 'ru')) {
      linksHtml.push(
        `<a class="ext-link-btn" href="${esc(node.wikiUrl)}" target="_blank" rel="noopener noreferrer">` +
        `<span>Оригинал на карте (RU Wikipedia)</span><span>↗</span></a>`
      );
    }
  }
  linksHtml.push(
    `<a class="ext-link-btn" href="https://glottolog.org/glottolog?search=${cleanQuery}" target="_blank" rel="noopener noreferrer">` +
    `<span>Glottolog — поиск классификации</span><span>↗</span></a>`
  );
  linksHtml.push(
    `<a class="ext-link-btn" href="https://en.wikipedia.org/w/index.php?search=${cleanQuery}+language" target="_blank" rel="noopener noreferrer">` +
    `<span>English Wikipedia — поиск</span><span>↗</span></a>`
  );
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
      btn.innerHTML = `<span>${esc(ch.title)}</span><span class="child-row-count">${ch.descendants > 0 ? `+${ch.descendants}` : '•'}</span>`;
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
      btn.textContent = n.title.length > 26 ? n.title.slice(0, 25) + '…' : n.title;
      btn.addEventListener('click', () => selectNode(n.id));
      container.appendChild(btn);
    });
  };
  buildTrail(els.canvasBreadcrumb);
  buildTrail(els.inspectorBreadcrumb);
}

function jumpToNodeOnAtlas(id, expandChildren = false) {
  document.getElementById('atlas').scrollIntoView({ behavior: 'smooth' });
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
   INSTANT FUZZY SEARCH ACROSS ALL 1,549 NODES
   ========================================================================== */
function searchNodes(query, limit = 24) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const results = [];
  for (const n of Object.values(state.data.nodes)) {
    const titleLow = n.title.toLowerCase();
    const noteLow = n.note ? n.note.toLowerCase() : '';
    let score = 0;
    if (titleLow === q) score = 100;
    else if (titleLow.startsWith(q)) score = 80;
    else if (titleLow.includes(q)) score = 50;
    else if (noteLow.includes(q)) score = 20;
    if (score > 0) results.push({ node: n, score });
  }
  results.sort((a, b) => b.score - a.score || a.node.depth - b.node.depth);
  return results.slice(0, limit).map(r => r.node);
}

function bindSearch() {
  const input = els.atlasSearchInput;
  const dd = els.searchDropdown;

  const update = () => {
    const matches = searchNodes(input.value, 24);
    if (!input.value.trim()) {
      dd.hidden = true;
      return;
    }
    dd.innerHTML = '';
    if (matches.length === 0) {
      dd.innerHTML = `<div class="search-item"><span class="search-item-path">Ничего не найдено</span></div>`;
    } else {
      matches.forEach(n => {
        const fam = n.familyId ? state.familyMap[n.familyId] : null;
        const path = getLineage(n.id).slice(1, -1).map(x => x.title).join(' › ');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'search-item';
        btn.innerHTML = `
          <span class="search-item-main">
            <span class="search-item-title">${esc(n.title)}</span>
            <span class="search-item-path">${esc(path || 'Корень карты')}</span>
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

  input.addEventListener('input', update);
  input.addEventListener('focus', update);
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.atlas-search-wrap')) dd.hidden = true;
  });

  // Keyboard shortcut `/` or Cmd+K
  document.addEventListener('keydown', (e) => {
    if ((e.key === '/' && document.activeElement.tagName !== 'INPUT') || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      document.getElementById('atlas').scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => input.focus(), 250);
    } else if (e.key === 'Escape') {
      dd.hidden = true;
      els.langModal.hidden = true;
    }
  });

  els.openSearchBtn.addEventListener('click', () => {
    document.getElementById('atlas').scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => input.focus(), 300);
  });
}

/* ==========================================================================
   CHAPTER 4: DEDICATED ARCHIVAL LANGUAGES HALL (284 EXTINCT & ENDANGERED)
   ========================================================================== */
function getFilteredArchivalNodes() {
  const q = state.archivalQuery.trim().toLowerCase();
  return Object.values(state.data.nodes).filter(n => {
    if (n.status !== 'extinct' && n.status !== 'endangered') return false;
    if (state.archivalFamily !== 'all' && n.familyId !== state.archivalFamily) return false;
    if (state.archivalOnlyLeaves && !n.isLeaf) return false;
    if (q) {
      const hay = `${n.title} ${n.note || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }).sort((a, b) => a.depth - b.depth || a.title.localeCompare(b.title, 'ru'));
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
    btn.innerHTML = `<span class="fam-dot" style="display:inline-block;margin-inline-end:6px;background:${fam.color}"></span>${esc(state.lang === 'ru' ? fam.nameRu : fam.nameEn)} (${count})`;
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
    const path = getLineage(n.id).slice(2, -1).map(x => x.title).join(' › ');
    const card = document.createElement('article');
    card.className = 'archival-card';
    card.style.setProperty('--fam-color', fam ? fam.color : '#D88C72');
    card.innerHTML = `
      <div class="archival-card-top">
        <h3 class="archival-card-title">${esc(n.title)}</h3>
        <span class="badge ${n.status === 'endangered' ? 'badge-endangered' : 'badge-extinct'}">${n.status === 'endangered' ? '(†)' : '†'}</span>
      </div>
      <div class="archival-card-path">${esc(path || (fam ? fam.nameRu : ''))}</div>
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
   MULTILINGUAL LANGUAGE PICKER MODAL (ALL 7 FAMILIES + ARCHIVAL TAB)
   ========================================================================== */
function renderLanguageModal() {
  // Tab 1: Living UI Languages grouped by the 7 families
  els.langTabLiving.innerHTML = '';
  for (const fam of state.data.families) {
    const langs = MAP_UI_LANGUAGES.filter(l => l.familyKey === fam.key);
    if (langs.length === 0) continue;
    const block = document.createElement('div');
    block.className = 'lang-family-block';
    block.innerHTML = `
      <h4 class="lang-family-title" style="color:${fam.color}">
        <span class="fam-dot" style="background:${fam.color}"></span>
        <span>${esc(state.lang === 'ru' ? fam.nameRu : fam.nameEn)}</span>
        <span style="opacity:.6;font-weight:500">· ${esc(fam.scripts)}</span>
      </h4>
      <div class="lang-grid"></div>
    `;
    const grid = block.querySelector('.lang-grid');
    langs.forEach(lang => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lang-option${lang.code === state.lang ? ' active' : ''}`;
      btn.innerHTML = `<span class="lang-native">${esc(lang.native)}</span><span class="lang-en">${esc(lang.label)} · ${lang.code.toUpperCase()}${lang.dir === 'rtl' ? ' · RTL' : ''}</span>`;
      btn.addEventListener('click', () => {
        setLanguage(lang.code, { userInitiated: true });
        els.langModal.hidden = true;
      });
      grid.appendChild(btn);
    });
    els.langTabLiving.appendChild(block);
  }

  // Tab 2: Archival Languages Gateway + Iconic Extinct Tongues
  const iconicIds = [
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
  const iconicNodes = iconicIds.map(id => state.data.nodes[id]).filter(Boolean);

  els.langTabArchival.innerHTML = `
    <div class="archival-gateway-box">
      <div style="max-width:560px">
        <h4 style="margin:0 0 6px;font-family:var(--font-display);font-size:1.35rem">${esc(t(state.lang, 'archivalGatewayTitle'))}</h4>
        <p style="margin:0;font-size:0.84rem;color:var(--text-muted)">${esc(t(state.lang, 'archivalGatewayDesc'))}</p>
      </div>
      <button type="button" class="btn btn-secondary" id="modalGoArchivalBtn">${esc(t(state.lang, 'archivalGatewayBtn'))}</button>
    </div>
    <div class="lang-grid" id="modalIconicArchivalGrid"></div>
  `;
  els.langTabArchival.querySelector('#modalGoArchivalBtn').addEventListener('click', () => {
    els.langModal.hidden = true;
    document.getElementById('archival').scrollIntoView({ behavior: 'smooth' });
  });
  const ig = els.langTabArchival.querySelector('#modalIconicArchivalGrid');
  iconicNodes.forEach(n => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lang-option';
    btn.innerHTML = `<span class="lang-native" style="color:var(--archival)">${esc(n.title)}</span><span class="lang-en">${esc(state.familyMap[n.familyId]?.nameRu || '')}</span>`;
    btn.addEventListener('click', () => {
      els.langModal.hidden = true;
      jumpToNodeOnAtlas(n.id, true);
    });
    ig.appendChild(btn);
  });

  renderModalAllMapList('');
}

function renderModalAllMapList(query) {
  const q = query.trim().toLowerCase();
  const list = Object.values(state.data.nodes)
    .filter(n => !q || n.title.toLowerCase().includes(q))
    .slice(0, 90);
  els.modalAllMapList.innerHTML = '';
  list.forEach(n => {
    const fam = n.familyId ? state.familyMap[n.familyId] : null;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lang-option';
    btn.innerHTML = `
      <span class="lang-native" style="${n.status === 'extinct' ? 'color:var(--archival)' : ''}">${esc(n.title)}</span>
      <span class="lang-en">${esc(fam ? fam.nameRu : 'Корень')} · ${n.status === 'extinct' ? '†' : 'живой'}</span>
    `;
    btn.addEventListener('click', () => {
      els.langModal.hidden = true;
      jumpToNodeOnAtlas(n.id, false);
    });
    els.modalAllMapList.appendChild(btn);
  });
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

function updateDetectedLanguageUI() {
  const targetId = state.detected?.nodeId || resolveNodeIdForLang(state.lang, state.data?.nodes);
  const node = targetId ? state.data?.nodes[targetId] : null;
  if (!node) {
    if (els.heroDetectedPill) els.heroDetectedPill.hidden = true;
    if (els.focusMyLangBtn) els.focusMyLangBtn.hidden = true;
    return;
  }

  const lineage = getLineage(node.id);
  const shortTrail = lineage.slice(2, -1).map(n => n.title.split('/')[0].trim()).join(' › ');
  if (els.heroDetectedPill) {
    els.heroDetectedName.textContent = node.title;
    els.heroDetectedPath.textContent = shortTrail ? `· ${shortTrail}` : '';
    els.heroDetectedPill.hidden = false;
  }
  if (els.focusMyLangBtn) {
    const shortName = node.title.split('(')[0].split('/')[0].trim();
    els.focusMyLangLabel.textContent = `${t(state.lang, 'myLangBtn')}: ${shortName}`;
    els.focusMyLangBtn.hidden = false;
  }
}

async function runCinematicLanguageFocus(targetId, { scrollToAtlas = false } = {}) {
  const node = targetId && state.data?.nodes[targetId];
  if (!node || !state.renderer) return;

  state.hasPlayedAutoFocus = true;
  if (state.view === 'columns') setViewMode('fan');
  if (scrollToAtlas) {
    document.getElementById('atlas').scrollIntoView({ behavior: 'smooth' });
  }

  if (els.autoFocusBanner) {
    els.autoFocusStep.textContent = node.title;
    els.autoFocusBanner.hidden = false;
  }

  await state.renderer.cinematicFocusNode(node.id, {
    expandChildren: true,
    onStep: (stepNode) => {
      if (els.autoFocusStep) {
        els.autoFocusStep.textContent = stepNode.title;
      }
      renderBreadcrumbs(getLineage(stepNode.id));
    },
    onDone: (finalNode) => {
      if (els.autoFocusBanner) els.autoFocusBanner.hidden = true;
      selectNode(finalNode.id, { skipFocus: true });
    },
  });
}

function setLanguage(code, { userInitiated = false } = {}) {
  state.lang = code;
  if (userInitiated) {
    localStorage.setItem('pranostratic_lang', code);
  }
  const meta = getLangMeta(code);
  els.activeLangLabel.textContent = meta.native;
  applyTranslations(code);
  renderFamilyShowcase();
  renderFamilyQuickBar();
  renderArchivalTabs();
  renderArchivalGrid();
  renderLanguageModal();

  if (userInitiated && meta.nodeId && state.data?.nodes[meta.nodeId]) {
    state.detected = {
      ...(state.detected || {}),
      uiLang: code,
      nodeId: meta.nodeId,
      browserTag: code,
      matched: true,
      source: 'user',
    };
  }
  updateDetectedLanguageUI();
  if (state.renderer) syncVisibleCounter(state.renderer.getVisibleCount());

  if (userInitiated && meta.nodeId && state.data?.nodes[meta.nodeId]) {
    runCinematicLanguageFocus(meta.nodeId, { scrollToAtlas: true });
  } else if (state.selectedId) {
    selectNode(state.selectedId, { skipFocus: true });
  }
}

/* ==========================================================================
   CONTROLS, THEME & INITIALIZATION
   ========================================================================== */
function setViewMode(mode) {
  state.view = mode;
  document.querySelectorAll('.seg-btn').forEach(b => {
    const active = b.dataset.view === mode;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
  });

  const isColumns = mode === 'columns';
  els.svgViewport.hidden = isColumns;
  els.columnsViewport.hidden = !isColumns;
  els.canvasControls.style.display = isColumns ? 'none' : 'flex';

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
  const savedTheme = localStorage.getItem('pranostratic_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
  els.themeToggleBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('pranostratic_theme', next);
  });

  // View Switcher
  document.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => setViewMode(btn.dataset.view));
  });

  // Depth slider (1 .. maxDepth = 14, all 1,549 nodes!)
  els.depthSlider.addEventListener('input', () => {
    state.renderer.cancelCinematic();
    if (els.autoFocusBanner) els.autoFocusBanner.hidden = true;
    const d = Number(els.depthSlider.value);
    const maxD = Number(els.depthSlider.max) || 14;
    els.depthVal.textContent = d >= maxD ? `${d}` : String(d);
    state.renderer.maxDepth = d;
    state.renderer.expandedIds.clear();
    state.renderer.collapsedIds.clear();
    state.renderer.render();
    state.renderer.fitToView({ animate: true });
  });

  // Zoom / Fit / Expand Subtree / Expand All 1,549 / Focus My Language
  els.zoomInBtn.addEventListener('click', () => state.renderer.zoomStep(1.32));
  els.zoomOutBtn.addEventListener('click', () => state.renderer.zoomStep(1 / 1.32));
  els.zoomFitBtn.addEventListener('click', () => {
    state.renderer.cancelCinematic();
    if (els.autoFocusBanner) els.autoFocusBanner.hidden = true;
    state.renderer.fitToView({ animate: true });
  });
  els.expandAllVisibleBtn.addEventListener('click', () => {
    const target = state.selectedId || state.data.meta.rootId;
    state.renderer.expandSubtreeFull(target);
    state.renderer.focusNode(target, 0.92, { animate: true });
  });

  const toggleAllNodes = () => {
    state.renderer.cancelCinematic();
    if (els.autoFocusBanner) els.autoFocusBanner.hidden = true;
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
    const targetId = state.detected?.nodeId || resolveNodeIdForLang(state.lang, state.data?.nodes);
    if (targetId) runCinematicLanguageFocus(targetId, { scrollToAtlas: true });
  };
  els.focusMyLangBtn?.addEventListener('click', triggerMyLangFocus);
  els.heroDetectedPill?.addEventListener('click', triggerMyLangFocus);
  els.autoFocusStopBtn?.addEventListener('click', () => {
    state.renderer.cancelCinematic();
    state.renderer.cancelCameraAnimation();
    if (els.autoFocusBanner) els.autoFocusBanner.hidden = true;
  });

  // Status filter pills
  document.querySelectorAll('#statusFilterPills .filter-pill[data-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#statusFilterPills .filter-pill[data-filter]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.renderer.statusFilter = btn.dataset.filter;
      if (btn.dataset.filter !== 'all' && state.renderer.maxDepth < 5) {
        state.renderer.maxDepth = 5;
        els.depthSlider.value = '5';
        els.depthVal.textContent = '5';
      }
      state.renderer.render();
      state.renderer.fitToView();
    });
  });

  // Semitic 13 cross-links toggle
  els.toggleSemiticLinksBtn.addEventListener('click', () => {
    const next = !state.renderer.showSemiticArcs;
    state.renderer.showSemiticArcs = next;
    els.toggleSemiticLinksBtn.classList.toggle('active', next);
    if (next) {
      state.renderer.expandSubtree(SEMITIC_ID, 5);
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

  // Language modal controls
  const openModal = () => { els.langModal.hidden = false; };
  els.openLangModalBtn.addEventListener('click', openModal);
  els.heroOpenLangsBtn.addEventListener('click', openModal);
  els.closeLangModalBtn.addEventListener('click', () => { els.langModal.hidden = true; });
  els.langModal.addEventListener('click', (e) => {
    if (e.target === els.langModal) els.langModal.hidden = true;
  });

  document.querySelectorAll('.modal-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.modal-tab').forEach(tBtn => {
        const active = tBtn === tab;
        tBtn.classList.toggle('active', active);
        tBtn.setAttribute('aria-selected', String(active));
      });
      const which = tab.dataset.langTab;
      els.langTabLiving.hidden = which !== 'living';
      els.langTabArchival.hidden = which !== 'archival';
      els.langTabAllMap.hidden = which !== 'allmap';
    });
  });

  els.modalAllMapSearch.addEventListener('input', () => {
    renderModalAllMapList(els.modalAllMapSearch.value);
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
    formatSpeakers: (n, status) => `${formatSpeakers(n, status)}${status === 'extinct' || !n ? '' : ` ${t(state.lang, 'speakersUnitShort')}`}`,
  });

  bindUI();

  // Auto-detect visitor browser language (?lang= > saved choice > navigator.languages)
  const params = new URLSearchParams(window.location.search);
  const queryLang = params.get('lang');
  const savedLang = localStorage.getItem('pranostratic_lang');
  state.detected = detectBrowserLanguage(state.data.nodes, { queryLang, savedLang });
  setLanguage(state.detected.uiLang, { userInitiated: false });

  state.renderer.render();
  requestAnimationFrame(() => state.renderer.fitToView());

  // Cancel auto-scroll intro immediately if the user manually interacts first
  const cancelAutoScroll = () => { state.autoEntryCancelled = true; };
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((evt) => {
    window.addEventListener(evt, cancelAutoScroll, { once: true, passive: true });
  });

  // Route entry choreography: #node= deep-link vs browser auto-detected language focus
  const hash = window.location.hash;
  const hashMatch = hash.match(/^#node=([0-9a-z]{26})$/);
  if (hashMatch && state.data.nodes[hashMatch[1]]) {
    jumpToNodeOnAtlas(hashMatch[1], false);
  } else if (state.detected?.nodeId && state.data.nodes[state.detected.nodeId]) {
    const targetId = state.detected.nodeId;
    const isAtlasDirect = hash === '#atlas' || Boolean(queryLang);
    const isOtherAnchor = hash === '#archival' || hash === '#families';

    // Always play cinematic focus when #atlas first enters viewport if not yet played
    const atlasEl = document.getElementById('atlas');
    if (atlasEl && 'IntersectionObserver' in window) {
      const atlasObs = new IntersectionObserver((entries) => {
        if (entries.some(e => e.isIntersecting) && !state.hasPlayedAutoFocus) {
          atlasObs.disconnect();
          runCinematicLanguageFocus(targetId, { scrollToAtlas: false });
        }
      }, { threshold: 0.28 });
      atlasObs.observe(atlasEl);
    }

    if (isAtlasDirect) {
      // Entered directly into #atlas or with ?lang= — focus immediately
      requestAnimationFrame(() => runCinematicLanguageFocus(targetId, { scrollToAtlas: true }));
    } else if (!isOtherAnchor) {
      // Bare root entry: brief 750ms Hero welcome beat, then glide into Fan & unfurl to user's language
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        selectNode(targetId, { skipFocus: false });
      } else {
        setTimeout(() => {
          if (!state.autoEntryCancelled && !state.hasPlayedAutoFocus) {
            runCinematicLanguageFocus(targetId, { scrollToAtlas: true });
          }
        }, 750);
      }
    } else {
      selectNode(state.data.meta.rootId, { skipFocus: true });
    }
  } else {
    selectNode(state.data.meta.rootId, { skipFocus: true });
  }
}

init().catch((err) => {
  console.error('Pranostratic Atlas boot failed:', err);
  els.wikiExtract.textContent = `Ошибка загрузки данных карты: ${err.message}`;
});
