/**
 * YabancıGen — Live 60 FPS Circular Bacterial Chromosome Radar Canvas (#0E131B)
 * Rings:
 *   Outer  : Sliding-window GC% heatmap relative to host core
 *   Middle : Composite Alienness / TNF radial spikes (erupting crimson for HGT islands)
 *   Inner  : Detected HGT Genomic Island selectable arcs (PAI crimson, Prophage amber, AMR rose)
 */

import { t } from './i18n.js';

const CLASS_COLORS = {
  PAI: { stroke: '#E11D48', glow: 'rgba(225, 29, 72, 0.45)', fill: 'rgba(225, 29, 72, 0.25)' },
  PROPHAGE: { stroke: '#F59E0B', glow: 'rgba(245, 158, 11, 0.45)', fill: 'rgba(245, 158, 11, 0.24)' },
  AMR: { stroke: '#FB7185', glow: 'rgba(251, 113, 133, 0.5)', fill: 'rgba(251, 113, 133, 0.26)' },
};

function gcDevToColor(gcDev) {
  // Diverging color ramp relative to host core GC%:
  // AT-rich (-18%): icy cyan-blue (#38BDF8) -> Host (0%): deep teal (#0F766E) -> GC-rich (+16%): warm amber (#F59E0B)
  const clamped = Math.max(-18, Math.min(18, gcDev));
  if (clamped < 0) {
    const f = Math.min(1, -clamped / 16);
    const r = Math.round(15 + (56 - 15) * f);
    const g = Math.round(118 + (189 - 118) * f);
    const b = Math.round(110 + (248 - 110) * f);
    return `rgb(${r},${g},${b})`;
  } else {
    const f = Math.min(1, clamped / 16);
    const r = Math.round(15 + (245 - 15) * f);
    const g = Math.round(118 + (158 - 118) * f);
    const b = Math.round(110 + (11 - 110) * f);
    return `rgb(${r},${g},${b})`;
  }
}

export class CircularChromosomeRadar {
  constructor(canvas, tooltipEl, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tooltipEl = tooltipEl;
    this.onHover = callbacks.onHover || (() => {});
    this.onSelectIsland = callbacks.onSelectIsland || (() => {});

    this.analysis = null;
    this.organismLabel = '';
    this.selectedIslandId = null;
    this.hoveredWindowIdx = -1;
    this.externalHoverIdx = -1;
    this.isPlayingTime = false;

    // Animated values for smooth transitions when scrubbing Myr
    this.displayAlienness = [];
    this.radarAngle = -Math.PI / 2;
    this.pulsePhase = 0;
    this.lastFrameTime = performance.now();

    this.width = 460;
    this.height = 460;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this._bindEvents();
    this._setupResize();
    this._startLoop();
  }

  setData(analysis, { organismLabel = '', selectedIslandId = null } = {}) {
    this.analysis = analysis;
    this.organismLabel = organismLabel;
    this.selectedIslandId = selectedIslandId;

    const n = analysis.windows.length;
    if (this.displayAlienness.length !== n) {
      this.displayAlienness = analysis.windows.map((w) => w.alienness);
    }
  }

  setSelectedIsland(islandId) {
    this.selectedIslandId = islandId;
  }

  setExternalHover(windowIdx) {
    this.externalHoverIdx = windowIdx;
  }

  setPlayingState(isPlaying) {
    this.isPlayingTime = isPlaying;
  }

  _setupResize() {
    const updateSize = () => {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const w = Math.max(280, Math.floor(rect.width));
      const h = Math.max(340, Math.min(480, Math.floor(w * 0.94)));
      this.width = w;
      this.height = h;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(w * this.dpr);
      this.canvas.height = Math.floor(h * this.dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
    };
    updateSize();
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(updateSize);
      this._ro.observe(this.canvas.parentElement);
    } else {
      window.addEventListener('resize', updateSize);
    }
  }

  _getGeometry() {
    const cx = this.width * 0.5;
    const cy = this.height * 0.51;
    const R = Math.min(this.width, this.height) * 0.43;
    return {
      cx,
      cy,
      R,
      rTick: R * 1.04,
      rGcOut: R * 0.97,
      rGcIn: R * 0.89,
      rSpikeMax: R * 0.86,
      rSpikeBase: R * 0.56,
      rIslOut: R * 0.51,
      rIslIn: R * 0.43,
      rHub: R * 0.37,
    };
  }

  _bindEvents() {
    this.canvas.addEventListener('mousemove', (e) => {
      if (!this.analysis) return;
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const g = this._getGeometry();
      const dx = mx - g.cx;
      const dy = my - g.cy;
      const dist = Math.hypot(dx, dy);

      if (dist < g.rHub * 0.88 || dist > g.rTick * 1.12) {
        this._clearHover();
        return;
      }

      // Angle normalized [0, 2PI) clockwise starting from 12 o'clock (-PI/2)
      let ang = Math.atan2(dy, dx) + Math.PI / 2;
      if (ang < 0) ang += Math.PI * 2;
      const frac = ang / (Math.PI * 2);
      const bp = frac * this.analysis.genomeLength;

      // Find closest window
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
      this._positionTooltip(mx, my, wins[bestIdx]);

      // Pointer cursor if over an island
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
      const my = e.clientY - rect.top;
      const g = this._getGeometry();
      const dx = mx - g.cx;
      const dy = my - g.cy;
      const dist = Math.hypot(dx, dy);
      if (dist < g.rHub * 0.88 || dist > g.rTick * 1.1) return;

      let ang = Math.atan2(dy, dx) + Math.PI / 2;
      if (ang < 0) ang += Math.PI * 2;
      const bp = (ang / (Math.PI * 2)) * this.analysis.genomeLength;
      const hitIsl = this._findIslandAtBp(bp);
      if (hitIsl) {
        this.onSelectIsland(hitIsl.id);
      }
    });
  }

  _findIslandAtBp(bp) {
    if (!this.analysis) return null;
    for (const isl of this.analysis.islands) {
      if (bp >= isl.start0 - 150 && bp <= isl.end0 + 150) return isl;
    }
    return null;
  }

  _clearHover() {
    if (this.hoveredWindowIdx !== -1) {
      this.hoveredWindowIdx = -1;
      this.onHover(-1);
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
    const tw = this.tooltipEl.offsetWidth || 220;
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

  _startLoop() {
    const tick = (now) => {
      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;

      const sweepSpeed = this.isPlayingTime ? 1.45 : 0.42;
      this.radarAngle = (this.radarAngle + dt * sweepSpeed) % (Math.PI * 2);
      this.pulsePhase = (this.pulsePhase + dt * 3.0) % (Math.PI * 2);

      // Smoothly interpolate Alienness spike heights
      if (this.analysis) {
        const wins = this.analysis.windows;
        const lerpRate = Math.min(1, dt * 14);
        for (let i = 0; i < wins.length; i++) {
          const prev = this.displayAlienness[i] ?? wins[i].alienness;
          this.displayAlienness[i] = prev + (wins[i].alienness - prev) * lerpRate;
        }
      }

      this._draw();
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  _draw() {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Background obsidian slate
    ctx.fillStyle = '#0E131B';
    ctx.fillRect(0, 0, this.width, this.height);

    if (!this.analysis) {
      ctx.restore();
      return;
    }

    const g = this._getGeometry();
    const { cx, cy } = g;
    const { windows, islands, genomeLength, thresholdAlienness, tMyr } = this.analysis;
    const activeHoverIdx = this.hoveredWindowIdx !== -1 ? this.hoveredWindowIdx : this.externalHoverIdx;

    // Subtle concentric polar telemetry grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (const rad of [g.rHub, g.rIslOut, g.rSpikeBase, g.rSpikeMax, g.rGcOut]) {
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle radial degree spokes (12 sectors)
    for (let s = 0; s < 12; s++) {
      const a = -Math.PI / 2 + (s / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * g.rHub, cy + Math.sin(a) * g.rHub);
      ctx.lineTo(cx + Math.cos(a) * g.rGcOut, cy + Math.sin(a) * g.rGcOut);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.055)';
      ctx.stroke();
    }

    // Rotating subtle radar sweep sector
    const sweepSpan = 0.42;
    ctx.save();
    for (let k = 0; k < 14; k++) {
      const a0 = this.radarAngle - (k + 1) * (sweepSpan / 14);
      const a1 = this.radarAngle - k * (sweepSpan / 14);
      const alpha = (1 - k / 14) * (this.isPlayingTime ? 0.14 : 0.075);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, g.rGcOut, a0, a1);
      ctx.closePath();
      ctx.fillStyle = `rgba(20, 184, 166, ${alpha.toFixed(4)})`;
      ctx.fill();
    }
    // Leading beam line
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(this.radarAngle) * g.rHub, cy + Math.sin(this.radarAngle) * g.rHub);
    ctx.lineTo(cx + Math.cos(this.radarAngle) * g.rGcOut, cy + Math.sin(this.radarAngle) * g.rGcOut);
    ctx.strokeStyle = this.isPlayingTime ? 'rgba(45, 212, 191, 0.55)' : 'rgba(45, 212, 191, 0.28)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.restore();

    // 1. OUTER RING: GC% Heatmap
    const gcMidR = (g.rGcIn + g.rGcOut) * 0.5;
    const gcThick = g.rGcOut - g.rGcIn;
    for (let i = 0; i < windows.length; i++) {
      const w = windows[i];
      const a0 = -Math.PI / 2 + (w.start / genomeLength) * Math.PI * 2;
      const a1 = -Math.PI / 2 + (w.end / genomeLength) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, gcMidR, a0, a1);
      ctx.strokeStyle = gcDevToColor(w.gcDev);
      ctx.lineWidth = gcThick;
      ctx.stroke();
    }

    // 2. MIDDLE RING: Alienness & TNF Spikes
    const spikeRange = g.rSpikeMax - g.rSpikeBase;
    const threshR = g.rSpikeBase + (thresholdAlienness / 100) * spikeRange;

    // Dashed threshold ring
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, threshR, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.42)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // Continuous translucent polygon silhouette under spikes
    ctx.beginPath();
    for (let i = 0; i < windows.length; i++) {
      const w = windows[i];
      const ang = -Math.PI / 2 + (w.center / genomeLength) * Math.PI * 2;
      const val = this.displayAlienness[i] ?? w.alienness;
      const rad = g.rSpikeBase + (Math.min(100, val) / 100) * spikeRange;
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(225, 29, 72, 0.13)';
    ctx.fill();

    // Individual radial spike bars for razor-sharp instrument clarity
    for (let i = 0; i < windows.length; i++) {
      const w = windows[i];
      const ang = -Math.PI / 2 + (w.center / genomeLength) * Math.PI * 2;
      const val = this.displayAlienness[i] ?? w.alienness;
      const rad = g.rSpikeBase + (Math.min(100, val) / 100) * spikeRange;
      const isHigh = w.isAlien || val >= thresholdAlienness;

      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * g.rSpikeBase, cy + Math.sin(ang) * g.rSpikeBase);
      ctx.lineTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
      if (isHigh) {
        ctx.strokeStyle = w.isAlien ? '#E11D48' : 'rgba(244, 63, 94, 0.8)';
        ctx.lineWidth = 2.4;
      } else {
        ctx.strokeStyle = 'rgba(20, 184, 166, 0.48)';
        ctx.lineWidth = 1.6;
      }
      ctx.stroke();

      // Luminous tip dot on high spikes
      if (w.isAlien && val > thresholdAlienness) {
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = '#FDA4AF';
        ctx.fill();
      }
    }

    // 3. INNER RING: Detected HGT Genomic Island Arcs
    const islMidR = (g.rIslIn + g.rIslOut) * 0.5;
    const islThick = g.rIslOut - g.rIslIn;

    // Native core faint inner track
    ctx.beginPath();
    ctx.arc(cx, cy, islMidR, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(15, 118, 110, 0.25)';
    ctx.lineWidth = islThick * 0.45;
    ctx.stroke();

    for (const isl of islands) {
      const a0 = -Math.PI / 2 + (isl.start0 / genomeLength) * Math.PI * 2;
      const a1 = -Math.PI / 2 + (isl.end0 / genomeLength) * Math.PI * 2;
      const isSelected = isl.id === this.selectedIslandId;
      const col = CLASS_COLORS[isl.islandClass] || CLASS_COLORS.PAI;

      // Subtle wedge sector highlight if selected
      if (isSelected) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a0) * g.rHub, cy + Math.sin(a0) * g.rHub);
        ctx.arc(cx, cy, g.rGcOut + 3, a0, a1);
        ctx.arc(cx, cy, g.rHub, a1, a0, true);
        ctx.closePath();
        ctx.fillStyle = col.fill;
        ctx.fill();
        ctx.restore();
      }

      // Main Island Arc
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, islMidR, a0, a1);
      ctx.strokeStyle = col.stroke;
      ctx.lineWidth = isSelected ? islThick + 3 : islThick;
      ctx.lineCap = 'round';
      if (isSelected) {
        ctx.shadowColor = col.stroke;
        ctx.shadowBlur = 12 + Math.sin(this.pulsePhase) * 4;
      }
      ctx.stroke();
      ctx.restore();

      // Draw crisp GI label just outside outer ring
      const aMid = 0.5 * (a0 + a1);
      const tagR = g.rGcOut + 15;
      const tx = cx + Math.cos(aMid) * tagR;
      const ty = cy + Math.sin(aMid) * tagR;
      ctx.save();
      ctx.font = `${isSelected ? '700' : '600'} 10px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isSelected ? '#FFFFFF' : col.stroke;
      ctx.fillText(isl.id, tx, ty);
      ctx.restore();
    }

    // 4. Coordinate Ticks around perimeter (every 2 kb)
    const kbTotal = genomeLength / 1000;
    const kbStep = kbTotal > 25 ? Math.ceil(kbTotal / 8) : 2;
    ctx.font = '500 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let kb = 0; kb < kbTotal - 0.35; kb += kbStep) {
      const a = -Math.PI / 2 + ((kb * 1000) / genomeLength) * Math.PI * 2;
      const x1 = cx + Math.cos(a) * (g.rGcOut + 2);
      const y1 = cy + Math.sin(a) * (g.rGcOut + 2);
      const x2 = cx + Math.cos(a) * (g.rGcOut + 6);
      const y2 = cy + Math.sin(a) * (g.rGcOut + 6);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Avoid colliding with island tags? Keep ticks subtle slightly outside
      const lx = cx + Math.cos(a) * (g.rGcOut + 16);
      const ly = cy + Math.sin(a) * (g.rGcOut + 16);
      // Skip if very close to an island midpoint tag
      let nearTag = false;
      for (const isl of islands) {
        const aMid = -Math.PI / 2 + (((isl.start0 + isl.end0) * 0.5) / genomeLength) * Math.PI * 2;
        if (Math.abs(a - aMid) < 0.22) nearTag = true;
      }
      if (!nearTag) {
        ctx.fillText(`${kb}k`, lx, ly);
      }
    }

    // 5. Synchronized Hover Radial Cursor
    if (activeHoverIdx >= 0 && activeHoverIdx < windows.length) {
      const hw = windows[activeHoverIdx];
      const ha = -Math.PI / 2 + (hw.center / genomeLength) * Math.PI * 2;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ha) * g.rHub, cy + Math.sin(ha) * g.rHub);
      ctx.lineTo(cx + Math.cos(ha) * (g.rGcOut + 5), cy + Math.sin(ha) * (g.rGcOut + 5));
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 2]);
      ctx.stroke();

      // Highlight dot on Alienness spike tip
      const val = this.displayAlienness[activeHoverIdx] ?? hw.alienness;
      const rad = g.rSpikeBase + (Math.min(100, val) / 100) * spikeRange;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ha) * rad, cy + Math.sin(ha) * rad, 4, 0, Math.PI * 2);
      ctx.fillStyle = hw.isAlien ? '#E11D48' : '#2DD4BF';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([]);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Center Telemetry Hub
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, g.rHub - 2, 0, Math.PI * 2);
    ctx.fillStyle = '#0A0E14';
    ctx.fill();
    ctx.strokeStyle = islands.length > 0 ? 'rgba(225, 29, 72, 0.35)' : 'rgba(20, 184, 166, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Time badge inside hub
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = tMyr > 0 ? '#F59E0B' : '#2DD4BF';
    ctx.fillText(`t = ${Math.round(tMyr)} Myr`, cx, cy - g.rHub * 0.42);

    // Main center count
    ctx.font = '700 28px "Space Grotesk", sans-serif';
    ctx.fillStyle = islands.length > 0 ? '#F8FAFC' : '#2DD4BF';
    ctx.fillText(`${islands.length}`, cx, cy - 3);

    // Subtitle
    ctx.font = '500 10.5px "IBM Plex Sans", sans-serif';
    ctx.fillStyle = islands.length > 0 ? '#FDA4AF' : '#5EEAD4';
    const centerStatus = islands.length > 0
      ? t('radarCenterIslands', { n: islands.length })
      : t('radarCenterNative');
    ctx.fillText(centerStatus, cx, cy + 20);

    // Genome size
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.fillText(`${(genomeLength / 1000).toFixed(1)} kb · GC ${this.analysis.hostGC.toFixed(1)}%`, cx, cy + g.rHub * 0.56);
    ctx.restore();

    ctx.restore();
  }
}
