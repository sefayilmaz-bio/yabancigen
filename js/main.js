/**
 * YabancıGen — Main Application Controller
 * Connects alignment-free HGT detection, Evolutionary Amelioration Time-Machine,
 * synchronized circular/linear Canvas instruments, Island Forensic Inspector,
 * Custom FASTA modal, bilingual i18n, and CSV/GFF3/JSON exports.
 */

import { t, getLang, setLang, DINUC_NAMES } from './i18n.js';
import {
  parseDNA,
  buildGenomeModel,
  analyzeGenome,
} from './hgt_engine.js';
import {
  PRESET_SPECS,
  getPreset,
  generateSyntheticTestFasta,
} from './presets.js';
import { CircularChromosomeRadar } from './canvas_genome.js';
import { LinearGenomicProfile } from './canvas_profile.js';

// Application State
const state = {
  presetId: 'ecoli_lee',
  customRecord: null, // { id, name, organism, seq, length, description, islands: [] }
  model: null,
  analysis: null,
  baselineAnalysis: null, // t = 0 Myr snapshot for camouflage comparisons
  tMyr: 0,
  windowSize: 600,
  stepSize: 150,
  thresholdZ: 1.8,
  selectedIslandId: null,
  isPlaying: false,
  playRaf: null,
  playLastTs: 0,
};

let radarVis = null;
let profileVis = null;

// DOM Cache
const els = {};

function cacheDom() {
  const ids = [
    'presetSelect', 'presetDesc', 'langToggle',
    'btnCustomFasta', 'btnExportToggle', 'exportMenu',
    'exportCsv', 'exportGff', 'exportJson',
    'tmSlider', 'tmReadout', 'tmStateBadge', 'tmPlayBtn', 'tmResetBtn',
    'tmGc3Bar', 'tmGc3Val', 'tmGc12Bar', 'tmGc12Val',
    'winSizeGroup', 'threshSlider', 'threshVal',
    'kpiIslandsVal', 'kpiIslandsSub', 'kpiIslandsBadge',
    'kpiHostGcVal', 'kpiHostGcSub', 'kpiHostGcBadge',
    'kpiAlienVal', 'kpiAlienSub', 'kpiAlienBadge',
    'kpiKarlinVal', 'kpiKarlinSub', 'kpiKarlinBadge',
    'radarCanvas', 'radarTooltip',
    'profileCanvas', 'profileTooltip',
    'islandsTableBody', 'islandsTableWrap', 'islandsEmptyState',
    'inspectorBody',
    'fastaModal', 'fastaModalClose', 'fastaCancelBtn', 'fastaAnalyzeBtn',
    'fastaNameInput', 'fastaSeqInput', 'fastaFileInput', 'fastaFileBtn',
    'fastaSyntheticBtn', 'fastaValidationMsg',
  ];
  for (const id of ids) {
    els[id] = document.getElementById(id);
  }
}

/**
 * Get current active genome record (either curated preset or custom FASTA)
 */
function getActiveRecord() {
  if (state.presetId === '__custom__' && state.customRecord) {
    return state.customRecord;
  }
  return getPreset(state.presetId);
}

/**
 * Rebuild core genome reference model (when sequence or windowSize changes)
 */
function rebuildModelAndAnalyze({ resetTime = false } = {}) {
  const rec = getActiveRecord();
  if (resetTime) {
    stopTimeAnimation();
    state.tMyr = 0;
    els.tmSlider.value = '0';
  }

  state.model = buildGenomeModel(rec.seq, state.windowSize, state.stepSize, rec.seed || 777);
  state.baselineAnalysis = analyzeGenome(state.model, {
    tMyr: 0,
    thresholdZ: state.thresholdZ,
    windowSize: state.windowSize,
    stepSize: state.stepSize,
    knownIslands: rec.islands || [],
  });

  runAnalysisAtCurrentTime({ autoSelectStrongest: true });
}

/**
 * Re-run sliding-window detection at current tMyr and thresholdZ (ultra-fast ~2ms)
 */
function runAnalysisAtCurrentTime({ autoSelectStrongest = false } = {}) {
  if (!state.model) return;
  const rec = getActiveRecord();

  state.analysis = analyzeGenome(state.model, {
    tMyr: state.tMyr,
    thresholdZ: state.thresholdZ,
    windowSize: state.windowSize,
    stepSize: state.stepSize,
    knownIslands: rec.islands || [],
  });

  // Maintain island selection if still detected, else pick strongest
  const stillExists = state.analysis.islands.some((i) => i.id === state.selectedIslandId);
  if ((!stillExists || autoSelectStrongest) && state.analysis.islands.length > 0) {
    const strongest = [...state.analysis.islands].sort((a, b) => b.peakAlienness - a.peakAlienness)[0];
    state.selectedIslandId = strongest.id;
  } else if (state.analysis.islands.length === 0) {
    state.selectedIslandId = null;
  }

  renderAll();
}

/**
 * Render KPIs, Time-Machine UI, Canvases, Islands Table, and Forensic Inspector
 */
function renderAll() {
  const rec = getActiveRecord();
  const a = state.analysis;
  const lang = getLang();

  // Preset description banner
  if (els.presetDesc) {
    els.presetDesc.textContent = typeof rec.description === 'string'
      ? rec.description
      : (rec.description?.[lang] || '');
  }

  // Time-Machine Readout
  const tRounded = Math.round(state.tMyr);
  els.tmReadout.textContent = `${tRounded}`;
  els.tmSlider.value = String(tRounded);

  let tmStateKey = 'tmStateFresh';
  let tmBadgeClass = 'badge-crimson';
  if (a.islands.length === 0 && tRounded > 20) {
    tmStateKey = 'tmStateBlended';
    tmBadgeClass = 'badge-teal';
  } else if (tRounded >= 110) {
    tmStateKey = 'tmStateLate';
    tmBadgeClass = 'badge-amber';
  } else if (tRounded >= 30) {
    tmStateKey = 'tmStateMid';
    tmBadgeClass = 'badge-amber';
  }
  els.tmStateBadge.textContent = t(tmStateKey);
  els.tmStateBadge.className = `status-pill ${tmBadgeClass}`;

  // Amelioration rate micro-bars (GC3 faster than GC1/2)
  const gc3Pct = Math.round(a.amelProgress.gc3Pct);
  const gc12Pct = Math.round(a.amelProgress.gc12Pct);
  els.tmGc3Bar.style.width = `${gc3Pct}%`;
  els.tmGc3Val.textContent = `${gc3Pct}%`;
  els.tmGc12Bar.style.width = `${gc12Pct}%`;
  els.tmGc12Val.textContent = `${gc12Pct}%`;

  // KPI 1: Detected HGT Islands
  const s = a.summary;
  els.kpiIslandsVal.textContent = String(s.islandCount);
  if (s.islandCount > 0) {
    els.kpiIslandsSub.textContent = t('kpiIslandsSub', {
      bp: s.totalForeignBp.toLocaleString(),
      pct: s.foreignPct.toFixed(1),
    });
    const highLoad = s.foreignPct >= 22;
    els.kpiIslandsBadge.textContent = t(highLoad ? 'kpiIslandsBadgeHigh' : 'kpiIslandsBadgeMod');
    els.kpiIslandsBadge.className = `kpi-badge ${highLoad ? 'badge-crimson' : 'badge-amber'}`;
  } else {
    els.kpiIslandsSub.textContent = t('kpiIslandsNone');
    els.kpiIslandsBadge.textContent = t('kpiIslandsBadgeLow');
    els.kpiIslandsBadge.className = 'kpi-badge badge-teal';
  }

  // KPI 2: Host Core GC%
  els.kpiHostGcVal.textContent = `${a.hostGC.toFixed(1)}%`;
  const deltaStr = s.meanIslandGC !== null
    ? `${s.meanIslandGC - a.hostGC >= 0 ? '+' : ''}${(s.meanIslandGC - a.hostGC).toFixed(1)}%`
    : '—';
  els.kpiHostGcSub.textContent = t('kpiHostGcSub', {
    gc3: a.hostGC3.toFixed(1),
    delta: deltaStr,
  });
  els.kpiHostGcBadge.textContent = t('kpiHostGcBadge');

  // KPI 3: Peak Alienness Index
  els.kpiAlienVal.textContent = `${s.peakAlienness.toFixed(1)}`;
  els.kpiAlienSub.textContent = t('kpiAlienSub', {
    z: s.peakCompositeZ.toFixed(2),
    thr: state.thresholdZ.toFixed(1),
  });
  if (s.peakCompositeZ >= state.thresholdZ) {
    els.kpiAlienBadge.textContent = t('kpiAlienBadgeHigh');
    els.kpiAlienBadge.className = 'kpi-badge badge-crimson';
  } else if (s.peakCompositeZ >= state.thresholdZ * 0.72) {
    els.kpiAlienBadge.textContent = t('kpiAlienBadgeMid');
    els.kpiAlienBadge.className = 'kpi-badge badge-amber';
  } else {
    els.kpiAlienBadge.textContent = t('kpiAlienBadgeLow');
    els.kpiAlienBadge.className = 'kpi-badge badge-teal';
  }

  // KPI 4: Max Karlin delta* & TNF Z
  els.kpiKarlinVal.textContent = `${s.maxKarlinDelta.toFixed(3)}`;
  els.kpiKarlinSub.textContent = t('kpiKarlinSub', {
    tnfz: s.peakTnfZ.toFixed(2),
  });
  if (s.maxKarlinDelta >= 0.085 || s.peakTnfZ >= 3.2) {
    els.kpiKarlinBadge.textContent = t('kpiKarlinBadgeHigh');
    els.kpiKarlinBadge.className = 'kpi-badge badge-crimson';
  } else if (s.maxKarlinDelta >= 0.055) {
    els.kpiKarlinBadge.textContent = t('kpiKarlinBadgeMid');
    els.kpiKarlinBadge.className = 'kpi-badge badge-amber';
  } else {
    els.kpiKarlinBadge.textContent = t('kpiKarlinBadgeLow');
    els.kpiKarlinBadge.className = 'kpi-badge badge-teal';
  }

  // Update Canvases
  if (radarVis) {
    radarVis.setData(a, {
      organismLabel: rec.organism || rec.name,
      selectedIslandId: state.selectedIslandId,
    });
  }
  if (profileVis) {
    profileVis.setData(a, {
      selectedIslandId: state.selectedIslandId,
    });
  }

  // Render Detected Islands Table & Forensic Inspector
  renderIslandsTable();
  renderInspector();
}

function classBadgeHtml(cls) {
  const map = {
    PAI: { cls: 'tag-pai', label: t('classPAIShort') },
    PROPHAGE: { cls: 'tag-prophage', label: t('classPROPHAGEShort') },
    AMR: { cls: 'tag-amr', label: t('classAMRShort') },
  };
  const info = map[cls] || map.PAI;
  return `<span class="class-tag ${info.cls}">${info.label}</span>`;
}

function renderIslandsTable() {
  const islands = state.analysis.islands;
  if (islands.length === 0) {
    els.islandsTableWrap.classList.add('hidden');
    els.islandsEmptyState.classList.remove('hidden');
    els.islandsEmptyState.innerHTML = `
      <div class="empty-icon">◎</div>
      <h4>${t('tableEmptyTitle')}</h4>
      <p>${t('tableEmptyDesc', { t: Math.round(state.tMyr) })}</p>
      ${state.tMyr > 0 ? `<button type="button" class="btn-secondary btn-sm" id="emptyResetBtn">${t('inspectorBtnResetTime')}</button>` : ''}
    `;
    const resetBtn = document.getElementById('emptyResetBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => resetTimeToZero());
    }
    return;
  }

  els.islandsTableWrap.classList.remove('hidden');
  els.islandsEmptyState.classList.add('hidden');

  const lang = getLang();
  els.islandsTableBody.innerHTML = islands
    .map((isl) => {
      const active = isl.id === state.selectedIslandId ? 'selected' : '';
      const sign = isl.gcDelta >= 0 ? '+' : '';
      const subtitle = isl.known?.title?.[lang] || '';
      return `
        <tr class="island-row ${active}" data-island-id="${isl.id}">
          <td>
            <div class="td-id-wrap">
              <strong class="mono">${isl.id}</strong>
              ${subtitle ? `<span class="td-sub">${subtitle}</span>` : ''}
            </div>
          </td>
          <td>${classBadgeHtml(isl.islandClass)}</td>
          <td class="mono">${isl.start.toLocaleString()} – ${isl.end.toLocaleString()}</td>
          <td class="mono">${isl.length.toLocaleString()} bp</td>
          <td class="mono">
            ${isl.meanGC.toFixed(1)}%
            <span class="delta-chip ${isl.gcDelta < 0 ? 'neg' : 'pos'}">${sign}${isl.gcDelta.toFixed(1)}%</span>
          </td>
          <td class="mono">${isl.karlinDelta.toFixed(3)}</td>
          <td class="mono">
            <div class="alien-meter">
              <span class="alien-num">${isl.peakAlienness.toFixed(1)}</span>
              <span class="alien-bar"><i style="width:${Math.min(100, isl.peakAlienness).toFixed(0)}%"></i></span>
            </div>
          </td>
          <td class="mono">~${isl.estDonorGC.toFixed(0)}%</td>
        </tr>
      `;
    })
    .join('');

  els.islandsTableBody.querySelectorAll('.island-row').forEach((row) => {
    row.addEventListener('click', () => {
      selectIsland(row.dataset.islandId);
    });
  });
}

function renderInspector() {
  const a = state.analysis;
  const isl = a.islands.find((i) => i.id === state.selectedIslandId);
  const lang = getLang();

  if (!isl) {
    els.inspectorBody.innerHTML = `
      <div class="inspector-empty">
        <div class="empty-icon">◈</div>
        <h4>${t('inspectorNoneTitle')}</h4>
        <p>${t('inspectorNoneDesc')}</p>
        ${state.tMyr > 0 ? `<button type="button" class="btn-primary btn-sm" id="inspResetBtn">${t('inspectorBtnResetTime')}</button>` : ''}
      </div>
    `;
    const btn = document.getElementById('inspResetBtn');
    if (btn) btn.addEventListener('click', () => resetTimeToZero());
    return;
  }

  // Known vs De Novo biological context
  const title = isl.known?.title?.[lang] || `${isl.id} — ${t(`class${isl.islandClass}`)}`;
  const locus = isl.known?.locus?.[lang] || t('inspectorDeNovoLocus');
  const genes = isl.known?.genes?.[lang] || t('inspectorDeNovoGenes');

  let donorText = isl.known?.donorNote?.[lang];
  if (!donorText) {
    const g = isl.estDonorGC.toFixed(0);
    donorText = isl.estDonorGC < 43
      ? t('donorLowGc', { gc: g })
      : isl.estDonorGC > 58
        ? t('donorHighGc', { gc: g })
        : t('donorMidGc', { gc: g });
  }

  const ageMap = {
    recent: { label: t('ageRecent'), cls: 'badge-crimson' },
    intermediate: { label: t('ageIntermediate'), cls: 'badge-amber' },
    ancient: { label: t('ageAncient'), cls: 'badge-teal' },
  };
  const ageInfo = ageMap[isl.ageState] || ageMap.recent;

  // Camouflage percentage relative to baseline t=0 peak alienness
  const basePeak = state.baselineAnalysis?.summary?.peakAlienness || 90;
  const camoPct = state.tMyr === 0
    ? 0
    : Math.max(0, Math.min(100, Math.round((1 - isl.peakAlienness / Math.max(1, basePeak)) * 100)));

  // Top deviant dinucleotides chips
  const dinucHtml = isl.topDinucs
    .map((d) => {
      const name = DINUC_NAMES[d.idx];
      const sign = d.diff >= 0 ? '+' : '';
      const cls = d.diff >= 0 ? 'dinuc-up' : 'dinuc-down';
      return `<span class="dinuc-chip ${cls}" title="Island ρ*=${d.islandRho.toFixed(2)} vs Host ρ*=${d.hostRho.toFixed(2)}"><strong>${name}</strong> ${sign}${d.diff.toFixed(2)}</span>`;
    })
    .join('');

  els.inspectorBody.innerHTML = `
    <div class="insp-header">
      <div class="insp-title-row">
        <span class="insp-id mono">${isl.id}</span>
        ${classBadgeHtml(isl.islandClass)}
        <span class="status-pill ${ageInfo.cls}">${ageInfo.label}</span>
      </div>
      <h4 class="insp-name">${title}</h4>
      <div class="insp-coords mono">${isl.start.toLocaleString()} – ${isl.end.toLocaleString()} bp · ${isl.length.toLocaleString()} bp</div>
    </div>

    <div class="insp-meta-grid">
      <div class="insp-meta-item">
        <span class="meta-k">${t('inspectorLocus')}</span>
        <span class="meta-v">${locus}</span>
      </div>
      <div class="insp-meta-item">
        <span class="meta-k">${t('inspectorGenes')}</span>
        <span class="meta-v mono-soft">${genes}</span>
      </div>
      <div class="insp-meta-item">
        <span class="meta-k">${t('inspectorDonor')}</span>
        <span class="meta-v">${donorText}</span>
      </div>
      <div class="insp-meta-item">
        <span class="meta-k">${t('inspectorCamouflage')} (t = ${Math.round(state.tMyr)} Myr)</span>
        <div class="camo-row">
          <div class="camo-track"><span style="width:${camoPct}%"></span></div>
          <strong class="mono">${camoPct}%</strong>
        </div>
      </div>
    </div>

    <div class="insp-section-title">${t('inspectorMetricsHeader')}</div>
    <div class="compare-bars">
      ${renderCompareRow('GC%', a.hostGC, isl.meanGC, 100, '%')}
      ${renderCompareRow('GC3% (3rd pos)', a.hostGC3, isl.meanGC3, 100, '%')}
      ${renderCompareRow('Karlin δ* (×10³)', 24, isl.karlinDelta * 1000, 180, '')}
      ${renderCompareRow('TNF Z-Score', 0.4, Math.max(0, isl.peakTnfZ), 10, '')}
      ${renderCompareRow(t('ttAlienness'), 16, isl.peakAlienness, 100, '')}
    </div>

    <div class="insp-section-title">${t('inspectorDinucHeader')}</div>
    <div class="dinuc-wrap">${dinucHtml}</div>
  `;
}

function renderCompareRow(label, hostVal, islVal, maxVal, unit) {
  const hPct = Math.max(2, Math.min(100, (hostVal / maxVal) * 100));
  const iPct = Math.max(2, Math.min(100, (islVal / maxVal) * 100));
  const fmt = (v) => (unit === '%' ? `${v.toFixed(1)}%` : v >= 20 ? v.toFixed(0) : v.toFixed(2));
  return `
    <div class="cmp-row">
      <div class="cmp-label">${label}</div>
      <div class="cmp-bars-col">
        <div class="cmp-bar-line">
          <span class="cmp-tag host">${t('inspectorHostLabel')}</span>
          <div class="cmp-track"><i class="fill-host" style="width:${hPct.toFixed(1)}%"></i></div>
          <span class="cmp-num mono">${fmt(hostVal)}</span>
        </div>
        <div class="cmp-bar-line">
          <span class="cmp-tag island">${t('inspectorIslandLabel')}</span>
          <div class="cmp-track"><i class="fill-island" style="width:${iPct.toFixed(1)}%"></i></div>
          <span class="cmp-num mono">${fmt(islVal)}</span>
        </div>
      </div>
    </div>
  `;
}

function selectIsland(islandId) {
  state.selectedIslandId = islandId;
  if (radarVis) radarVis.setSelectedIsland(islandId);
  if (profileVis) profileVis.setSelectedIsland(islandId);
  renderIslandsTable();
  renderInspector();
}

// =========================================================================
// TIME-MACHINE ANIMATION (0 -> 200 Myr smooth real-time playback)
// =========================================================================
function toggleTimeAnimation() {
  if (state.isPlaying) {
    stopTimeAnimation();
  } else {
    if (state.tMyr >= 200) {
      state.tMyr = 0;
    }
    state.isPlaying = true;
    state.playLastTs = performance.now();
    if (radarVis) radarVis.setPlayingState(true);
    updatePlayButtonUI();

    const step = (now) => {
      if (!state.isPlaying) return;
      const dt = Math.min(0.08, (now - state.playLastTs) / 1000);
      state.playLastTs = now;

      // Advance ~16 Myr per second (~12.5 seconds for full 0 -> 200 Myr sweep)
      const prevInt = Math.floor(state.tMyr);
      state.tMyr = Math.min(200, state.tMyr + dt * 16.5);
      const nextInt = Math.floor(state.tMyr);

      if (nextInt !== prevInt || state.tMyr >= 200) {
        runAnalysisAtCurrentTime();
      }

      if (state.tMyr >= 200) {
        stopTimeAnimation();
        return;
      }
      state.playRaf = requestAnimationFrame(step);
    };
    state.playRaf = requestAnimationFrame(step);
  }
}

function stopTimeAnimation() {
  state.isPlaying = false;
  if (state.playRaf) {
    cancelAnimationFrame(state.playRaf);
    state.playRaf = null;
  }
  if (radarVis) radarVis.setPlayingState(false);
  updatePlayButtonUI();
}

function resetTimeToZero() {
  stopTimeAnimation();
  state.tMyr = 0;
  runAnalysisAtCurrentTime({ autoSelectStrongest: true });
}

function updatePlayButtonUI() {
  if (!els.tmPlayBtn) return;
  const icon = state.isPlaying ? '❚❚' : '▶';
  const label = state.isPlaying ? t('tmPause') : t('tmPlay');
  els.tmPlayBtn.innerHTML = `<span class="play-icon">${icon}</span><span>${label}</span>`;
  els.tmPlayBtn.classList.toggle('playing', state.isPlaying);
}

// =========================================================================
// PRESET SELECTOR & BILINGUAL TRANSLATION SYNC
// =========================================================================
function populatePresetSelector() {
  const lang = getLang();
  const options = PRESET_SPECS.map((p) => `<option value="${p.id}">${p.name[lang]}</option>`);
  if (state.customRecord) {
    options.push(`<option value="__custom__">[${t('customPresetTag')}] ${state.customRecord.name}</option>`);
  }
  els.presetSelect.innerHTML = options.join('');
  els.presetSelect.value = state.presetId;
}

function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    el.placeholder = t(key);
  });

  // Update TR / EN toggle button active pills
  const lang = getLang();
  els.langToggle.querySelectorAll('[data-lang]').forEach((span) => {
    span.classList.toggle('active', span.dataset.lang === lang);
  });

  populatePresetSelector();
  updatePlayButtonUI();
  if (state.analysis) {
    renderAll();
  }
}

// =========================================================================
// CUSTOM FASTA MODAL
// =========================================================================
function openFastaModal() {
  els.fastaModal.classList.add('open');
  els.fastaModal.setAttribute('aria-hidden', 'false');
  validateFastaInput();
}

function closeFastaModal() {
  els.fastaModal.classList.remove('open');
  els.fastaModal.setAttribute('aria-hidden', 'true');
}

function validateFastaInput() {
  const raw = els.fastaSeqInput.value;
  if (!raw.trim()) {
    els.fastaValidationMsg.textContent = '';
    els.fastaValidationMsg.className = 'validation-msg';
    els.fastaAnalyzeBtn.disabled = true;
    return null;
  }
  const parsed = parseDNA(raw);
  if (parsed.length < 2000) {
    els.fastaValidationMsg.textContent = t('modalErrShort', { n: parsed.length.toLocaleString() });
    els.fastaValidationMsg.className = 'validation-msg error';
    els.fastaAnalyzeBtn.disabled = true;
    return null;
  }
  if (parsed.length > 250000) {
    els.fastaValidationMsg.textContent = t('modalErrLong', { n: parsed.length.toLocaleString() });
    els.fastaValidationMsg.className = 'validation-msg error';
    els.fastaAnalyzeBtn.disabled = true;
    return null;
  }
  els.fastaValidationMsg.textContent = t('modalStatsValid', {
    n: parsed.length.toLocaleString(),
    gc: parsed.gcPct.toFixed(1),
    clean: parsed.strippedCount,
  });
  els.fastaValidationMsg.className = 'validation-msg ok';
  els.fastaAnalyzeBtn.disabled = false;
  return parsed;
}

function submitCustomFasta() {
  const parsed = validateFastaInput();
  if (!parsed) return;
  const userTitle = els.fastaNameInput.value.trim() || parsed.name || 'Custom Genome';

  state.customRecord = {
    id: '__custom__',
    seed: 91337,
    name: userTitle,
    organism: userTitle,
    seq: parsed.seq,
    length: parsed.length,
    description: {
      tr: `Özel yüklenen FASTA dizisi (${parsed.length.toLocaleString()} bp · Toplam GC: %${parsed.gcPct.toFixed(1)}) — hizalamasız TNF + Karlin δ* taraması.`,
      en: `User-uploaded FASTA sequence (${parsed.length.toLocaleString()} bp · Overall GC: ${parsed.gcPct.toFixed(1)}%) — alignment-free TNF + Karlin δ* scan.`,
    },
    islands: [],
  };
  state.presetId = '__custom__';
  populatePresetSelector();
  closeFastaModal();
  rebuildModelAndAnalyze({ resetTime: true });
}

// =========================================================================
// EXPORTS (.csv, .gff3, .json)
// =========================================================================
function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

function exportCsv() {
  const a = state.analysis;
  const rec = getActiveRecord();
  const header = [
    'window_index', 'start_bp', 'end_bp', 'center_bp',
    'gc_pct', 'gc3_pct', 'gc_dev',
    'karlin_delta', 'tnf_cosine_dist', 'tnf_z',
    'composite_z', 'alienness_index', 'is_hgt_island', 'island_id', 'time_myr',
  ].join(',');

  const rows = a.windows.map((w) => [
    w.index + 1,
    w.start + 1,
    w.end,
    w.center,
    w.gc.toFixed(3),
    w.gc3.toFixed(3),
    w.gcDev.toFixed(3),
    w.karlinDelta.toFixed(5),
    w.tnfDist.toFixed(5),
    w.tnfZ.toFixed(3),
    w.compositeZ.toFixed(3),
    w.alienness.toFixed(2),
    w.isAlien ? 'true' : 'false',
    w.islandId || '',
    Math.round(a.tMyr),
  ].join(','));

  const slug = (rec.id || 'genome').replace(/[^a-z0-9_-]/gi, '_');
  downloadFile(`yabancigen_${slug}_t${Math.round(a.tMyr)}Myr_profile.csv`, [header, ...rows].join('\n'), 'text/csv;charset=utf-8');
}

function exportGff3() {
  const a = state.analysis;
  const rec = getActiveRecord();
  const seqId = (rec.id || 'contig_1').replace(/\s+/g, '_');
  const lines = [
    '##gff-version 3',
    `##sequence-region ${seqId} 1 ${a.genomeLength}`,
    `# Generated by YabanciGen (t=${Math.round(a.tMyr)} Myr, window=${a.windowSize} bp, Z>=${a.thresholdZ.toFixed(1)})`,
  ];

  for (const isl of a.islands) {
    const attrs = [
      `ID=${isl.id}`,
      `Class=${isl.islandClass}`,
      `MeanGC=${isl.meanGC.toFixed(2)}`,
      `HostGC=${a.hostGC.toFixed(2)}`,
      `DeltaGC=${isl.gcDelta.toFixed(2)}`,
      `KarlinDelta=${isl.karlinDelta.toFixed(4)}`,
      `PeakAlienness=${isl.peakAlienness.toFixed(2)}`,
      `EstDonorGC=${isl.estDonorGC.toFixed(1)}`,
      `TimeMyr=${Math.round(a.tMyr)}`,
    ].join(';');
    lines.push([
      seqId,
      'YabanciGen',
      'genomic_island',
      isl.start,
      isl.end,
      isl.peakCompositeZ.toFixed(2),
      '+',
      '.',
      attrs,
    ].join('\t'));
  }

  const slug = seqId.replace(/[^a-z0-9_-]/gi, '_');
  downloadFile(`yabancigen_${slug}_t${Math.round(a.tMyr)}Myr_islands.gff3`, lines.join('\n') + '\n', 'text/plain;charset=utf-8');
}

function exportJson() {
  const a = state.analysis;
  const rec = getActiveRecord();
  const hostRhoObj = {};
  for (let d = 0; d < 16; d++) {
    hostRhoObj[DINUC_NAMES[d]] = Number(a.hostRho[d].toFixed(4));
  }

  const report = {
    tool: 'YabanciGen — Comparative Microbial Genomics Studio',
    generatedAt: new Date().toISOString(),
    genome: {
      id: rec.id,
      organism: rec.organism || rec.name,
      lengthBp: a.genomeLength,
    },
    parameters: {
      evolutionaryTimeMyr: Math.round(a.tMyr),
      windowSizeBp: a.windowSize,
      stepSizeBp: a.stepSize,
      compositeZThreshold: a.thresholdZ,
    },
    hostCoreBaseline: {
      gcPct: Number(a.hostGC.toFixed(2)),
      gc3Pct: Number(a.hostGC3.toFixed(2)),
      karlinRhoStar: hostRhoObj,
    },
    summary: {
      detectedIslands: a.summary.islandCount,
      totalForeignBp: a.summary.totalForeignBp,
      foreignPct: Number(a.summary.foreignPct.toFixed(2)),
      peakAliennessIndex: Number(a.summary.peakAlienness.toFixed(2)),
      peakCompositeZ: Number(a.summary.peakCompositeZ.toFixed(3)),
      maxKarlinDelta: Number(a.summary.maxKarlinDelta.toFixed(4)),
      peakTnfZ: Number(a.summary.peakTnfZ.toFixed(3)),
    },
    detectedIslands: a.islands.map((isl) => ({
      id: isl.id,
      predictedClass: isl.islandClass,
      startBp: isl.start,
      endBp: isl.end,
      lengthBp: isl.length,
      meanGcPct: Number(isl.meanGC.toFixed(2)),
      meanGc3Pct: Number(isl.meanGC3.toFixed(2)),
      gcDeltaHost: Number(isl.gcDelta.toFixed(2)),
      karlinDelta: Number(isl.karlinDelta.toFixed(4)),
      peakTnfZ: Number(isl.peakTnfZ.toFixed(2)),
      peakAlienness: Number(isl.peakAlienness.toFixed(2)),
      estimatedDonorGcPct: Number(isl.estDonorGC.toFixed(1)),
      topDeviantDinucleotides: isl.topDinucs.map((d) => ({
        dinucleotide: DINUC_NAMES[d.idx],
        deltaRhoStar: Number(d.diff.toFixed(3)),
      })),
    })),
  };

  const slug = (rec.id || 'genome').replace(/[^a-z0-9_-]/gi, '_');
  downloadFile(`yabancigen_${slug}_t${Math.round(a.tMyr)}Myr_report.json`, JSON.stringify(report, null, 2), 'application/json;charset=utf-8');
}

// =========================================================================
// WIRE EVENTS & INIT
// =========================================================================
function bindEvents() {
  // Preset switching
  els.presetSelect.addEventListener('change', () => {
    state.presetId = els.presetSelect.value;
    rebuildModelAndAnalyze({ resetTime: true });
  });

  // Bilingual Toggle
  els.langToggle.addEventListener('click', () => {
    setLang(getLang() === 'tr' ? 'en' : 'tr');
    applyTranslations();
  });

  // Time-Machine slider & buttons
  els.tmSlider.addEventListener('input', () => {
    stopTimeAnimation();
    state.tMyr = Number(els.tmSlider.value);
    runAnalysisAtCurrentTime();
  });
  els.tmPlayBtn.addEventListener('click', toggleTimeAnimation);
  els.tmResetBtn.addEventListener('click', resetTimeToZero);

  // Window size buttons
  els.winSizeGroup.querySelectorAll('button[data-win]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextWin = Number(btn.dataset.win);
      if (nextWin === state.windowSize) return;
      state.windowSize = nextWin;
      els.winSizeGroup.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b === btn));
      rebuildModelAndAnalyze({ resetTime: false });
    });
  });

  // Detection Z Threshold slider
  els.threshSlider.addEventListener('input', () => {
    state.thresholdZ = Number(els.threshSlider.value);
    els.threshVal.textContent = `Z ≥ ${state.thresholdZ.toFixed(1)}`;
    runAnalysisAtCurrentTime();
  });

  // Export dropdown menu
  els.btnExportToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    els.exportMenu.classList.toggle('open');
  });
  document.addEventListener('click', () => {
    els.exportMenu.classList.remove('open');
  });
  els.exportCsv.addEventListener('click', () => {
    els.exportMenu.classList.remove('open');
    exportCsv();
  });
  els.exportGff.addEventListener('click', () => {
    els.exportMenu.classList.remove('open');
    exportGff3();
  });
  els.exportJson.addEventListener('click', () => {
    els.exportMenu.classList.remove('open');
    exportJson();
  });

  // Custom FASTA modal
  els.btnCustomFasta.addEventListener('click', openFastaModal);
  els.fastaModalClose.addEventListener('click', closeFastaModal);
  els.fastaCancelBtn.addEventListener('click', closeFastaModal);
  els.fastaModal.addEventListener('click', (e) => {
    if (e.target === els.fastaModal) closeFastaModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && els.fastaModal.classList.contains('open')) {
      closeFastaModal();
    }
  });
  els.fastaSeqInput.addEventListener('input', validateFastaInput);
  els.fastaFileBtn.addEventListener('click', () => els.fastaFileInput.click());
  els.fastaFileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      els.fastaSeqInput.value = String(reader.result || '');
      if (!els.fastaNameInput.value.trim()) {
        els.fastaNameInput.value = file.name.replace(/\.[^.]+$/, '');
      }
      validateFastaInput();
    };
    reader.readAsText(file);
  });
  els.fastaSyntheticBtn.addEventListener('click', () => {
    els.fastaSeqInput.value = generateSyntheticTestFasta();
    els.fastaNameInput.value = 'Sentetik Bakteri Kontigi (HGT Test)';
    validateFastaInput();
  });
  els.fastaAnalyzeBtn.addEventListener('click', submitCustomFasta);
}

function init() {
  cacheDom();

  // Initialize synchronized Canvas instruments
  radarVis = new CircularChromosomeRadar(els.radarCanvas, els.radarTooltip, {
    onHover: (idx) => {
      if (profileVis) profileVis.setExternalHover(idx);
    },
    onSelectIsland: (id) => selectIsland(id),
  });

  profileVis = new LinearGenomicProfile(els.profileCanvas, els.profileTooltip, {
    onHover: (idx) => {
      if (radarVis) radarVis.setExternalHover(idx);
    },
    onSelectIsland: (id) => selectIsland(id),
  });

  bindEvents();
  setLang('tr');
  applyTranslations();
  rebuildModelAndAnalyze({ resetTime: true });
}

document.addEventListener('DOMContentLoaded', init);
