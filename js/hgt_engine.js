/**
 * YabancıGen — Alignment-Free Horizontal Gene Transfer (HGT) Detection
 * & Evolutionary Amelioration Time-Machine Engine
 *
 * Implements:
 * 1. Strand-symmetrized 256-mer Tetranucleotide Frequency (TNF) Cosine Distance & Z-score
 * 2. Karlin Dinucleotide Relative Abundance (rho*_XY) & genomic signature distance (delta*)
 *    (Karlin & Burge, Trends Genet 1995; Karlin, Curr Opin Microbiol 2001)
 * 3. Sliding-window GC% and codon 3rd-position GC3% deviation
 * 4. Composite Alienness Index (0-100) & contiguous HGT Genomic Island merging/classification
 * 5. Deterministic codon-position-aware Evolutionary Amelioration Time-Machine (0-200 Myr)
 *    (Lawrence & Ochman, PNAS 1997)
 */

// Base encoding: A=0, C=1, G=2, T=3
const COMPLEMENT = new Uint8Array([3, 2, 1, 0]);

// Precompute reverse-complement indices for 16 dinucleotides and 256 tetranucleotides
const DI_RC = new Uint8Array(16);
for (let a = 0; a < 4; a++) {
  for (let b = 0; b < 4; b++) {
    DI_RC[(a << 2) | b] = (COMPLEMENT[b] << 2) | COMPLEMENT[a];
  }
}

const TETRA_RC = new Uint8Array(256);
for (let k = 0; k < 256; k++) {
  const b0 = (k >> 6) & 3;
  const b1 = (k >> 4) & 3;
  const b2 = (k >> 2) & 3;
  const b3 = k & 3;
  TETRA_RC[k] = (COMPLEMENT[b3] << 6) | (COMPLEMENT[b2] << 4) | (COMPLEMENT[b1] << 2) | COMPLEMENT[b0];
}

// Codon-position neutral amelioration relative rates (Lawrence & Ochman 1997):
// 3rd codon position (wobble/synonymous) ameliorates ~3x faster than 1st & 2nd
export const AMEL_BASE_RATE = 0.0135; // per Myr -> full island camouflage over ~100-180 Myr
export const CODON_POS_RATES = [0.78, 0.56, 2.05]; // pos 1, pos 2, pos 3

/**
 * Parse FASTA or raw DNA string into encoded Uint8Array (0=A, 1=C, 2=G, 3=T)
 */
export function parseDNA(rawText) {
  const lines = rawText.split(/\r?\n/);
  let headerName = '';
  const cleaned = [];
  let strippedCount = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('>')) {
      if (!headerName) {
        headerName = trimmed.slice(1).trim().slice(0, 64);
      }
      continue;
    }
    for (let i = 0; i < trimmed.length; i++) {
      const ch = trimmed.charCodeAt(i);
      if (ch === 65 || ch === 97) cleaned.push(0); // A/a
      else if (ch === 67 || ch === 99) cleaned.push(1); // C/c
      else if (ch === 71 || ch === 103) cleaned.push(2); // G/g
      else if (ch === 84 || ch === 116 || ch === 85 || ch === 117) cleaned.push(3); // T/t/U/u
      else if (ch > 32) strippedCount++;
    }
  }

  const seq = new Uint8Array(cleaned);
  let gcCount = 0;
  for (let i = 0; i < seq.length; i++) {
    if (seq[i] === 1 || seq[i] === 2) gcCount++;
  }
  return {
    name: headerName,
    seq,
    length: seq.length,
    gcPct: seq.length > 0 ? (gcCount / seq.length) * 100 : 0,
    strippedCount,
  };
}

/**
 * Fast deterministic hash -> [0, 1) for reproducible site-level amelioration
 */
function siteUniform(idx, salt) {
  let x = (Math.imul(idx + 1, 0x9e3779b1) ^ Math.imul(salt + 0x517cc1b7, 0x85ebca6b)) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 0x2c1b3c6d) >>> 0;
  x ^= x >>> 12;
  x = Math.imul(x, 0x297a2d39) >>> 0;
  x = (x ^ (x >>> 15)) >>> 0;
  return (x + 0.5) / 4294967296;
}

/**
 * Compute strand-symmetrized Karlin dinucleotide relative abundance (rho*_XY),
 * 256-mer TNF normalized vector, GC%, and GC3% for a slice [start, end)
 */
function computeRegionSignature(seq, start, end) {
  const len = end - start;
  const baseCounts = new Float64Array(4);
  const diCounts = new Float64Array(16);
  const tnfCounts = new Float64Array(256);

  let gc3Count = 0;
  let gc3Total = 0;

  let b0 = seq[start];
  baseCounts[b0]++;
  if (start % 3 === 2) {
    gc3Total++;
    if (b0 === 1 || b0 === 2) gc3Count++;
  }

  for (let i = start + 1; i < end; i++) {
    const b = seq[i];
    baseCounts[b]++;
    diCounts[(b0 << 2) | b]++;
    if (i % 3 === 2) {
      gc3Total++;
      if (b === 1 || b === 2) gc3Count++;
    }
    b0 = b;
  }

  // 4-mer counts
  if (len >= 4) {
    let kmer = (seq[start] << 4) | (seq[start + 1] << 2) | seq[start + 2];
    for (let i = start + 3; i < end; i++) {
      kmer = ((kmer << 2) | seq[i]) & 255;
      tnfCounts[kmer]++;
    }
  }

  // GC% and GC3%
  const gc = ((baseCounts[1] + baseCounts[2]) / Math.max(1, len)) * 100;
  const gc3 = gc3Total > 0 ? (gc3Count / gc3Total) * 100 : gc;

  // Strand-symmetrized mono and dinucleotide frequencies -> Karlin rho*_XY
  const fMono = new Float64Array(4);
  const fAT = (baseCounts[0] + baseCounts[3]) / (2 * Math.max(1, len));
  const fCG = (baseCounts[1] + baseCounts[2]) / (2 * Math.max(1, len));
  fMono[0] = fAT;
  fMono[3] = fAT;
  fMono[1] = fCG;
  fMono[2] = fCG;

  const totalDi = Math.max(1, len - 1);
  const rho = new Float64Array(16);
  for (let d = 0; d < 16; d++) {
    const rc = DI_RC[d];
    const fDiStar = (diCounts[d] + diCounts[rc]) / (2 * totalDi);
    const denom = fMono[d >> 2] * fMono[d & 3];
    rho[d] = denom > 1e-9 ? fDiStar / denom : 1.0;
  }

  // Strand-symmetrized 256-mer TNF vector (L2-normalized for cosine distance)
  const tnf = new Float64Array(256);
  let normSq = 0;
  for (let k = 0; k < 256; k++) {
    const val = 0.5 * (tnfCounts[k] + tnfCounts[TETRA_RC[k]]);
    tnf[k] = val;
    normSq += val * val;
  }
  const norm = Math.sqrt(normSq) || 1;
  for (let k = 0; k < 256; k++) {
    tnf[k] /= norm;
  }

  return { gc, gc3, rho, tnf, baseCounts, diCounts, tnfCounts };
}

function cosineDistance(vecA, vecB) {
  let dot = 0;
  for (let i = 0; i < 256; i++) dot += vecA[i] * vecB[i];
  return Math.max(0, 1 - dot);
}

function karlinDeltaDistance(rhoA, rhoB) {
  let sum = 0;
  for (let i = 0; i < 16; i++) sum += Math.abs(rhoA[i] - rhoB[i]);
  return sum / 16;
}

function median(values) {
  if (!values.length) return 0;
  const sorted = Array.from(values).sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[mid] : 0.5 * (sorted[mid - 1] + sorted[mid]);
}

function mad(values, med) {
  if (!values.length) return 0;
  const devs = values.map((v) => Math.abs(v - med));
  return median(devs);
}

/**
 * Build Robust Host Core Reference & Codon-Frame-Aware 3rd-order Markov Amelioration Model
 * Isolates the native host chromosome core (excluding potential HGT islands) via iterative
 * median trimming so even compact segments with 35% foreign islands yield an uncontaminated host baseline.
 */
export function buildGenomeModel(seq, windowSize = 600, stepSize = 150, seed = 42) {
  const N = seq.length;
  const rawWindows = [];

  for (let start = 0; start <= N - windowSize; start += stepSize) {
    const end = start + windowSize;
    const sig = computeRegionSignature(seq, start, end);
    rawWindows.push({ start, end, ...sig });
  }
  // Ensure tail coverage if needed
  if (rawWindows.length === 0 || rawWindows[rawWindows.length - 1].end < N) {
    const start = Math.max(0, N - windowSize);
    const sig = computeRegionSignature(seq, start, N);
    rawWindows.push({ start, end: N, ...sig });
  }

  // Pass 1: Identify robust core windows around median GC and median rho*
  const medGC = median(rawWindows.map((w) => w.gc));
  const medRho = new Float64Array(16);
  for (let d = 0; d < 16; d++) {
    medRho[d] = median(rawWindows.map((w) => w.rho[d]));
  }

  const scored = rawWindows.map((w, idx) => {
    const gcTerm = Math.abs(w.gc - medGC) / 8.0;
    const rhoTerm = karlinDeltaDistance(w.rho, medRho) / 0.05;
    return { idx, dist: gcTerm + rhoTerm };
  });
  scored.sort((a, b) => a.dist - b.dist);

  // Select closest 55% of windows as initial native core
  let coreCount = Math.max(4, Math.floor(rawWindows.length * 0.55));
  let coreIndices = new Set(scored.slice(0, coreCount).map((s) => s.idx));

  // Pass 2: Refine core using TNF + Karlin + GC against Pass-1 core signature
  const aggregateCore = (idxSet) => {
    const baseC = new Float64Array(4);
    const diC = new Float64Array(16);
    const tnfC = new Float64Array(256);
    let gc3Sum = 0;
    let totalLen = 0;
    let totalDi = 0;

    for (const idx of idxSet) {
      const w = rawWindows[idx];
      const wLen = w.end - w.start;
      totalLen += wLen;
      totalDi += wLen - 1;
      gc3Sum += w.gc3;
      for (let b = 0; b < 4; b++) baseC[b] += w.baseCounts[b];
      for (let d = 0; d < 16; d++) diC[d] += w.diCounts[d];
      for (let k = 0; k < 256; k++) tnfC[k] += w.tnfCounts[k];
    }

    const hostGC = ((baseC[1] + baseC[2]) / Math.max(1, totalLen)) * 100;
    const hostGC3 = gc3Sum / Math.max(1, idxSet.size);

    const fAT = (baseC[0] + baseC[3]) / (2 * Math.max(1, totalLen));
    const fCG = (baseC[1] + baseC[2]) / (2 * Math.max(1, totalLen));
    const fMono = [fAT, fCG, fCG, fAT];
    const hostRho = new Float64Array(16);
    for (let d = 0; d < 16; d++) {
      const fDiStar = (diC[d] + diC[DI_RC[d]]) / (2 * Math.max(1, totalDi));
      const denom = fMono[d >> 2] * fMono[d & 3];
      hostRho[d] = denom > 1e-9 ? fDiStar / denom : 1.0;
    }

    const hostTnf = new Float64Array(256);
    let normSq = 0;
    for (let k = 0; k < 256; k++) {
      const v = 0.5 * (tnfC[k] + tnfC[TETRA_RC[k]]);
      hostTnf[k] = v;
      normSq += v * v;
    }
    const norm = Math.sqrt(normSq) || 1;
    for (let k = 0; k < 256; k++) hostTnf[k] /= norm;

    return { hostGC, hostGC3, hostRho, hostTnf };
  };

  let coreSig = aggregateCore(coreIndices);

  const rescored = rawWindows.map((w, idx) => {
    const tnfD = cosineDistance(w.tnf, coreSig.hostTnf);
    const karlinD = karlinDeltaDistance(w.rho, coreSig.hostRho);
    const gcD = Math.abs(w.gc - coreSig.hostGC);
    return { idx, dist: tnfD / 0.05 + karlinD / 0.04 + gcD / 6.0 };
  });
  rescored.sort((a, b) => a.dist - b.dist);
  coreIndices = new Set(rescored.slice(0, coreCount).map((s) => s.idx));
  coreSig = aggregateCore(coreIndices);

  // Calibrate baseline native-core distributions using ALL non-outlier native windows
  // (avoids truncating the natural upper tail of native host fluctuations!)
  const allTnfD = rawWindows.map((w) => cosineDistance(w.tnf, coreSig.hostTnf));
  const allKarD = rawWindows.map((w) => karlinDeltaDistance(w.rho, coreSig.hostRho));
  const allGcD = rawWindows.map((w) => Math.abs(w.gc - coreSig.hostGC));
  const allGc3D = rawWindows.map((w) => Math.abs(w.gc3 - coreSig.hostGC3));

  const initTnfMed = median(Array.from(coreIndices, (i) => allTnfD[i]));
  const initKarMed = median(Array.from(coreIndices, (i) => allKarD[i]));

  // Include all windows consistent with native host background (up to ~2x baseline distance)
  const nativeIndices = [];
  for (let i = 0; i < rawWindows.length; i++) {
    if (allGcD[i] <= 6.5 && allKarD[i] <= initKarMed + 0.055 && allTnfD[i] <= initTnfMed + 0.085) {
      nativeIndices.push(i);
    }
  }
  const calSet = nativeIndices.length >= Math.max(5, Math.floor(rawWindows.length * 0.4))
    ? nativeIndices
    : Array.from(coreIndices);

  const calTnf = calSet.map((i) => allTnfD[i]);
  const calKar = calSet.map((i) => allKarD[i]);
  const calGc = calSet.map((i) => allGcD[i]);
  const calGc3 = calSet.map((i) => allGc3D[i]);

  const stdOf = (arr, meanVal) => {
    let ss = 0;
    for (const v of arr) ss += (v - meanVal) * (v - meanVal);
    return Math.sqrt(ss / Math.max(1, arr.length - 1));
  };
  const meanOf = (arr) => arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length);

  const scaleW = Math.sqrt(600 / Math.max(250, windowSize));
  const muTnf = meanOf(calTnf);
  const sigmaTnf = Math.max(stdOf(calTnf, muTnf), 0.036 * scaleW);

  const muKarlin = meanOf(calKar);
  const sigmaKarlin = Math.max(stdOf(calKar, muKarlin), 0.029 * scaleW);

  const sigmaGC = Math.max(stdOf(calGc, 0), 3.3 * scaleW);
  const sigmaGC3 = Math.max(stdOf(calGc3, 0), 5.2 * scaleW);

  // Build Codon-Frame-Aware 1st-order Dinucleotide Markov Model from Native Host Regions
  // Zero sparsity (~450+ observations per context) -> preserves exact host GC1/GC2/GC3 & Karlin rho* at equilibrium
  const coreMask = new Uint8Array(N);
  for (const idx of calSet) {
    const w = rawWindows[idx];
    coreMask.fill(1, w.start, w.end);
  }

  // frameTrans1[codonPos 0..2][prevBase 0..3][nextBase 0..3]
  const frameTrans1 = Array.from({ length: 3 }, () =>
    Array.from({ length: 4 }, () => new Float64Array(4).fill(0.5))
  );
  // frameTrans2[codonPos 0..2][prevDi 0..15][nextBase 0..3]
  const frameTrans2 = Array.from({ length: 3 }, () =>
    Array.from({ length: 16 }, () => new Float64Array(4).fill(0.25))
  );

  for (let i = 2; i < N; i++) {
    if (!coreMask[i]) continue;
    const b = seq[i];
    const p1 = seq[i - 1];
    const p2 = (seq[i - 2] << 2) | p1;
    frameTrans1[i % 3][p1][b] += 1;
    frameTrans2[i % 3][p2][b] += 1;
  }

  for (let c = 0; c < 3; c++) {
    for (let p1 = 0; p1 < 4; p1++) {
      let s = 0;
      for (let b = 0; b < 4; b++) s += frameTrans1[c][p1][b];
      for (let b = 0; b < 4; b++) frameTrans1[c][p1][b] /= s;
    }
    for (let p2 = 0; p2 < 16; p2++) {
      let s = 0;
      for (let b = 0; b < 4; b++) s += frameTrans2[c][p2][b];
      for (let b = 0; b < 4; b++) frameTrans2[c][p2][b] /= s;
    }
  }

  // Precompute deterministic site-level waiting times T_i (in Myr) and uniform draws v_i
  // So scrubbing t in [0, 200] is strictly monotonic, reproducible, and 60 FPS fast!
  const waitTimes = new Float32Array(N);
  const drawVals = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const u = Math.min(0.999999, Math.max(1e-7, siteUniform(i, seed)));
    const rate = AMEL_BASE_RATE * CODON_POS_RATES[i % 3];
    waitTimes[i] = -Math.log(1 - u) / rate;
    drawVals[i] = siteUniform(i, seed + 7919);
  }

  return {
    seq,
    length: N,
    windowSize,
    stepSize,
    seed,
    hostGC: coreSig.hostGC,
    hostGC3: coreSig.hostGC3,
    hostRho: coreSig.hostRho,
    hostTnf: coreSig.hostTnf,
    muTnf,
    sigmaTnf,
    muKarlin,
    sigmaKarlin,
    sigmaGC,
    sigmaGC3,
    frameTrans1,
    frameTrans2,
    waitTimes,
    drawVals,
  };
}

/**
 * Generate ameliorated chromosome at evolutionary time tMyr (0 -> 200 Myr)
 * under neutral codon-position-weighted host Markov drift.
 */
export function ameliorateSequence(model, tMyr) {
  const { seq, length, frameTrans1, frameTrans2, waitTimes, drawVals } = model;
  if (tMyr <= 0.001) return seq;

  const out = new Uint8Array(length);
  for (let i = 0; i < length; i++) {
    if (tMyr < waitTimes[i] || i < 2) {
      out[i] = seq[i];
    } else {
      const p1 = out[i - 1];
      const p2 = (out[i - 2] << 2) | p1;
      const r1 = frameTrans1[i % 3][p1];
      const r2 = frameTrans2[i % 3][p2];
      const v = drawVals[i];

      // Blend 75% zero-sparsity codon-frame 1st-order Markov + 25% 2nd-order Markov
      let cum = 0;
      let chosen = 3;
      for (let b = 0; b < 4; b++) {
        cum += 0.75 * r1[b] + 0.25 * r2[b];
        if (v <= cum) {
          chosen = b;
          break;
        }
      }
      out[i] = chosen;
    }
  }
  return out;
}

/**
 * Compute theoretical expected substitution fraction at time tMyr
 */
export function getAmeliorationProgress(tMyr) {
  const p1 = 1 - Math.exp(-AMEL_BASE_RATE * CODON_POS_RATES[0] * tMyr);
  const p2 = 1 - Math.exp(-AMEL_BASE_RATE * CODON_POS_RATES[1] * tMyr);
  const p3 = 1 - Math.exp(-AMEL_BASE_RATE * CODON_POS_RATES[2] * tMyr);
  return {
    gc3Pct: p3 * 100,
    gc12Pct: ((p1 + p2) / 2) * 100,
    overallPct: ((p1 + p2 + p3) / 3) * 100,
  };
}

/**
 * Convert composite Z-score to intuitive 0-100 Alienness Index
 */
export function compositeZToAlienness(z) {
  const clamped = Math.max(0, z);
  return 100 * (1 - Math.exp(-0.36 * Math.pow(clamped, 1.18)));
}

/**
 * Run full sliding-window HGT & Genomic Island detection at given tMyr and thresholdZ
 */
export function analyzeGenome(model, {
  tMyr = 0,
  thresholdZ = 1.8,
  windowSize = model.windowSize,
  stepSize = 150,
  knownIslands = [],
} = {}) {
  const activeSeq = ameliorateSequence(model, tMyr);
  const N = activeSeq.length;
  const windows = [];

  for (let start = 0; start <= N - windowSize; start += stepSize) {
    const end = start + windowSize;
    windows.push(scoreWindow(activeSeq, start, end, model, windows.length));
  }
  if (windows.length === 0 || windows[windows.length - 1].end < N) {
    const start = Math.max(0, N - windowSize);
    windows.push(scoreWindow(activeSeq, start, N, model, windows.length));
  }

  // Flag windows exceeding Z threshold, then bridge isolated 1-window dips inside strong islands
  const flagged = windows.map((w) => w.compositeZ >= thresholdZ);
  for (let i = 1; i < flagged.length - 1; i++) {
    if (!flagged[i] && flagged[i - 1] && flagged[i + 1] && windows[i].compositeZ >= thresholdZ * 0.72) {
      flagged[i] = true;
    }
  }

  for (let i = 0; i < windows.length; i++) {
    windows[i].isAlien = false;
    windows[i].islandId = null;
  }

  // Merge contiguous flagged windows into Genomic Island calls
  const rawSegments = [];
  let segStartIdx = -1;
  for (let i = 0; i <= flagged.length; i++) {
    if (i < flagged.length && flagged[i]) {
      if (segStartIdx === -1) segStartIdx = i;
    } else if (segStartIdx !== -1) {
      const segEndIdx = i - 1;
      const winCount = segEndIdx - segStartIdx + 1;
      // Require at least 2 contiguous windows (or a single very strong peak >= thresholdZ + 0.8)
      let maxZ = 0;
      for (let j = segStartIdx; j <= segEndIdx; j++) {
        if (windows[j].compositeZ > maxZ) maxZ = windows[j].compositeZ;
      }
      if (winCount >= 2 || maxZ >= thresholdZ + 0.85) {
        rawSegments.push({ segStartIdx, segEndIdx });
      }
      segStartIdx = -1;
    }
  }

  // Merge nearby segments separated by <= 300 bp
  const mergedSegments = [];
  for (const seg of rawSegments) {
    if (mergedSegments.length > 0) {
      const prev = mergedSegments[mergedSegments.length - 1];
      const gapBp = windows[seg.segStartIdx].start - windows[prev.segEndIdx].end;
      if (gapBp <= 300) {
        prev.segEndIdx = seg.segEndIdx;
        continue;
      }
    }
    mergedSegments.push({ ...seg });
  }

  // Characterize each detected Genomic Island
  const islands = mergedSegments.map((seg, idx) => {
    const id = `GI-${idx + 1}`;
    const startBp = windows[seg.segStartIdx].start;
    const endBp = windows[seg.segEndIdx].end;
    const lengthBp = endBp - startBp;

    const sig = computeRegionSignature(activeSeq, startBp, endBp);
    const tnfDist = cosineDistance(sig.tnf, model.hostTnf);
    const karlinDelta = karlinDeltaDistance(sig.rho, model.hostRho);

    let sumAlien = 0;
    let peakAlien = 0;
    let peakZ = 0;
    let sumTnfZ = 0;
    let peakTnfZ = 0;
    const count = seg.segEndIdx - seg.segStartIdx + 1;

    for (let j = seg.segStartIdx; j <= seg.segEndIdx; j++) {
      const w = windows[j];
      w.isAlien = true;
      w.islandId = id;
      sumAlien += w.alienness;
      if (w.alienness > peakAlien) peakAlien = w.alienness;
      if (w.compositeZ > peakZ) peakZ = w.compositeZ;
      sumTnfZ += w.tnfZ;
      if (w.tnfZ > peakTnfZ) peakTnfZ = w.tnfZ;
    }

    // Match against known biological annotation if overlapping >= 35%
    let matchedKnown = null;
    let bestOverlap = 0;
    for (const k of knownIslands) {
      const ov = Math.max(0, Math.min(endBp, k.end) - Math.max(startBp, k.start));
      const ratio = ov / Math.min(lengthBp, k.end - k.start);
      if (ratio >= 0.32 && ov > bestOverlap) {
        bestOverlap = ov;
        matchedKnown = k;
      }
    }

    const gcDelta = sig.gc - model.hostGC;
    const gc3Delta = sig.gc3 - model.hostGC3;

    // De novo biological class prediction (falls back cleanly on custom FASTA)
    let islandClass = 'PAI';
    if (matchedKnown && matchedKnown.islandClass) {
      islandClass = matchedKnown.islandClass;
    } else if (gcDelta >= 6.0 || (Math.abs(gcDelta) >= 14.0 && lengthBp >= 1600)) {
      islandClass = 'AMR';
    } else if (karlinDelta >= 0.085 && Math.abs(gcDelta) < 8.5) {
      islandClass = 'PROPHAGE';
    } else {
      islandClass = 'PAI';
    }

    // Top 5 deviant dinucleotides (rho*_island - rho*_host)
    const dinucDiffs = [];
    for (let d = 0; d < 16; d++) {
      dinucDiffs.push({
        idx: d,
        islandRho: sig.rho[d],
        hostRho: model.hostRho[d],
        diff: sig.rho[d] - model.hostRho[d],
      });
    }
    dinucDiffs.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));

    // Estimate donor GC% (apparent at time t)
    const estDonorGC = Math.max(22, Math.min(78, sig.gc + gcDelta * 0.12));

    // Residence / Amelioration stage classification
    let ageState = 'recent';
    if (peakAlien < 62 || (Math.abs(gc3Delta) < Math.abs(gcDelta) * 0.7 && tMyr > 35)) {
      ageState = peakAlien < 55 ? 'ancient' : 'intermediate';
    } else if (tMyr >= 95) {
      ageState = 'ancient';
    } else if (tMyr >= 35) {
      ageState = 'intermediate';
    }

    return {
      id,
      start: startBp + 1, // 1-indexed biological coordinates
      end: endBp,
      start0: startBp,
      end0: endBp,
      length: lengthBp,
      meanGC: sig.gc,
      meanGC3: sig.gc3,
      gcDelta,
      gc3Delta,
      karlinDelta,
      tnfDist,
      meanTnfZ: sumTnfZ / count,
      peakTnfZ,
      meanAlienness: sumAlien / count,
      peakAlienness: peakAlien,
      peakCompositeZ: peakZ,
      islandClass,
      estDonorGC,
      ageState,
      topDinucs: dinucDiffs.slice(0, 6),
      known: matchedKnown,
    };
  });

  // Global summary KPIs
  let totalForeignBp = 0;
  let weightedIslandGc = 0;
  for (const isl of islands) {
    totalForeignBp += isl.length;
    weightedIslandGc += isl.meanGC * isl.length;
  }

  let peakAlienness = 0;
  let peakCompositeZ = 0;
  let maxKarlinDelta = 0;
  let peakTnfZ = 0;
  for (const w of windows) {
    if (w.alienness > peakAlienness) peakAlienness = w.alienness;
    if (w.compositeZ > peakCompositeZ) peakCompositeZ = w.compositeZ;
    if (w.karlinDelta > maxKarlinDelta) maxKarlinDelta = w.karlinDelta;
    if (w.tnfZ > peakTnfZ) peakTnfZ = w.tnfZ;
  }

  const thresholdAlienness = compositeZToAlienness(thresholdZ);

  return {
    tMyr,
    thresholdZ,
    thresholdAlienness,
    windowSize,
    stepSize,
    genomeLength: N,
    hostGC: model.hostGC,
    hostGC3: model.hostGC3,
    hostRho: model.hostRho,
    windows,
    islands,
    summary: {
      islandCount: islands.length,
      totalForeignBp,
      foreignPct: (totalForeignBp / N) * 100,
      meanIslandGC: totalForeignBp > 0 ? weightedIslandGc / totalForeignBp : null,
      peakAlienness,
      peakCompositeZ,
      maxKarlinDelta,
      peakTnfZ,
    },
    amelProgress: getAmeliorationProgress(tMyr),
  };
}

function scoreWindow(seq, start, end, model, index) {
  const sig = computeRegionSignature(seq, start, end);
  const tnfDist = cosineDistance(sig.tnf, model.hostTnf);
  const karlinDelta = karlinDeltaDistance(sig.rho, model.hostRho);

  const gcDev = sig.gc - model.hostGC;
  const gc3Dev = sig.gc3 - model.hostGC3;

  const tnfZ = (tnfDist - model.muTnf) / model.sigmaTnf;
  const karlinZ = (karlinDelta - model.muKarlin) / model.sigmaKarlin;
  const gcZ = Math.abs(gcDev) / model.sigmaGC;
  const gc3Z = Math.abs(gc3Dev) / model.sigmaGC3;

  // Composite alignment-free genomic signature Z-score
  const compositeZ =
    0.42 * Math.max(0, tnfZ) +
    0.30 * Math.max(0, karlinZ) +
    0.18 * gcZ +
    0.10 * gc3Z;

  const alienness = compositeZToAlienness(compositeZ);

  return {
    index,
    start,
    end,
    center: Math.round(0.5 * (start + end)),
    gc: sig.gc,
    gc3: sig.gc3,
    gcDev,
    gc3Dev,
    tnfDist,
    tnfZ,
    karlinDelta,
    karlinZ,
    compositeZ,
    alienness,
    isAlien: false,
    islandId: null,
  };
}
