/**
 * YabancıGen — Synchronized Multi-Track Linear Genomic Profile Canvas (#0E131B)
 * Top Track    : Composite Alienness Index (0-100) + Z-Threshold Line + Crimson HGT Call Bands
 * Bottom Track : Sliding-Window GC% vs. Host Core GC% Baseline + Karlin Dinucleotide Bias (delta*)
 */

import { t } from './i18n.js';

const ISLAND_BAND_COLORS = {
  PAI: { fill: 'rgba(225, 29, 72, 0.16)', activeFill: 'rgba(225, 29, 72, 0.28)', stroke: '#E11D48' },
  PROPHAGE: { fill: 'rgba(245, 158, 11, 0.14)', activeFill: 'rgba(245, 158, 11, 0.26)', stroke: '#F59E0B' },
  AMR: { fill: 'rgba(251, 113, 133, 0.16)', activeFill: 'rgba(251, 113, 133, 0.28)', stroke: '#FB7185' },
};

export class LinearGenomicProfile {
  constructor(canvas, tooltipEl, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tooltipEl = tooltipEl;
    this.onHover = callbacks.onHover || (() => {});
    this.onSelectIsland = callbacks.onSelectIsland || (() => {});

    this.analysis = null;
    this.selectedIslandId = null;
    this.hoveredWindowIdx = -1;
    this.externalHoverIdx = -1;

    this.width = 640;
    this.height = 440;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this._bindEvents();
    this._setupResize();
  }

  setData(analysis, { selectedIslandId = null } = {}) {
    this.analysis = analysis;
    this.selectedIslandId = selectedIslandId;
    this.render();
  }

  setSelectedIsland(islandId) {
    this.selectedIslandId = islandId;
    this.render();
  }

  setExternalHover(windowIdx) {
    if (this.externalHoverIdx !== windowIdx) {
      this.externalHoverIdx = windowIdx;
      this.render();
    }
  }

  _setupResize() {
    const updateSize = () => {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(360, Math.min(480, Math.floor(rect.width < 520 ? 380 : 445)));
      this.width = w;
      this.height = h;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(w * this.dpr);
      this.canvas.height = Math.floor(h * this.dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      this.render();
    };
    updateSize();
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(updateSize);
      this._ro.observe(this.canvas.parentElement);
    } else {
      window.addEventListener('resize', updateSize);
    }
  }

  _getLayout() {
    const padL = 48;
    const padR = 46;
    const padT = 26;
    const padB = 30;
    const gap = 34;
    const plotW = Math.max(120, this.width - padL - padR);
    const totalH = this.height - padT - padB - gap;
    const topH = Math.floor(totalH * 0.51);
    const botH = totalH - topH;

    return {
      padL,
      padR,
      plotW,
      topY0: padT,
      topY1: padT + topH,
      topH,
      botY0: padT + topH + gap,
      botY1: padT + topH + gap + botH,
      botH,
    };
  }

  _bindEvents() {
    this.canvas.addEventListener('mousemove', (e) => {
      if (!this.analysis) return;
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const L = this._getLayout();

      if (mx < L.padL || mx > L.padL + L.plotW || my < L.topY0 - 10 || my > L.botY1 + 10) {
        this._clearHover();
        return;
      }

      const frac = (mx - L.padL) / L.plotW;
      const bp = frac * this.analysis.genomeLength;

      let bestIdx = 0;
      let bestDist = Infinity;
      const wins = this.analysis.windows;
      for (let i = 0; i < wins.length; i++) {
        const d = Math.abs(wins[i].center - bp);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }

      this.hoveredWindowIdx = bestIdx;
      this.onHover(bestIdx);
      this.render();
      this._positionTooltip(mx, my, wins[bestIdx]);

      const hitIsl = this._findIslandAtBp(bp);
      this.canvas.style.cursor = hitIsl ? 'pointer' : 'crosshair';
    });

    this.canvas.addEventListener('mouseleave', () => {
      this._clearHover();
    });

    this.canvas.addEventListener('click', (e) => {
      if (!this.analysis) return;
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const L = this._getLayout();
      if (mx < L.padL || mx > L.padL + L.plotW) return;

      const bp = ((mx - L.padL) / L.plotW) * this.analysis.genomeLength;
      const hitIsl = this._findIslandAtBp(bp);
      if (hitIsl) {
        this.onSelectIsland(hitIsl.id);
      }
    });
  }

  _findIslandAtBp(bp) {
    if (!this.analysis) return null;
    for (const isl of this.analysis.islands) {
      if (bp >= isl.start0 - 120 && bp <= isl.end0 + 120) return isl;
    }
    return null;
  }

  _clearHover() {
    if (this.hoveredWindowIdx !== -1) {
      this.hoveredWindowIdx = -1;
      this.onHover(-1);
      this.render();
    }
    if (this.tooltipEl) this.tooltipEl.classList.remove('visible');
    this.canvas.style.cursor = 'default';
  }

  _positionTooltip(mx, my, w) {
    if (!this.tooltipEl || !w) return;
    const statusBadge = w.isAlien
      ? `<span class="tt-badge alien">${t('ttStatusIsland')} · ${w.islandId}</span>`
      : `<span class="tt-badge host">${t('ttStatusHost')}</span>`;

    this.tooltipEl.innerHTML = `
      <div class="tt-head">
        <span class="tt-coord">${(w.start + 1).toLocaleString()}–${w.end.toLocaleString()} bp</span>
        ${statusBadge}
      </div>
      <div class="tt-grid">
        <span>${t('ttAlienness')}</span><strong>${w.alienness.toFixed(1)} / 100</strong>
        <span>${t('ttCompZ')}</span><strong>${w.compositeZ.toFixed(2)}</strong>
        <span>${t('ttGc')}</span><strong>${w.gc.toFixed(1)}% / ${w.gc3.toFixed(1)}%</strong>
        <span>${t('ttKarlin')}</span><strong>${w.karlinDelta.toFixed(3)} (${(w.karlinDelta * 1000).toFixed(0)})</strong>
        <span>${t('ttTnfZ')}</span><strong>${w.tnfZ.toFixed(2)}</strong>
      </div>
    `;
    this.tooltipEl.classList.add('visible');

    const pad = 14;
    const tw = this.tooltipEl.offsetWidth || 225;
    const th = this.tooltipEl.offsetHeight || 135;
    let left = mx + pad;
    let top = my - th * 0.5;
    if (left + tw > this.width - 8) left = mx - tw - pad;
    if (left < 8) left = 8;
    if (top < 8) top = 8;
    if (top + th > this.height - 8) top = this.height - th - 8;

    this.tooltipEl.style.left = `${left}px`;
    this.tooltipEl.style.top = `${top}px`;
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    ctx.fillStyle = '#0E131B';
    ctx.fillRect(0, 0, this.width, this.height);

    if (!this.analysis) {
      ctx.restore();
      return;
    }

    const L = this._getLayout();
    const { windows, islands, genomeLength, hostGC, thresholdAlienness, thresholdZ } = this.analysis;
    const bpToX = (bp) => L.padL + (bp / genomeLength) * L.plotW;

    // ------------------------------------------------------------
    // SHARED VERTICAL ISLAND CALL BANDS (across both tracks)
    // ------------------------------------------------------------
    for (const isl of islands) {
      const x0 = bpToX(isl.start0);
      const x1 = bpToX(isl.end0);
      const w = Math.max(4, x1 - x0);
      const isSelected = isl.id === this.selectedIslandId;
      const col = ISLAND_BAND_COLORS[isl.islandClass] || ISLAND_BAND_COLORS.PAI;

      // Top band
      ctx.fillStyle = isSelected ? col.activeFill : col.fill;
      ctx.fillRect(x0, L.topY0, w, L.topH);
      // Bottom band
      ctx.fillStyle = isSelected ? 'rgba(225, 29, 72, 0.13)' : 'rgba(225, 29, 72, 0.06)';
      ctx.fillRect(x0, L.botY0, w, L.botH);

      // Selected outline markers
      if (isSelected) {
        ctx.strokeStyle = col.stroke;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x0 + 0.5, L.topY0 + 0.5, w - 1, L.topH - 1);
      }

      // Top pill tag
      const pillX = x0 + w * 0.5;
      const pillLabel = `${isl.id} · ${isl.islandClass}`;
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      const pillW = Math.max(42, ctx.measureText(pillLabel).width + 10);
      const px = Math.max(L.padL + 2, Math.min(L.padL + L.plotW - pillW - 2, pillX - pillW * 0.5));
      const py = L.topY0 + 4;

      ctx.fillStyle = isSelected ? col.stroke : 'rgba(15, 23, 42, 0.86)';
      ctx.strokeStyle = col.stroke;
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(px, py, pillW, 15, 4);
      } else {
        ctx.rect(px, py, pillW, 15);
      }
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isSelected ? '#FFFFFF' : '#F8FAFC';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pillLabel, px + pillW * 0.5, py + 7.8);
    }

    // ------------------------------------------------------------
    // TRACK 1 (TOP): Composite Alienness Index (0 - 100)
    // ------------------------------------------------------------
    const alienToY = (val) => L.topY1 - (Math.max(0, Math.min(100, val)) / 100) * L.topH;

    // Track header label
    ctx.font = '600 10px "IBM Plex Sans", sans-serif';
    ctx.fillStyle = '#94A3B8';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(t('profileTrackTop').toUpperCase(), L.padL, L.topY0 - 7);

    // Horizontal gridlines
    ctx.font = '500 9.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const tick of [0, 25, 50, 75, 100]) {
      const y = alienToY(tick);
      ctx.beginPath();
      ctx.moveTo(L.padL, y);
      ctx.lineTo(L.padL + L.plotW, y);
      ctx.strokeStyle = tick === 0 ? 'rgba(148, 163, 184, 0.25)' : 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
      ctx.fillText(String(tick), L.padL - 8, y);
    }

    // Area gradient under Alienness curve
    const alienGrad = ctx.createLinearGradient(0, L.topY0, 0, L.topY1);
    const threshFrac = Math.max(0.05, Math.min(0.95, 1 - thresholdAlienness / 100));
    alienGrad.addColorStop(0, 'rgba(225, 29, 72, 0.44)');
    alienGrad.addColorStop(threshFrac, 'rgba(225, 29, 72, 0.20)');
    alienGrad.addColorStop(Math.min(1, threshFrac + 0.04), 'rgba(20, 184, 166, 0.14)');
    alienGrad.addColorStop(1, 'rgba(20, 184, 166, 0.02)');

    ctx.beginPath();
    ctx.moveTo(bpToX(windows[0].center), L.topY1);
    for (let i = 0; i < windows.length; i++) {
      ctx.lineTo(bpToX(windows[i].center), alienToY(windows[i].alienness));
    }
    ctx.lineTo(bpToX(windows[windows.length - 1].center), L.topY1);
    ctx.closePath();
    ctx.fillStyle = alienGrad;
    ctx.fill();

    // Alienness line segmented by threshold color
    for (let i = 1; i < windows.length; i++) {
      const w0 = windows[i - 1];
      const w1 = windows[i];
      ctx.beginPath();
      ctx.moveTo(bpToX(w0.center), alienToY(w0.alienness));
      ctx.lineTo(bpToX(w1.center), alienToY(w1.alienness));
      const above = w0.isAlien || w1.isAlien || w1.alienness >= thresholdAlienness;
      ctx.strokeStyle = above ? '#FB7185' : '#2DD4BF';
      ctx.lineWidth = above ? 2.2 : 1.7;
      ctx.stroke();
    }

    // Threshold dashed horizontal line
    const yThr = alienToY(thresholdAlienness);
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(L.padL, yThr);
    ctx.lineTo(L.padL + L.plotW, yThr);
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.restore();

    ctx.font = '600 9px "JetBrains Mono", monospace';
    ctx.fillStyle = '#FDA4AF';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`Z ≥ ${thresholdZ.toFixed(1)}`, L.padL + L.plotW - 4, yThr - 3);

    // ------------------------------------------------------------
    // TRACK 2 (BOTTOM): Sliding-Window GC% (Left Y) & Karlin delta* (Right Y)
    // ------------------------------------------------------------
    let minGC = hostGC - 15;
    let maxGC = hostGC + 15;
    let maxDelta = 0.14;
    for (const w of windows) {
      if (w.gc - 5 < minGC) minGC = w.gc - 5;
      if (w.gc + 5 > maxGC) maxGC = w.gc + 5;
      if (w.karlinDelta * 1.18 > maxDelta) maxDelta = w.karlinDelta * 1.18;
    }
    minGC = Math.max(10, Math.floor(minGC / 5) * 5);
    maxGC = Math.min(90, Math.ceil(maxGC / 5) * 5);
    maxDelta = Math.ceil(maxDelta * 50) / 50; // neat 0.02 increments

    const gcToY = (gc) => L.botY1 - ((gc - minGC) / Math.max(1, maxGC - minGC)) * L.botH;
    const deltaToY = (d) => L.botY1 - (Math.min(maxDelta, Math.max(0, d)) / maxDelta) * L.botH;

    // Track header label
    ctx.font = '600 10px "IBM Plex Sans", sans-serif';
    ctx.fillStyle = '#94A3B8';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(t('profileTrackBottom').toUpperCase(), L.padL, L.botY0 - 7);

    // Bottom gridlines & dual axes labels
    const gcSteps = 4;
    ctx.font = '500 9.5px "JetBrains Mono", monospace';
    for (let s = 0; s <= gcSteps; s++) {
      const frac = s / gcSteps;
      const y = L.botY1 - frac * L.botH;
      ctx.beginPath();
      ctx.moveTo(L.padL, y);
      ctx.lineTo(L.padL + L.plotW, y);
      ctx.strokeStyle = s === 0 ? 'rgba(148, 163, 184, 0.25)' : 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Left Y: GC%
      const gcVal = minGC + frac * (maxGC - minGC);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(94, 234, 212, 0.8)';
      ctx.fillText(`${Math.round(gcVal)}%`, L.padL - 8, y);

      // Right Y: Karlin delta* (x1000)
      const dVal = frac * maxDelta * 1000;
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(251, 191, 36, 0.8)';
      ctx.fillText(`${Math.round(dVal)}`, L.padL + L.plotW + 8, y);
    }

    // Host Core GC% dashed baseline
    const yHost = gcToY(hostGC);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(L.padL, yHost);
    ctx.lineTo(L.padL + L.plotW, yHost);
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    // Shaded GC deviation fill from host core baseline
    ctx.beginPath();
    ctx.moveTo(bpToX(windows[0].center), yHost);
    for (let i = 0; i < windows.length; i++) {
      ctx.lineTo(bpToX(windows[i].center), gcToY(windows[i].gc));
    }
    ctx.lineTo(bpToX(windows[windows.length - 1].center), yHost);
    ctx.closePath();
    ctx.fillStyle = 'rgba(45, 212, 191, 0.14)';
    ctx.fill();

    // Sliding-window GC% curve
    ctx.beginPath();
    for (let i = 0; i < windows.length; i++) {
      const x = bpToX(windows[i].center);
      const y = gcToY(windows[i].gc);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#2DD4BF';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Karlin delta* curve (amber)
    ctx.beginPath();
    for (let i = 0; i < windows.length; i++) {
      const x = bpToX(windows[i].center);
      const y = deltaToY(windows[i].karlinDelta);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.85;
    ctx.stroke();

    // ------------------------------------------------------------
    // SHARED X-AXIS (Genomic Coordinate kb)
    // ------------------------------------------------------------
    const kbTotal = genomeLength / 1000;
    const kbStep = kbTotal > 25 ? Math.ceil(kbTotal / 8) : 2;
    ctx.font = '500 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    for (let kb = 0; kb <= kbTotal; kb += kbStep) {
      const x = bpToX(kb * 1000);
      ctx.beginPath();
      ctx.moveTo(x, L.botY1);
      ctx.lineTo(x, L.botY1 + 5);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillText(`${kb} kb`, x, L.botY1 + 8);
    }

    // ------------------------------------------------------------
    // SYNCHRONIZED VERTICAL HOVER CROSSHAIR
    // ------------------------------------------------------------
    const activeHoverIdx = this.hoveredWindowIdx !== -1 ? this.hoveredWindowIdx : this.externalHoverIdx;
    if (activeHoverIdx >= 0 && activeHoverIdx < windows.length) {
      const hw = windows[activeHoverIdx];
      const hx = bpToX(hw.center);

      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(hx, L.topY0);
      ctx.lineTo(hx, L.botY1);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();

      // Highlight markers on all three series
      const drawDot = (y, fill) => {
        ctx.beginPath();
        ctx.arc(hx, y, 4, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      };
      drawDot(alienToY(hw.alienness), hw.isAlien ? '#E11D48' : '#2DD4BF');
      drawDot(gcToY(hw.gc), '#2DD4BF');
      drawDot(deltaToY(hw.karlinDelta), '#F59E0B');
    }

    ctx.restore();
  }
}
