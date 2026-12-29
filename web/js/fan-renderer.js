/**
 * Interactive SVG Renderer for:
 *  - Radial Fan ("Веер языков") — concentric polar cladogram with family petals
 *  - Horizontal Cladogram ("Древо") — flowing left-to-right Bezier tree
 * Supports pan, cursor-centered wheel zoom, animated camera fly-to, hover lineage tracing,
 * depth control, expand/collapse, and the 13 Semitic cross-classification arcs.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) el.setAttribute(k, String(v));
  }
  return el;
}

export class FanRenderer {
  constructor({ svg, viewport, tooltip, data, familyColorMap, onSelectNode, onToggleNode, onRender, formatSpeakers }) {
    this.svg = svg;
    this.viewport = viewport;
    this.tooltip = tooltip;
    this.data = data;
    this.familyColorMap = familyColorMap;
    this.onSelectNode = onSelectNode;
    this.onToggleNode = onToggleNode;
    this.onRender = onRender;
    this.formatSpeakers = formatSpeakers || ((n) => String(n));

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
    this._cinematicTimer = null;
    this._cinematicRunId = 0;
    this._hasFocusedCamera = false;

    // Layout cache
    this.layoutNodes = new Map();
    this.nodeEls = new Map();
    this.labelEls = new Map();
    this.linkEls = [];
    this.bounds = { minX: -500, maxX: 500, minY: -500, maxY: 500 };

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

    this.viewport.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      this.cancelCameraAnimation();
      this.cancelCinematic();
      this.isDragging = true;
      this.dragMoved = false;
      this.activePointerId = e.pointerId;
      this.hasCapturedPointer = false;
      this.dragStart = { x: e.clientX, y: e.clientY, tx: this.tx, ty: this.ty };
    });

    this.viewport.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.dragStart.x;
      const dy = e.clientY - this.dragStart.y;
      if (!this.dragMoved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
        this.dragMoved = true;
        this._hasFocusedCamera = true;
        if (!this.hasCapturedPointer && this.activePointerId !== null) {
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
      if (this.hasCapturedPointer) {
        this.viewport.releasePointerCapture?.(e.pointerId);
      }
      this.isDragging = false;
      this.hasCapturedPointer = false;
      this.activePointerId = null;
    };
    this.viewport.addEventListener('pointerup', endDrag);
    this.viewport.addEventListener('pointercancel', endDrag);

    this.viewport.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.cancelCameraAnimation();
      this.cancelCinematic();
      this._hasFocusedCamera = true;
      const rect = this.viewport.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const zoomFactor = e.deltaY < 0 ? 1.13 : 1 / 1.13;
      this.zoomAt(mx, my, zoomFactor);
    }, { passive: false });

    if (typeof ResizeObserver !== 'undefined') {
      let lastW = 0, lastH = 0;
      const ro = new ResizeObserver((entries) => {
        const cr = entries[0]?.contentRect;
        if (!cr || cr.width < 100 || cr.height < 100) return;
        if (Math.abs(cr.width - lastW) > 20 || Math.abs(cr.height - lastH) > 20) {
          lastW = cr.width;
          lastH = cr.height;
          if (!this._hasFocusedCamera && !this._camRaf) {
            this.fitToView();
          }
        }
      });
      ro.observe(this.viewport);
    }
  }

  cancelCameraAnimation() {
    if (this._camRaf) {
      cancelAnimationFrame(this._camRaf);
      this._camRaf = null;
    }
  }

  cancelCinematic() {
    this._cinematicRunId += 1;
    if (this._cinematicTimer) {
      clearTimeout(this._cinematicTimer);
      this._cinematicTimer = null;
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

    return new Promise((resolve) => {
      const step = (now) => {
        const raw = Math.min(1, (now - t0) / durationMs);
        // Smooth cubic ease-in-out
        const p = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
        this.tx = startTx + (targetTx - startTx) * p;
        this.ty = startTy + (targetTy - startTy) * p;
        this.scale = startScale + (targetScale - startScale) * p;
        this._applyTransform();
        if (raw < 1) {
          this._camRaf = requestAnimationFrame(step);
        } else {
          this._camRaf = null;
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
    this.cancelCameraAnimation();
    this._hasFocusedCamera = true;
    const rect = this.viewport.getBoundingClientRect();
    this.zoomAt(rect.width / 2, rect.height / 2, factor);
  }

  _applyTransform() {
    this.worldG.setAttribute('transform', `translate(${this.tx.toFixed(1)}, ${this.ty.toFixed(1)}) scale(${this.scale.toFixed(4)})`);
    const tier = this.scale < 0.21 ? 'far' : this.scale < 0.48 ? 'mid' : 'near';
    if (this.svg.getAttribute('data-zoom-tier') !== tier) {
      this.svg.setAttribute('data-zoom-tier', tier);
    }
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

  _buildVisibleTree() {
    const matchMemo = new Map();
    const filterActive = this.statusFilter !== 'all';

    const build = (id) => {
      const node = this.data.nodes[id];
      if (!node) return null;
      if (filterActive && !this._subtreeHasMatch(id, matchMemo)) return null;

      const expanded = this._isNodeExpanded(node);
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
   *  - ~500 speakers: ~1.25px · ~100K: ~2.6px · ~10M: ~5.2px · ~150M: ~7.4px · ~3B+: ~11px
   */
  getLinkWidth(node, isTree = false) {
    if (!this.scaleBySpeakers) {
      return isTree ? Math.max(1.0, 2.4 - node.depth * 0.25) : Math.max(1.0, 2.8 - node.depth * 0.35);
    }
    const sp = node.speakersTotal || 0;
    if (node.status === 'extinct' || sp <= 0) return 0.95;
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

    // Adaptive ring spacing: clean default (depth 3) + seamless scaling all the way to all 1,549 nodes (depth 14)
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

    // Compute bounds
    const outerR = radiusForDepth(maxD) + 230;
    this.bounds = { minX: -outerR, maxX: outerR, minY: -outerR, maxY: outerR };

    // Draw smooth polar cubic Bezier links
    const drawLinks = (vNode) => {
      for (const ch of vNode.children) {
        const rMid = (vNode._r + ch._r) / 2;
        const c1x = rMid * Math.cos(vNode._angle);
        const c1y = rMid * Math.sin(vNode._angle);
        const c2x = rMid * Math.cos(ch._angle);
        const c2y = rMid * Math.sin(ch._angle);
        const dPath = `M ${vNode._x.toFixed(1)} ${vNode._y.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${ch._x.toFixed(1)} ${ch._y.toFixed(1)}`;
        const isExtinctBranch = ch.node.status === 'extinct' || (ch.node.speakersTotal || 0) <= 0;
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

      if (node.depth === 0) {
        // Tier 0: Centered horizontal museum pill cleanly ABOVE the golden root orb
        const parts = node.title.split('/').map((s) => s.trim()).filter(Boolean);
        const line1 = parts[0] || node.title;
        const line2 = parts.slice(1).join(' / ');
        const pillW = Math.max(148, Math.max(line1.length * 8.1, line2.length * 5.8) + 26);
        const pillH = line2 ? 38 : 26;
        const pillY = -24 - pillH;

        labelG.appendChild(svgEl('rect', {
          x: (-pillW / 2).toFixed(1),
          y: pillY.toFixed(1),
          width: pillW.toFixed(1),
          height: pillH,
          rx: 10,
          class: 'label-pill label-pill-root',
        }));

        const t1 = svgEl('text', {
          x: 0,
          y: (pillY + (line2 ? 15.5 : 17)).toFixed(1),
          'text-anchor': 'middle',
          class: 'node-label pill-title-root',
        });
        t1.textContent = line1;
        labelG.appendChild(t1);

        if (line2) {
          const t2 = svgEl('text', {
            x: 0,
            y: (pillY + 29.5).toFixed(1),
            'text-anchor': 'middle',
            class: 'node-label pill-subtitle',
          });
          t2.textContent = line2;
          labelG.appendChild(t2);
        }
      } else if (node.depth === 1) {
        // Tier 1: Horizontal compact 2-line pill badge — NEVER crosses the center
        const suffix = vNode.hasHiddenChildren ? ` (+${node.descendants})` : '';
        const words = node.title.trim().split(/\s+/);
        let line1 = node.title;
        let line2 = suffix.trim();
        if (words.length >= 2) {
          line1 = words.slice(0, -1).join(' ');
          line2 = `${words[words.length - 1]}${suffix}`;
        }
        const pillW = Math.max(136, Math.max(line1.length * 7.2, line2.length * 6.5) + 24);
        const pillH = line2 ? 35 : 24;
        // West macro pill floats above its orb (clear of Indo-European); East pill floats below (clear of Dravidian/Uralic)
        const placeAbove = vNode._x >= 0 ? (Math.abs(vNode._x) >= 165 || vNode._y >= 30) : false;
        const pillY = placeAbove ? (-18 - pillH) : 18;

        labelG.appendChild(svgEl('rect', {
          x: (-pillW / 2).toFixed(1),
          y: pillY.toFixed(1),
          width: pillW.toFixed(1),
          height: pillH,
          rx: 9,
          stroke: this.getBranchColor(node),
          class: 'label-pill label-pill-macro',
        }));

        const t1 = svgEl('text', {
          x: 0,
          y: (pillY + (line2 ? 14.5 : 15.5)).toFixed(1),
          'text-anchor': 'middle',
          class: 'node-label pill-title-macro',
        });
        t1.textContent = line1;
        labelG.appendChild(t1);

        if (line2) {
          const t2 = svgEl('text', {
            x: 0,
            y: (pillY + 27.5).toFixed(1),
            'text-anchor': 'middle',
            class: 'node-label pill-subtitle',
          });
          t2.textContent = line2;
          labelG.appendChild(t2);
        }
      } else {
        // Tier 2 (internal branches) & Tier 3 (outer leaves)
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
          dy = 3.5;
          anchor = onLeft ? 'end' : 'start';
          labelText = this._truncateLabel(node.title, 28) +
            (vNode.hasHiddenChildren ? ` (+${node.descendants})` : '');
        } else {
          // Internal node: stays strictly inside the (stepR - 38)px ring gap and lifts cleanly above thick speaker rivers
          const availPx = Math.max(90, stepR - 38);
          const charPx = node.depth === 2 ? 7.1 : 6.4;
          const maxChars = Math.max(12, Math.floor(availPx / charPx));
          const inWidth = this.getLinkWidth(node, false);
          dx = onLeft ? Math.max(12, Math.ceil(dotR) + 5) : -Math.max(12, Math.ceil(dotR) + 5);
          dy = -Math.max(8, Math.ceil(inWidth / 2) + 6);
          anchor = onLeft ? 'start' : 'end';
          labelText = this._fitInternalLabel(node.title, maxChars);
        }

        const textEl = svgEl('text', {
          x: dx,
          y: dy,
          'text-anchor': anchor,
          transform: textRot ? `rotate(${textRot.toFixed(1)})` : undefined,
          class: `node-label${node.depth === 2 ? ' label-family' : ''}`,
        });
        textEl.textContent = labelText;

        if (node.depth === 2) {
          const hitW = Math.max(60, labelText.length * 7.4 + 10);
          const hitX = anchor === 'end' ? dx - hitW : dx;
          labelG.appendChild(svgEl('rect', {
            x: hitX.toFixed(1),
            y: (dy - 15).toFixed(1),
            width: hitW.toFixed(1),
            height: 22,
            fill: 'transparent',
            transform: textRot ? `rotate(${textRot.toFixed(1)})` : undefined,
            class: 'label-hit-rect',
          }));
        }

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

  _layoutAndDrawTree(vRoot) {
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
    this.bounds = { minX: -120, maxX: maxX + 260, minY: minY - 60, maxY: maxY + 60 };

    // Draw horizontal cubic Bezier links
    const drawLinks = (vNode) => {
      for (const ch of vNode.children) {
        const mx = (vNode._x + ch._x) / 2;
        const dPath = `M ${vNode._x.toFixed(1)} ${vNode._y.toFixed(1)} C ${mx.toFixed(1)} ${vNode._y.toFixed(1)}, ${mx.toFixed(1)} ${ch._y.toFixed(1)}, ${ch._x.toFixed(1)} ${ch._y.toFixed(1)}`;
        const isExtinctBranch = ch.node.status === 'extinct' || (ch.node.speakersTotal || 0) <= 0;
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
        this.linksG.appendChild(pathEl);
        this.linkEls.push({ el: pathEl, source: vNode.node.id, target: ch.node.id });
        drawLinks(ch);
      }
    };
    drawLinks(vRoot);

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
      });
      const textEl = svgEl('text', {
        x: isLeaf ? 11 : -10,
        y: isLeaf ? 3.5 : -9,
        'text-anchor': isLeaf ? 'start' : 'end',
        class: `node-label${node.depth <= 2 ? ' label-family' : ''}`,
      });
      textEl.textContent =
        (isLeaf ? this._truncateLabel(node.title, 36) : this._fitInternalLabel(node.title, 30)) +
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
      if (this.dragMoved) return;
      this.selectedId = node.id;
      if (node.children.length > 0 && vNode.hasHiddenChildren) {
        this.expandedIds.add(node.id);
        this.collapsedIds.delete(node.id);
        this.render();
      }
      this._highlightSelection();
      this.onSelectNode?.(node.id);
    });

    g.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      this.toggleExpand(node.id);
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
    const fam = this.data.families.find(f => f.id === node.familyId);
    const statusTxt = node.status === 'extinct' ? '† Архивный (вымерший)' :
      node.status === 'endangered' ? '(†) На грани исчезновения' : 'Живой';
    const spText = this.formatSpeakers(node.speakersTotal || 0, node.status);
    this.tooltip.innerHTML =
      `<div class="tt-title">${this._escape(node.title)}</div>` +
      `<div class="tt-meta">${fam ? this._escape(fam.nameRu) + ' · ' : ''}${statusTxt} · ${this._escape(spText)}` +
      `${node.descendants > 0 ? ` · ${node.descendants} потомков` : ''}` +
      `${node.note ? ' · ★ заметка' : ''}</div>`;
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
    const rect = this.viewport.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this._hasFocusedCamera = false;
    const bw = Math.max(200, this.bounds.maxX - this.bounds.minX);
    const bh = Math.max(200, this.bounds.maxY - this.bounds.minY);
    const pad = 48;
    const s = Math.min((rect.width - pad) / bw, (rect.height - pad) / bh, 1.35);
    const targetScale = Math.max(0.05, s);
    this.minScale = Math.min(0.06, targetScale * 0.65);
    const cx = (this.bounds.minX + this.bounds.maxX) / 2;
    const cy = (this.bounds.minY + this.bounds.maxY) / 2;
    const targetTx = rect.width / 2 - cx * targetScale;
    const targetTy = rect.height / 2 - cy * targetScale;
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
    const rect = this.viewport.getBoundingClientRect();
    const desiredScale = targetScale ?? Math.max(this.scale, this.mode === 'fan' ? 1.02 : 0.98);
    const finalScale = Math.min(2.6, Math.max(0.42, desiredScale));
    // Account for wide-screen right Inspector drawer if open so focused node sits optically centered
    const inspectorEl = document.getElementById('inspector');
    const inspectorOpen = inspectorEl && !inspectorEl.classList.contains('collapsed') && window.innerWidth > 1024;
    const effectiveW = inspectorOpen ? Math.max(320, rect.width - inspectorEl.offsetWidth * 0.85) : rect.width;
    return {
      tx: effectiveW / 2 - vn._x * finalScale,
      ty: rect.height / 2 - vn._y * finalScale,
      scale: finalScale,
    };
  }

  focusNode(id, targetScale = null, { animate = true, duration = 700, expandChildren = false } = {}) {
    this.selectedId = id;
    this._hasFocusedCamera = true;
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

    const lineage = [];
    let cur = target;
    while (cur) {
      lineage.unshift(cur);
      cur = cur.parentId ? this.data.nodes[cur.parentId] : null;
    }

    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || lineage.length <= 2) {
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

    onDone?.(target);
  }
}
