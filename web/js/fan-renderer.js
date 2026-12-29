/**
 * Interactive SVG Renderer for:
 *  - Radial Fan ("Веер языков") — concentric polar cladogram with family petals
 *  - Horizontal Cladogram ("Древо") — flowing left-to-right Bezier tree
 * Supports pan, cursor-centered wheel zoom, animated camera fly-to, hover lineage tracing,
 * depth control, expand/collapse, and the 13 Semitic cross-classification arcs.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

// Labels are drawn in world units, so they shrink with the camera. When the map is zoomed out they are
// enlarged to stay near READABLE_ZOOM times their nominal size, up to a cap that keeps neighbours apart.
const READABLE_ZOOM = 0.88;
const MAX_LEAF_LABEL_ZOOM = 3;
const MAX_PILL_ZOOM = 2.2;
const MAX_INNER_LABEL_ZOOM = 1.35;
const LEAF_LABEL_CHARS = 28;
const LEAF_CHAR_PX = 5.9;
// Room kept free in the fitted overview for the breadcrumbs above and the legend below the map
const FIT_INSET = { top: 60, right: 20, bottom: 52, left: 20 };

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) el.setAttribute(k, String(v));
  }
  return el;
}

export class FanRenderer {
  constructor({ svg, viewport, tooltip, data, familyColorMap, onSelectNode, onToggleNode, onRender, onFilterReset, onCinematicCancel, describeNode, nameOf, overlay }) {
    this.svg = svg;
    this.viewport = viewport;
    this.tooltip = tooltip;
    this.data = data;
    this.familyColorMap = familyColorMap;
    this.onSelectNode = onSelectNode;
    this.onToggleNode = onToggleNode;
    this.onRender = onRender;
    this.onFilterReset = onFilterReset;
    this.onCinematicCancel = onCinematicCancel;
    this.nameOf = nameOf || ((node) => node.title);
    this.overlay = overlay || (() => null);
    this.describeNode = describeNode || (() => '');

    this.mode = 'fan'; // 'fan' | 'tree'
    this.maxDepth = 3;
    this.statusFilter = 'all'; // all | living | archival | uncertain | notes
    this.showSemiticArcs = false;
    this.scaleBySpeakers = true;
    this.selectedId = data.meta.rootId;
    this.expandedIds = new Set();
    this.collapsedIds = new Set();

    // Camera transform & animation state
    this.tx = 0;
    this.ty = 0;
    this.scale = 1;
    this.minScale = 0.05;
    this.maxScale = 6.5;
    this.isDragging = false;
    this.dragStart = { x: 0, y: 0, tx: 0, ty: 0 };
    this.dragMoved = false;
    this._camRaf = null;
    this._flightShift = { x: 0, y: 0 };
    this._cinematicTimer = null;
    this._cinematicRunId = 0;
    this._hasFocusedCamera = false;

    // Layout cache
    this.layoutNodes = new Map();
    this.nodeEls = new Map();
    this.labelEls = new Map();
    this.linkEls = [];
    this.bounds = { minX: -500, maxX: 500, minY: -500, maxY: 500 };
    this.leafLabelCap = 1;

    this._initSvg();
    this._bindEvents();
  }

  _initSvg() {
    this.svg.innerHTML = '';
    const defs = svgEl('defs');
    const glow = svgEl('filter', { id: 'nodeGlow', x: '-50%', y: '-50%', width: '200%', height: '200%' });
    glow.appendChild(svgEl('feGaussianBlur', { stdDeviation: '3.2', result: 'blur' }));
    const merge = svgEl('feMerge');
    merge.appendChild(svgEl('feMergeNode', { in: 'blur' }));
    merge.appendChild(svgEl('feMergeNode', { in: 'SourceGraphic' }));
    glow.appendChild(merge);
    defs.appendChild(glow);
    this.svg.appendChild(defs);

    this.worldG = svgEl('g', { class: 'world-layer' });
    this.ringsG = svgEl('g', { class: 'rings-layer' });
    this.linksG = svgEl('g', { class: 'links-layer' });
    this.arcsG = svgEl('g', { class: 'arcs-layer' });
    this.nodesG = svgEl('g', { class: 'nodes-layer' });
    this.labelsG = svgEl('g', { class: 'labels-layer' });

    this.worldG.appendChild(this.ringsG);
    this.worldG.appendChild(this.linksG);
    this.worldG.appendChild(this.arcsG);
    this.worldG.appendChild(this.nodesG);
    this.worldG.appendChild(this.labelsG);
    this.svg.appendChild(this.worldG);
  }

  _bindEvents() {
    this.activePointerId = null;
    this.hasCapturedPointer = false;

    this.pointers = new Map();
    this.pinch = null;

    const startDrag = (x, y) => {
      this.dragStart = { x, y, tx: this.tx, ty: this.ty };
    };
    const pinchState = () => {
      const [p, q] = [...this.pointers.values()];
      const rect = this.viewport.getBoundingClientRect();
      return {
        dist: Math.max(1, Math.hypot(p.x - q.x, p.y - q.y)),
        x: (p.x + q.x) / 2 - rect.left,
        y: (p.y + q.y) / 2 - rect.top,
      };
    };

    this.viewport.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button, a')) return;
      this.cancelCameraAnimation();
      this.cancelCinematic();
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 2) {
        this.pinch = pinchState();
        this.dragMoved = true;
        this._hasFocusedCamera = true;
        return;
      }
      this.isDragging = true;
      this.dragMoved = false;
      this.activePointerId = e.pointerId;
      this.hasCapturedPointer = false;
      startDrag(e.clientX, e.clientY);
    });

    this.viewport.addEventListener('pointermove', (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pinch && this.pointers.size === 2) {
        const next = pinchState();
        this.tx += next.x - this.pinch.x;
        this.ty += next.y - this.pinch.y;
        this.zoomAt(next.x, next.y, next.dist / this.pinch.dist);
        this.pinch = next;
        return;
      }
      if (!this.isDragging || e.pointerId !== this.activePointerId) return;
      const dx = e.clientX - this.dragStart.x;
      const dy = e.clientY - this.dragStart.y;
      if (!this.dragMoved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
        this.dragMoved = true;
        this._hasFocusedCamera = true;
        if (!this.hasCapturedPointer) {
          this.viewport.setPointerCapture?.(this.activePointerId);
          this.hasCapturedPointer = true;
        }
      }
      if (this.dragMoved) {
        this.tx = this.dragStart.tx + dx;
        this.ty = this.dragStart.ty + dy;
        this._applyTransform();
      }
    });

    const endDrag = (e) => {
      if (!this.pointers.delete(e.pointerId)) return;
      if (this.viewport.hasPointerCapture?.(e.pointerId)) {
        this.viewport.releasePointerCapture(e.pointerId);
      }
      this.pinch = null;
      this.hasCapturedPointer = false;
      const rest = [...this.pointers.entries()][0];
      this.isDragging = Boolean(rest);
      this.activePointerId = rest ? rest[0] : null;
      if (rest) startDrag(rest[1].x, rest[1].y);
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    this.viewport.addEventListener('wheel', (e) => {
      // Already fully zoomed out: let the page scroll on instead of trapping the visitor on the map
      if (e.deltaY > 0 && !e.ctrlKey && this.scale <= this.minScale * 1.001) return;
      e.preventDefault();
      this.cancelCameraAnimation();
      this.cancelCinematic();
      this._hasFocusedCamera = true;
      const rect = this.viewport.getBoundingClientRect();
      // Scale with the gesture: a mouse notch (~100px) is about 1.16x, a trackpad event a fraction of it
      const px = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * rect.height : e.deltaY;
      const factor = Math.exp(-Math.max(-240, Math.min(240, px)) * (e.ctrlKey ? 0.01 : 0.0015));
      this.zoomAt(e.clientX - rect.left, e.clientY - rect.top, factor);
    }, { passive: false });

    if (typeof ResizeObserver !== 'undefined') {
      let lastW = 0, lastH = 0;
      const ro = new ResizeObserver((entries) => {
        const cr = entries[0]?.contentRect;
        if (!cr || cr.width < 100 || cr.height < 100) return;
        const dw = cr.width - lastW;
        const dh = cr.height - lastH;
        if (Math.abs(dw) > 20 || Math.abs(dh) > 20) {
          const first = lastW === 0;
          lastW = cr.width;
          lastH = cr.height;
          if (!this._hasFocusedCamera && !this._camRaf) {
            this.fitToView();
          } else if (!first) {
            this._keepCentre(dw / 2, dh / 2);
          }
        }
      });
      ro.observe(this.viewport);
    }
  }

  /** What was in the middle of the map stays there when the map changes its size, in mid-flight too. */
  _keepCentre(dx, dy) {
    this.tx += dx;
    this.ty += dy;
    this._flightShift.x += dx;
    this._flightShift.y += dy;
    this._applyTransform();
  }

  cancelCameraAnimation() {
    if (this._camRaf) {
      cancelAnimationFrame(this._camRaf);
      this._camRaf = null;
    }
    // Whoever awaits the flight must not wait forever
    this._camResolve?.();
    this._camResolve = null;
  }

  cancelCinematic() {
    this._cinematicRunId += 1;
    if (this._cinematicTimer) {
      clearTimeout(this._cinematicTimer);
      this._cinematicTimer = null;
    }
    if (this._cinematicActive) {
      this._cinematicActive = false;
      this.onCinematicCancel?.(this.selectedId);
    }
  }

  animateTo(targetTx, targetTy, targetScale, durationMs = 760) {
    this.cancelCameraAnimation();
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || durationMs <= 0) {
      this.tx = targetTx;
      this.ty = targetTy;
      this.scale = targetScale;
      this._applyTransform();
      return Promise.resolve();
    }

    const startTx = this.tx;
    const startTy = this.ty;
    const startScale = this.scale;
    const t0 = performance.now();
    const shift = this._flightShift = { x: 0, y: 0 };

    return new Promise((resolve) => {
      this._camResolve = resolve;
      const step = (now) => {
        const raw = Math.min(1, (now - t0) / durationMs);
        // Smooth cubic ease-in-out
        const p = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
        this.tx = startTx + (targetTx - startTx) * p + shift.x;
        this.ty = startTy + (targetTy - startTy) * p + shift.y;
        this.scale = startScale + (targetScale - startScale) * p;
        this._applyTransform();
        if (raw < 1) {
          this._camRaf = requestAnimationFrame(step);
        } else {
          this._camRaf = null;
          this._camResolve = null;
          resolve();
        }
      };
      this._camRaf = requestAnimationFrame(step);
    });
  }

  zoomAt(screenX, screenY, factor) {
    const nextScale = Math.min(this.maxScale, Math.max(this.minScale, this.scale * factor));
    const ratio = nextScale / this.scale;
    this.tx = screenX - (screenX - this.tx) * ratio;
    this.ty = screenY - (screenY - this.ty) * ratio;
    this.scale = nextScale;
    this._applyTransform();
  }

  zoomStep(factor) {
    this.cancelCinematic();
    this.cancelCameraAnimation();
    this._hasFocusedCamera = true;
    const rect = this.viewport.getBoundingClientRect();
    this.zoomAt(rect.width / 2, rect.height / 2, factor);
  }

  _applyTransform() {
    this.worldG.setAttribute('transform', `translate(${this.tx.toFixed(1)}, ${this.ty.toFixed(1)}) scale(${this.scale.toFixed(4)})`);
    this._applyLabelZoom();
    // Outer labels are hidden only when even their enlarged size would be unreadable
    const leafSize = this.scale * this._labelZoom(this.scale, this.leafLabelCap);
    const tier = leafSize < 0.4 ? 'far' : leafSize < 0.6 ? 'mid' : 'near';
    if (this.svg.getAttribute('data-zoom-tier') !== tier) {
      this.svg.setAttribute('data-zoom-tier', tier);
    }
  }

  _labelZoom(scale, cap) {
    return Math.max(1, Math.min(cap, READABLE_ZOOM / scale));
  }

  _applyLabelZoom() {
    const zooms = {
      '--leaf-zoom': this._labelZoom(this.scale, this.leafLabelCap),
      '--pill-zoom': this._labelZoom(this.scale, MAX_PILL_ZOOM),
      '--inner-zoom': this._labelZoom(this.scale, MAX_INNER_LABEL_ZOOM),
    };
    for (const [name, value] of Object.entries(zooms)) {
      const next = (Math.round(value * 10) / 10).toFixed(1);
      if (this.svg.style.getPropertyValue(name) !== next) this.svg.style.setProperty(name, next);
    }
  }

  /** Size of the visible part of the map: on small screens the card lies over its lower part. */
  _freeArea() {
    const rect = this.viewport.getBoundingClientRect();
    const cover = this.overlay();
    const height = cover ? Math.max(200, Math.min(rect.height, cover.top - rect.top)) : rect.height;
    return { width: rect.width, height };
  }

  _fitScale(bounds = this.bounds) {
    const rect = this._freeArea();
    if (!rect.width || !rect.height) return 0;
    const bw = Math.max(200, bounds.maxX - bounds.minX);
    const bh = Math.max(200, bounds.maxY - bounds.minY);
    return Math.max(0.05, Math.min((rect.width - FIT_INSET.left - FIT_INSET.right) / bw, (rect.height - FIT_INSET.top - FIT_INSET.bottom) / bh, 1.35));
  }

  /** The box around the drawn nodes and their outward labels, whose size depends on the scale the fan is fitted at. */
  _fanBounds() {
    let scale = 1;
    let box = null;
    for (let i = 0; i < 4; i++) {
      const charPx = LEAF_CHAR_PX * this._labelZoom(scale, this.leafLabelCap);
      box = { minX: -120, maxX: 120, minY: -120, maxY: 120 };
      for (const vn of this.layoutNodes.values()) {
        const reach = vn._r + (vn._leafLabel ? 24 + vn._leafLabel.length * charPx : 60);
        const x = reach * Math.cos(vn._angle);
        const y = reach * Math.sin(vn._angle);
        box.minX = Math.min(box.minX, x);
        box.maxX = Math.max(box.maxX, x);
        box.minY = Math.min(box.minY, y);
        box.maxY = Math.max(box.maxY, y);
      }
      scale = this._fitScale(box) || scale;
    }
    return box;
  }

  _nodeMatchesFilter(node) {
    switch (this.statusFilter) {
      case 'living': return node.status === 'living';
      case 'archival': return node.status === 'extinct' || node.status === 'endangered';
      case 'uncertain': return node.uncertain;
      case 'notes': return Boolean(node.note);
      default: return true;
    }
  }

  _subtreeHasMatch(id, memo) {
    if (memo.has(id)) return memo.get(id);
    const node = this.data.nodes[id];
    if (!node) return false;
    let ok = this._nodeMatchesFilter(node);
    if (!ok) {
      for (const cid of node.children) {
        if (this._subtreeHasMatch(cid, memo)) {
          ok = true;
          break;
        }
      }
    }
    memo.set(id, ok);
    return ok;
  }

  _isNodeExpanded(node) {
    if (node.children.length === 0) return false;
    if (this.collapsedIds.has(node.id)) return false;
    if (this.expandedIds.has(node.id)) return true;
    return node.depth < this.maxDepth;
  }

  /** A node chosen by name must be reachable, whatever the status filter hides. */
  _revealFiltered(id) {
    if (this.statusFilter === 'all' || this._subtreeHasMatch(id, new Map())) return;
    this.statusFilter = 'all';
    this.onFilterReset?.();
  }

  _buildVisibleTree() {
    const matchMemo = new Map();
    const filterActive = this.statusFilter !== 'all';
    // Rare matches lie deeper than the usual depth: open the way to each of them.
    // Living nodes are most of the map, so for them the depth control stays in charge.
    const openToMatches = filterActive && this.statusFilter !== 'living';

    const build = (id) => {
      const node = this.data.nodes[id];
      if (!node) return null;
      if (filterActive && !this._subtreeHasMatch(id, matchMemo)) return null;

      const expanded = this._isNodeExpanded(node) || (openToMatches && !this.collapsedIds.has(id) &&
        node.children.some((cid) => this._subtreeHasMatch(cid, matchMemo)));
      const visChildren = [];
      if (expanded) {
        for (const cid of node.children) {
          const childTree = build(cid);
          if (childTree) visChildren.push(childTree);
        }
      }
      return {
        node,
        children: visChildren,
        hasHiddenChildren: node.children.length > 0 && !expanded,
      };
    };
    return build(this.data.meta.rootId);
  }

  getNodeColor(node) {
    if (node.status === 'extinct') return '#D88C72';
    if (node.familyId && this.familyColorMap[node.familyId]) {
      return this.familyColorMap[node.familyId];
    }
    if (node.macro === 'west') return '#7FB1FF';
    if (node.macro === 'east') return '#5AD6AA';
    return '#E2B96F';
  }

  getBranchColor(node) {
    if (node.familyId && this.familyColorMap[node.familyId]) {
      return this.familyColorMap[node.familyId];
    }
    if (node.macro === 'west') return '#7FB1FF';
    if (node.macro === 'east') return '#5AD6AA';
    return '#E2B96F';
  }

  /**
   * Computes branch stroke width on a smooth logarithmic-power scale of approximate L1 speakers:
   *  - Extinct (†, 0 speakers): 0.95px delicate dashed memory thread
   *  - Living without an estimate: the thinnest solid line
   *  - ~500 speakers: ~1.25px · ~100K: ~2.6px · ~10M: ~5.2px · ~150M: ~7.4px · ~3B+: ~11px
   */
  getLinkWidth(node, isTree = false) {
    if (!this.scaleBySpeakers) {
      return isTree ? Math.max(1.0, 2.4 - node.depth * 0.25) : Math.max(1.0, 2.8 - node.depth * 0.35);
    }
    const sp = node.speakersTotal || 0;
    if (node.status === 'extinct') return 0.95;
    const logv = Math.log10(Math.max(100, sp));
    const t = Math.max(0, Math.min(1, (logv - 2.0) / 7.7));
    const maxW = isTree ? 8.8 : 11.4;
    return 1.15 + Math.pow(t, 1.55) * (maxW - 1.15);
  }

  getNodeDotRadius(node, hasHiddenChildren, isTree = false) {
    const baseR = isTree
      ? (node.depth === 0 ? 9 : node.depth <= 2 ? 6.5 : 4.6)
      : (node.depth === 0 ? 12 : node.depth === 1 ? 8.5 : node.depth === 2 ? 6.8 : hasHiddenChildren ? 5.6 : 4.0);
    if (!this.scaleBySpeakers) return baseR;
    const linkW = this.getLinkWidth(node, isTree);
    return Math.max(baseR, Math.min(isTree ? 10 : 12.5, linkW * 0.54 + 1.2));
  }

  render() {
    const visibleRoot = this._buildVisibleTree();
    if (!visibleRoot) return;

    this.layoutNodes.clear();
    this.nodeEls.clear();
    this.labelEls.clear();
    this.linkEls = [];
    this.ringsG.innerHTML = '';
    this.linksG.innerHTML = '';
    this.arcsG.innerHTML = '';
    this.nodesG.innerHTML = '';
    this.labelsG.innerHTML = '';

    if (this.mode === 'fan') {
      this._layoutAndDrawFan(visibleRoot);
    } else {
      this._layoutAndDrawTree(visibleRoot);
    }

    if (this.showSemiticArcs) {
      this._drawSemiticArcs();
    }

    this._applyLabelZoom();
    const fit = this._fitScale();
    if (fit) this.minScale = fit * 0.8;
    this._highlightSelection();
    this.onRender?.(this.getVisibleCount());
  }

  getVisibleCount() {
    return {
      visible: this.layoutNodes.size,
      total: this.data.meta.counts.total,
    };
  }

  expandAllNodes() {
    const fullDepth = this.data.meta.maxDepth || 14;
    this.maxDepth = fullDepth;
    this.expandedIds.clear();
    this.collapsedIds.clear();
    this.render();
  }

  collapseToDepth(depth = 3) {
    this.maxDepth = depth;
    this.expandedIds.clear();
    this.collapsedIds.clear();
    this.render();
  }

  _layoutAndDrawFan(vRoot) {
    // Count visible leaves with slight visual gap between major depth-2 families
    const leaves = [];
    const collectLeaves = (vNode) => {
      if (vNode.children.length === 0) {
        leaves.push(vNode);
      } else {
        for (const ch of vNode.children) collectLeaves(ch);
      }
    };
    collectLeaves(vRoot);

    const leafCount = Math.max(1, leaves.length);
    // Compute max visible depth
    let maxD = 0;
    const findDepth = (vNode) => {
      maxD = Math.max(maxD, vNode.node.depth);
      for (const ch of vNode.children) findDepth(ch);
    };
    findDepth(vRoot);

    // Adaptive ring spacing: clean default (depth 3) + seamless scaling all the way to all nodes (depth 14)
    const minCircPerLeaf = leafCount <= 60 ? 22 : leafCount <= 220 ? 18.5 : 15.5;
    const innerR = 225;
    const desiredOuterR = Math.max(580, (leafCount * minCircPerLeaf) / (2 * Math.PI));
    const ringsBeyondInner = Math.max(1, maxD - 1);
    const minStep = leafCount <= 140 ? 205 : 172;
    const stepR = Math.max(minStep, Math.min(420, (desiredOuterR - innerR) / ringsBeyondInner));

    const radiusForDepth = (d) => {
      if (d === 0) return 0;
      if (d === 1) return innerR;
      return innerR + (d - 1) * stepR;
    };

    const ringsFrag = document.createDocumentFragment();
    const linksFrag = document.createDocumentFragment();
    const nodesFrag = document.createDocumentFragment();
    const labelsFrag = document.createDocumentFragment();

    // Draw subtle astronomical concentric rings
    for (let d = 1; d <= maxD; d++) {
      ringsFrag.appendChild(svgEl('circle', {
        cx: 0,
        cy: 0,
        r: radiusForDepth(d),
        class: 'fan-ring',
      }));
    }
    this.ringsG.appendChild(ringsFrag);

    // Assign angles with small angular padding between different families
    let slots = [];
    let prevFam = null;
    for (const lf of leaves) {
      const fam = lf.node.familyId || lf.node.id;
      if (prevFam !== null && fam !== prevFam) {
        slots.push(null); // 1-slot breathing gap between families
      }
      slots.push(lf);
      prevFam = fam;
    }
    const totalSlots = Math.max(1, slots.length);
    const startAngle = -Math.PI / 2;

    slots.forEach((item, idx) => {
      if (!item) return;
      item._angle = startAngle + (idx / totalSlots) * Math.PI * 2;
    });

    const assignCoords = (vNode) => {
      if (vNode.children.length > 0) {
        let minA = Infinity;
        let maxA = -Infinity;
        for (const ch of vNode.children) {
          assignCoords(ch);
          minA = Math.min(minA, ch._angle);
          maxA = Math.max(maxA, ch._angle);
        }
        vNode._angle = vNode.node.depth === 0 ? 0 : (minA + maxA) / 2;
      }
      const r = radiusForDepth(vNode.node.depth);
      const x = r * Math.cos(vNode._angle);
      const y = r * Math.sin(vNode._angle);
      vNode._r = r;
      vNode._x = x;
      vNode._y = y;
      this.layoutNodes.set(vNode.node.id, vNode);
    };
    assignCoords(vRoot);

    // Outer labels may grow until neighbours on the innermost ring that carries them would touch
    let minLeafR = Infinity;
    for (const lf of leaves) {
      if (lf.node.depth < 3) continue;
      const suffix = lf.hasHiddenChildren ? ` (+${lf.node.descendants})` : '';
      lf._leafLabel = this._truncateLabel(this.nameOf(lf.node), LEAF_LABEL_CHARS - suffix.length) + suffix;
      minLeafR = Math.min(minLeafR, lf._r);
    }
    const leafGap = Number.isFinite(minLeafR) ? (2 * Math.PI * minLeafR) / totalSlots : 0;
    this.leafLabelCap = Math.max(1, Math.min(MAX_LEAF_LABEL_ZOOM, leafGap / 15));
    this.bounds = this._fanBounds();
    const pillZoom = this._labelZoom(this._fitScale() || 1, MAX_PILL_ZOOM);
    const placedPills = [];

    // Draw smooth polar cubic Bezier links
    const drawLinks = (vNode) => {
      for (const ch of vNode.children) {
        const rMid = (vNode._r + ch._r) / 2;
        const c1x = rMid * Math.cos(vNode._angle);
        const c1y = rMid * Math.sin(vNode._angle);
        const c2x = rMid * Math.cos(ch._angle);
        const c2y = rMid * Math.sin(ch._angle);
        const dPath = `M ${vNode._x.toFixed(1)} ${vNode._y.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${ch._x.toFixed(1)} ${ch._y.toFixed(1)}`;
        const isExtinctBranch = ch.node.status === 'extinct';
        const stroke = isExtinctBranch && this.scaleBySpeakers ? '#D88C72' : this.getBranchColor(ch.node);
        const width = this.getLinkWidth(ch.node, false);
        const pathEl = svgEl('path', {
          d: dPath,
          stroke,
          'stroke-width': width.toFixed(2),
          class: `fan-link${isExtinctBranch && this.scaleBySpeakers ? ' is-extinct-link' : ''}`,
          'data-source': vNode.node.id,
          'data-target': ch.node.id,
        });
        linksFrag.appendChild(pathEl);
        this.linkEls.push({ el: pathEl, source: vNode.node.id, target: ch.node.id });
        drawLinks(ch);
      }
    };
    drawLinks(vRoot);
    this.linksG.appendChild(linksFrag);

    // Precompute angular collision flags for crowded depth >= 3 internal labels
    const crowdedInternalIds = new Set();
    const internalByDepth = new Map();
    for (const vn of this.layoutNodes.values()) {
      if (vn.node.depth >= 3 && vn.children.length > 0) {
        const arr = internalByDepth.get(vn.node.depth) || [];
        arr.push(vn);
        internalByDepth.set(vn.node.depth, arr);
      }
    }
    for (const [depth, list] of internalByDepth.entries()) {
      const rMid = Math.max(140, radiusForDepth(depth) - stepR * 0.45);
      const minAngle = 16 / rMid;
      // Prioritize selected node and branches with more descendants
      list.sort((a, b) => {
        if (a.node.id === this.selectedId) return -1;
        if (b.node.id === this.selectedId) return 1;
        return (b.node.descendants || 0) - (a.node.descendants || 0);
      });
      const keptAngles = [];
      for (const vn of list) {
        const tooClose = keptAngles.some((ang) => {
          const diff = Math.abs(vn._angle - ang) % (Math.PI * 2);
          return Math.min(diff, Math.PI * 2 - diff) < minAngle;
        });
        if (tooClose && vn.node.id !== this.selectedId) {
          crowdedInternalIds.add(vn.node.id);
        } else {
          keptAngles.push(vn._angle);
        }
      }
    }

    const drawPill = (labelG, vNode, opts) => this._drawPill(labelG, { ...opts, at: vNode, zoom: pillZoom, placed: placedPills });

    // Draw nodes in nodesG and collision-free labels in top labelsG
    const drawNodes = (vNode) => {
      const node = vNode.node;
      const baseClass = `${node.status === 'extinct' ? ' is-extinct' : ''}${node.id === this.selectedId ? ' selected' : ''}`;
      const g = svgEl('g', {
        class: `fan-node${baseClass}`,
        transform: `translate(${vNode._x.toFixed(1)}, ${vNode._y.toFixed(1)})`,
        'data-id': node.id,
        'data-depth': node.depth,
      });

      const dotR = this.getNodeDotRadius(node, vNode.hasHiddenChildren, false);
      const fill = this.getNodeColor(node);

      // Generous invisible touch/click hit halo (WCAG 2.2 AA >= 24px target)
      g.appendChild(svgEl('circle', {
        r: Math.max(15, dotR + 8),
        fill: 'transparent',
        class: 'node-hit-halo',
      }));

      // Animated golden radar beacon shown when node is selected
      g.appendChild(svgEl('circle', {
        r: dotR + 7,
        fill: 'none',
        class: 'focus-pulse-ring',
      }));

      if (vNode.hasHiddenChildren) {
        g.appendChild(svgEl('circle', {
          r: dotR + 3.5,
          stroke: fill,
          class: 'collapse-halo',
        }));
      }

      if (node.depth === 0) {
        g.appendChild(svgEl('circle', {
          r: 18,
          fill: 'none',
          stroke: '#E2B96F',
          'stroke-width': '1',
          'stroke-dasharray': '2 3',
          opacity: '0.7',
        }));
      }

      g.appendChild(svgEl('circle', {
        r: dotR,
        fill,
        stroke: node.depth <= 2 ? 'rgba(255,255,255,0.45)' : 'rgba(8,10,15,0.75)',
        'stroke-width': node.depth <= 2 ? 1.5 : 1,
        class: 'node-dot',
        filter: node.depth <= 2 ? 'url(#nodeGlow)' : undefined,
      }));

      // Create label in top labelsG layer so dots & links never cut through text
      const labelG = svgEl('g', {
        class: `fan-label${baseClass}${crowdedInternalIds.has(node.id) ? ' label-crowded' : ''}`,
        transform: `translate(${vNode._x.toFixed(1)}, ${vNode._y.toFixed(1)})`,
        'data-id': node.id,
        'data-depth': node.depth,
      });

      const suffix = vNode.hasHiddenChildren ? ` (+${node.descendants})` : '';
      if (node.depth === 0) {
        // The root pill sits above its orb
        const parts = this.nameOf(node).split('/').map((s) => s.trim()).filter(Boolean);
        drawPill(labelG, vNode, {
          kind: 'root',
          lines: [parts[0], parts.slice(1).join(' / ')],
          gap: 24,
          sides: ['above'],
        });
      } else if (node.depth === 1) {
        // The two macro-branches lie on either side of the root: their pills go below, clear of the root pill
        const words = this.nameOf(node).trim().split(/\s+/);
        drawPill(labelG, vNode, {
          kind: 'macro',
          lines: words.length >= 2
            ? [words.slice(0, -1).join(' '), `${words[words.length - 1]}${suffix}`]
            : [words[0], suffix.trim()],
          gap: Math.ceil(dotR) + 9,
          sides: ['below', 'above'],
          stroke: this.getBranchColor(node),
        });
      } else if (node.depth === 2) {
        // Families: a horizontal pill on the side facing the root, where only the parent branch runs
        drawPill(labelG, vNode, {
          kind: 'family',
          lines: [`${this._fitInternalLabel(this.nameOf(node), 24)}${suffix}`],
          gap: Math.ceil(dotR) + 6,
          sides: Math.sin(vNode._angle) > -0.35 ? ['above', 'below', 'left', 'right'] : ['below', 'above', 'left', 'right'],
          stroke: this.getBranchColor(node),
        });
      } else {
        // Inner branches and outer leaves: text along the radius
        const deg = ((vNode._angle * 180) / Math.PI + 360) % 360;
        const onLeft = deg > 90 && deg < 270;
        const textRot = onLeft ? deg - 180 : deg;
        const isOuter = vNode.children.length === 0;

        let dx;
        let dy;
        let anchor;
        let labelText;

        if (isOuter) {
          const offset = Math.max(11, Math.ceil(dotR) + 6);
          dx = onLeft ? -offset : offset;
          dy = 0;
          anchor = onLeft ? 'end' : 'start';
          labelText = vNode._leafLabel;
        } else {
          // Internal node: stays inside the ring gap and lifts above thick speaker rivers
          const availPx = Math.max(90, stepR - 38);
          const maxChars = Math.max(12, Math.floor(availPx / 6.4));
          const inWidth = this.getLinkWidth(node, false);
          dx = onLeft ? Math.max(12, Math.ceil(dotR) + 5) : -Math.max(12, Math.ceil(dotR) + 5);
          dy = -Math.max(8, Math.ceil(inWidth / 2) + 6);
          anchor = onLeft ? 'start' : 'end';
          labelText = this._fitInternalLabel(this.nameOf(node), maxChars);
        }

        const textEl = svgEl('text', {
          x: dx,
          y: dy,
          dy: isOuter ? '.32em' : undefined,
          'text-anchor': anchor,
          transform: textRot ? `rotate(${textRot.toFixed(1)})` : undefined,
          class: `node-label${isOuter ? ' label-leaf' : ''}`,
        });
        textEl.textContent = labelText;
        labelG.appendChild(textEl);
      }

      this._attachNodeInteractions(g, node, vNode);
      this._attachNodeInteractions(labelG, node, vNode);
      nodesFrag.appendChild(g);
      labelsFrag.appendChild(labelG);
      this.nodeEls.set(node.id, g);
      this.labelEls.set(node.id, labelG);

      for (const ch of vNode.children) drawNodes(ch);
    };
    drawNodes(vRoot);
    this.nodesG.appendChild(nodesFrag);
    this.labelsG.appendChild(labelsFrag);
  }

  /**
   * Horizontal label with a backing plate. CSS enlarges the group when the map is zoomed out, so the side is
   * chosen at the size the pill has in the fitted overview: the first of `sides` that overlaps placed pills least.
   */
  _drawPill(labelG, { kind, lines, gap, sides, stroke, at, zoom, placed }) {
    const [line1, line2 = ''] = lines;
    const charPx = { root: [8.1, 5.8], macro: [7.2, 6.5], family: [7.1, 0] }[kind];
    const w = Math.max(line1.length * charPx[0], line2.length * charPx[1]) + 22;
    const h = line2 ? 36 : 22;
    const origins = {
      above: [-w / 2, -gap - h],
      below: [-w / 2, gap],
      left: [-gap - w, -h / 2],
      right: [gap, -h / 2],
    };
    let best = null;
    for (const side of sides) {
      const [x, y] = origins[side];
      const box = { x1: at._x + x * zoom, y1: at._y + y * zoom, x2: at._x + (x + w) * zoom, y2: at._y + (y + h) * zoom };
      const overlap = placed.reduce((sum, p) =>
        sum + Math.max(0, Math.min(box.x2, p.x2) - Math.max(box.x1, p.x1)) * Math.max(0, Math.min(box.y2, p.y2) - Math.max(box.y1, p.y1)), 0);
      if (!best || overlap < best.overlap) best = { x, y, box, overlap };
    }
    placed.push(best.box);

    const pill = svgEl('g', { class: 'label-pill-group' });
    pill.appendChild(svgEl('rect', {
      x: best.x.toFixed(1),
      y: best.y.toFixed(1),
      width: w.toFixed(1),
      height: h,
      rx: 9,
      stroke,
      class: `label-pill label-pill-${kind}`,
    }));
    const addLine = (text, lineY, cls) => {
      const el = svgEl('text', {
        x: (best.x + w / 2).toFixed(1),
        y: lineY.toFixed(1),
        dy: '.34em',
        'text-anchor': 'middle',
        class: `node-label ${cls}`,
      });
      el.textContent = text;
      pill.appendChild(el);
    };
    addLine(line1, best.y + (line2 ? 12 : h / 2), `pill-title-${kind}`);
    if (line2) addLine(line2, best.y + 25.5, 'pill-subtitle');
    labelG.appendChild(pill);
  }

  _layoutAndDrawTree(vRoot) {
    const linksFrag = document.createDocumentFragment();
    const nodesFrag = document.createDocumentFragment();
    const labelsFrag = document.createDocumentFragment();
    const rowHeight = 25;
    const colWidth = 275;
    let leafIdx = 0;

    const assign = (vNode) => {
      vNode._x = vNode.node.depth * colWidth;
      if (vNode.children.length === 0) {
        vNode._y = leafIdx * rowHeight;
        leafIdx += 1;
      } else {
        for (const ch of vNode.children) assign(ch);
        const firstY = vNode.children[0]._y;
        const lastY = vNode.children[vNode.children.length - 1]._y;
        vNode._y = (firstY + lastY) / 2;
      }
      this.layoutNodes.set(vNode.node.id, vNode);
    };
    assign(vRoot);

    // Center vertically around 0
    const midY = vRoot._y;
    let maxX = 0;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const vn of this.layoutNodes.values()) {
      vn._y -= midY;
      maxX = Math.max(maxX, vn._x);
      minY = Math.min(minY, vn._y);
      maxY = Math.max(maxY, vn._y);
    }
    this.leafLabelCap = rowHeight / 15;
    this.bounds = { minX: -140, maxX: maxX + 340, minY: minY - 40, maxY: maxY + 40 };

    // Draw horizontal cubic Bezier links
    const drawLinks = (vNode) => {
      for (const ch of vNode.children) {
        const mx = (vNode._x + ch._x) / 2;
        const dPath = `M ${vNode._x.toFixed(1)} ${vNode._y.toFixed(1)} C ${mx.toFixed(1)} ${vNode._y.toFixed(1)}, ${mx.toFixed(1)} ${ch._y.toFixed(1)}, ${ch._x.toFixed(1)} ${ch._y.toFixed(1)}`;
        const isExtinctBranch = ch.node.status === 'extinct';
        const stroke = isExtinctBranch && this.scaleBySpeakers ? '#D88C72' : this.getBranchColor(ch.node);
        const width = this.getLinkWidth(ch.node, true);
        const pathEl = svgEl('path', {
          d: dPath,
          stroke,
          'stroke-width': width.toFixed(2),
          class: `fan-link${isExtinctBranch && this.scaleBySpeakers ? ' is-extinct-link' : ''}`,
          'data-source': vNode.node.id,
          'data-target': ch.node.id,
        });
        linksFrag.appendChild(pathEl);
        this.linkEls.push({ el: pathEl, source: vNode.node.id, target: ch.node.id });
        drawLinks(ch);
      }
    };
    drawLinks(vRoot);
    this.linksG.appendChild(linksFrag);

    // Draw horizontal nodes
    const drawNodes = (vNode) => {
      const node = vNode.node;
      const g = svgEl('g', {
        class: `fan-node${node.status === 'extinct' ? ' is-extinct' : ''}${node.id === this.selectedId ? ' selected' : ''}`,
        transform: `translate(${vNode._x.toFixed(1)}, ${vNode._y.toFixed(1)})`,
        'data-id': node.id,
      });
      const fill = this.getNodeColor(node);
      const dotR = this.getNodeDotRadius(node, vNode.hasHiddenChildren, true);

      g.appendChild(svgEl('circle', {
        r: Math.max(14, dotR + 7),
        fill: 'transparent',
        class: 'node-hit-halo',
      }));

      if (vNode.hasHiddenChildren) {
        g.appendChild(svgEl('circle', { r: dotR + 3, stroke: fill, class: 'collapse-halo' }));
      }
      g.appendChild(svgEl('circle', {
        r: dotR,
        fill,
        stroke: 'rgba(8,10,15,0.8)',
        'stroke-width': 1.2,
        class: 'node-dot',
      }));

      const isLeaf = vNode.children.length === 0;
      const labelG = svgEl('g', {
        class: `fan-label${node.status === 'extinct' ? ' is-extinct' : ''}${node.id === this.selectedId ? ' selected' : ''}`,
        transform: `translate(${vNode._x.toFixed(1)}, ${vNode._y.toFixed(1)})`,
        'data-id': node.id,
        'data-depth': node.depth,
      });
      const textEl = svgEl('text', {
        x: isLeaf ? 11 : -10,
        y: isLeaf ? 0 : -9,
        dy: isLeaf ? '.32em' : undefined,
        'text-anchor': isLeaf ? 'start' : 'end',
        class: `node-label${isLeaf ? ' label-leaf' : ''}${node.depth <= 2 ? ' label-family' : ''}`,
      });
      textEl.textContent =
        (isLeaf ? this._truncateLabel(this.nameOf(node), 36) : this._fitInternalLabel(this.nameOf(node), 30)) +
        (vNode.hasHiddenChildren ? ` (+${node.descendants})` : '');
      labelG.appendChild(textEl);

      this._attachNodeInteractions(g, node, vNode);
      this._attachNodeInteractions(labelG, node, vNode);
      nodesFrag.appendChild(g);
      labelsFrag.appendChild(labelG);
      this.nodeEls.set(node.id, g);
      this.labelEls.set(node.id, labelG);

      for (const ch of vNode.children) drawNodes(ch);
    };
    drawNodes(vRoot);
    this.nodesG.appendChild(nodesFrag);
    this.labelsG.appendChild(labelsFrag);
  }

  _drawSemiticArcs() {
    for (const rel of this.data.relationships) {
      const n1 = this.layoutNodes.get(rel.end1);
      const n2 = this.layoutNodes.get(rel.end2);
      if (!n1 || !n2) continue;
      const mx = (n1._x + n2._x) / 2;
      const my = (n1._y + n2._y) / 2;
      // Pull quadratic control point gently inward toward origin
      const cx = mx * 0.72;
      const cy = my * 0.72;
      const path = svgEl('path', {
        d: `M ${n1._x.toFixed(1)} ${n1._y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)}, ${n2._x.toFixed(1)} ${n2._y.toFixed(1)}`,
        class: 'semitic-arc',
      });
      this.arcsG.appendChild(path);
    }
  }

  _attachNodeInteractions(g, node, vNode) {
    g.addEventListener('click', (e) => {
      e.stopPropagation();
      // The second click of a double click would undo the first one
      if (this.dragMoved || e.detail > 1) return;
      const reselected = this.selectedId === node.id;
      this.selectedId = node.id;
      if (vNode.hasHiddenChildren || (reselected && node.children.length > 0)) {
        this.toggleExpand(node.id);
      }
      this._highlightSelection();
      this.onSelectNode?.(node.id);
    });

    g.addEventListener('pointerenter', (e) => {
      this._highlightLineage(node.id);
      this._showTooltip(e, node);
    });

    g.addEventListener('pointermove', (e) => {
      this._moveTooltip(e);
    });

    g.addEventListener('pointerleave', () => {
      this._clearHoverHighlight();
      this.tooltip.hidden = true;
    });
  }

  _getAncestors(id) {
    const set = new Set();
    let cur = this.data.nodes[id];
    while (cur) {
      set.add(cur.id);
      cur = cur.parentId ? this.data.nodes[cur.parentId] : null;
    }
    return set;
  }

  _highlightLineage(id) {
    const ancestors = this._getAncestors(id);
    for (const [nid, el] of this.nodeEls.entries()) {
      el.classList.toggle('dimmed', !ancestors.has(nid));
    }
    for (const [nid, el] of this.labelEls.entries()) {
      const onPath = ancestors.has(nid);
      el.classList.toggle('dimmed', !onPath);
      el.classList.toggle('lineage-active', onPath);
    }
    for (const l of this.linkEls) {
      const onPath = ancestors.has(l.source) && ancestors.has(l.target);
      l.el.classList.toggle('highlighted', onPath);
      l.el.classList.toggle('dimmed', !onPath);
    }
  }

  _clearHoverHighlight() {
    for (const el of this.nodeEls.values()) el.classList.remove('dimmed');
    for (const el of this.labelEls.values()) {
      el.classList.remove('dimmed', 'lineage-active');
    }
    for (const l of this.linkEls) {
      l.el.classList.remove('highlighted', 'dimmed');
    }
  }

  _highlightSelection() {
    const ancestors = this.selectedId ? this._getAncestors(this.selectedId) : new Set();
    const hasPath = ancestors.size > 1;
    for (const [nid, el] of this.nodeEls.entries()) {
      el.classList.toggle('selected', nid === this.selectedId);
      el.classList.toggle('active-lineage', hasPath && ancestors.has(nid));
    }
    for (const [nid, el] of this.labelEls.entries()) {
      el.classList.toggle('selected', nid === this.selectedId);
      el.classList.toggle('active-lineage', hasPath && ancestors.has(nid));
    }
    for (const l of this.linkEls) {
      const onPath = hasPath && ancestors.has(l.source) && ancestors.has(l.target);
      l.el.classList.toggle('active-lineage', onPath);
    }
  }

  _showTooltip(e, node) {
    this.tooltip.innerHTML =
      `<div class="tt-title">${this._escape(this.nameOf(node))}</div>` +
      `<div class="tt-meta">${this._escape(this.describeNode(node))}</div>`;
    this.tooltip.hidden = false;
    this._moveTooltip(e);
  }

  _moveTooltip(e) {
    const rect = this.viewport.getBoundingClientRect();
    let left = e.clientX - rect.left + 16;
    let top = e.clientY - rect.top + 16;
    if (left + 290 > rect.width) left = Math.max(12, e.clientX - rect.left - 300);
    if (top + 90 > rect.height) top = Math.max(12, e.clientY - rect.top - 80);
    this.tooltip.style.left = `${left}px`;
    this.tooltip.style.top = `${top}px`;
  }

  _truncateLabel(str, maxLen) {
    return str.length > maxLen ? str.slice(0, maxLen - 1) + '…' : str;
  }

  _fitInternalLabel(title, maxLen) {
    if (title.length <= maxLen) return title;
    if (title.includes('/')) {
      const primary = title.split('/')[0].trim();
      if (primary.length >= 4 && primary.length <= maxLen) return primary;
      return this._truncateLabel(primary, maxLen);
    }
    return this._truncateLabel(title, maxLen);
  }

  _escape(str) {
    return str.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  toggleExpand(id) {
    const node = this.data.nodes[id];
    if (!node || node.children.length === 0) return;
    const isExp = this._isNodeExpanded(node);
    if (isExp) {
      this.collapsedIds.add(id);
      this.expandedIds.delete(id);
    } else {
      this.expandedIds.add(id);
      this.collapsedIds.delete(id);
    }
    this.render();
    this.onToggleNode?.(id, !isExp);
  }

  expandPathTo(id, alsoExpandNode = false) {
    let cur = this.data.nodes[id];
    if (!cur) return;
    if (alsoExpandNode && cur.children.length > 0) {
      this.expandedIds.add(cur.id);
      this.collapsedIds.delete(cur.id);
    }
    let parent = cur.parentId ? this.data.nodes[cur.parentId] : null;
    while (parent) {
      this.expandedIds.add(parent.id);
      this.collapsedIds.delete(parent.id);
      parent = parent.parentId ? this.data.nodes[parent.parentId] : null;
    }
  }

  expandSubtree(id, extraLevels = 2) {
    const root = this.data.nodes[id];
    if (!root) return;
    const walk = (nid, rem) => {
      const n = this.data.nodes[nid];
      if (!n || n.children.length === 0) return;
      this.expandedIds.add(nid);
      this.collapsedIds.delete(nid);
      if (rem > 0) {
        for (const cid of n.children) walk(cid, rem - 1);
      }
    };
    this.expandPathTo(id, true);
    walk(id, extraLevels);
    this.render();
  }

  expandSubtreeFull(id) {
    this.expandSubtree(id, this.data.meta.maxDepth || 14);
  }

  fitToView({ animate = false } = {}) {
    const rect = this._freeArea();
    if (!rect.width || !rect.height) return;
    this._hasFocusedCamera = false;
    if (this.mode === 'fan' && this.layoutNodes.size) this.bounds = this._fanBounds();
    const targetScale = this._fitScale();
    this.minScale = targetScale * 0.8;
    const cx = (this.bounds.minX + this.bounds.maxX) / 2;
    const cy = (this.bounds.minY + this.bounds.maxY) / 2;
    const targetTx = (rect.width + FIT_INSET.left - FIT_INSET.right) / 2 - cx * targetScale;
    const targetTy = (rect.height + FIT_INSET.top - FIT_INSET.bottom) / 2 - cy * targetScale;
    if (animate) {
      this.animateTo(targetTx, targetTy, targetScale, 520);
    } else {
      this.cancelCameraAnimation();
      this.scale = targetScale;
      this.tx = targetTx;
      this.ty = targetTy;
      this._applyTransform();
    }
  }

  _computeNodeCamera(vn, targetScale = null) {
    const rect = this._freeArea();
    const desiredScale = targetScale ?? Math.max(this.scale, this.mode === 'fan' ? 1.02 : 0.98);
    const finalScale = Math.min(2.6, Math.max(0.42, desiredScale));
    return {
      tx: rect.width / 2 - vn._x * finalScale,
      ty: rect.height / 2 - vn._y * finalScale,
      scale: finalScale,
    };
  }

  focusNode(id, targetScale = null, { animate = true, duration = 700, expandChildren = false } = {}) {
    this.selectedId = id;
    this.cancelCinematic();
    this._hasFocusedCamera = true;
    this._revealFiltered(id);
    this.expandPathTo(id, expandChildren);
    this.render();
    const vn = this.layoutNodes.get(id);
    if (!vn) return Promise.resolve();
    const cam = this._computeNodeCamera(vn, targetScale);
    this._highlightSelection();
    if (animate) {
      return this.animateTo(cam.tx, cam.ty, cam.scale, duration);
    }
    this.cancelCameraAnimation();
    this.tx = cam.tx;
    this.ty = cam.ty;
    this.scale = cam.scale;
    this._applyTransform();
    return Promise.resolve();
  }

  /**
   * Progressive cinematic unfurling from the Pra-Nostratic root down to any target node
   * (works all the way to depth 14!), illuminating the golden lineage and flying smoothly in.
   */
  async cinematicFocusNode(targetId, { onStep = null, onDone = null, expandChildren = true } = {}) {
    const target = this.data.nodes[targetId];
    if (!target) return;
    this.cancelCinematic();
    this.cancelCameraAnimation();
    const runId = ++this._cinematicRunId;
    this._hasFocusedCamera = true;
    this._revealFiltered(targetId);
    this._cinematicActive = true;

    const lineage = [];
    let cur = target;
    while (cur) {
      lineage.unshift(cur);
      cur = cur.parentId ? this.data.nodes[cur.parentId] : null;
    }

    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || lineage.length <= 2) {
      this._cinematicActive = false;
      this.focusNode(targetId, 1.08, { animate: false, expandChildren });
      onDone?.(target);
      return;
    }

    const wait = (ms) => new Promise((resolve) => {
      this._cinematicTimer = setTimeout(resolve, ms);
    });

    // Step 1: Begin cleanly from overview so the user watches their branch blossom from the root
    this.selectedId = lineage[0].id;
    this.render();
    this.fitToView({ animate: false });
    this._hasFocusedCamera = true;
    onStep?.(lineage[0], 0, lineage.length);
    await wait(180);
    if (runId !== this._cinematicRunId) return;

    // Step 2: Unfurl ancestor rings step-by-step down to target
    for (let i = 1; i < lineage.length; i++) {
      const node = lineage[i];
      const isLast = i === lineage.length - 1;
      if (node.parentId) {
        this.expandedIds.add(node.parentId);
        this.collapsedIds.delete(node.parentId);
      }
      if (isLast && expandChildren && node.children.length > 0) {
        this.expandedIds.add(node.id);
        this.collapsedIds.delete(node.id);
      }
      this.selectedId = node.id;
      this.render();
      this._highlightSelection();
      onStep?.(node, i, lineage.length);

      const vn = this.layoutNodes.get(node.id);
      if (vn) {
        if (isLast) {
          const cam = this._computeNodeCamera(vn, 1.12);
          await this.animateTo(cam.tx, cam.ty, cam.scale, 880);
        } else if (i >= 2) {
          // Gently track outward as the branch unfurls
          const progScale = Math.min(0.86, 0.44 + (i / lineage.length) * 0.46);
          const cam = this._computeNodeCamera(vn, progScale);
          await this.animateTo(cam.tx, cam.ty, cam.scale, 260);
        } else {
          await wait(150);
        }
      }
      if (runId !== this._cinematicRunId) return;
    }

    this._cinematicActive = false;
    onDone?.(target);
  }
}
