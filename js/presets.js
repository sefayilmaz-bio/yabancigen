/**
 * YabancıGen — 5 Curated Bacterial Chromosome Segments
 * Deterministically synthesized from authentic microbial host/island codon-position GC,
 * dinucleotide odds (Karlin rho*), and tetranucleotide signature models.
 */

// Mulberry32 deterministic PRNG
function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Build a strand-symmetric 4x4 dinucleotide bias weight matrix from named bias parameters.
 * Indices: 0=A, 1=C, 2=G, 3=T
 */
function makeDiWeights({
  cg = 1.0,
  gc = 1.0,
  ta = 1.0,
  at = 1.0,
  aa = 1.0, // AA & TT
  cc = 1.0, // CC & GG
  ac = 1.0, // AC & GT
  ca = 1.0, // CA & TG
  ag = 1.0, // AG & CT
  ga = 1.0, // GA & TC
} = {}) {
  return [
    [aa, ac, ag, at], // A -> A,C,G,T
    [ca, cc, cg, ag], // C -> A,C,G,T (CT is rc of AG)
    [ga, gc, cc, ac], // G -> A,C,G,T (GG=cc, GT=ac)
    [ta, ga, ca, aa], // T -> A,C,G,T (TC=ga, TG=ca, TT=aa)
  ];
}

/**
 * Generate a realistic coding-structured DNA region of length `len`
 * with codon-position GC profile, dinucleotide signature, and motif enrichment/avoidance.
 */
function synthesizeRegion(len, profile, rng, startOffset = 0) {
  const { gcPos, diWeights, motifBias = {} } = profile;
  const out = new Uint8Array(len);

  for (let i = 0; i < len; i++) {
    const cPos = (startOffset + i) % 3;
    const gcTarget = gcPos[cPos];
    const pC = gcTarget * 0.5;
    const pG = gcTarget * 0.5;
    const pA = (1 - gcTarget) * 0.5;
    const pT = (1 - gcTarget) * 0.5;
    const weights = [pA, pC, pG, pT];

    if (i >= 1) {
      const prev = out[i - 1];
      const diRow = diWeights[prev];
      for (let b = 0; b < 4; b++) {
        weights[b] *= diRow[b];
      }
    }

    // Apply characteristic 4-mer motif enrichment/avoidance (e.g., E. coli CTAG avoidance)
    if (i >= 3) {
      const prefix = (out[i - 3] << 4) | (out[i - 2] << 2) | out[i - 1];
      for (let b = 0; b < 4; b++) {
        const kmer = (prefix << 2) | b;
        if (motifBias[kmer] !== undefined) {
          weights[b] *= motifBias[kmer];
        }
      }
    }

    let sum = weights[0] + weights[1] + weights[2] + weights[3];
    const r = rng() * sum;
    let cum = 0;
    let chosen = 3;
    for (let b = 0; b < 4; b++) {
      cum += weights[b];
      if (r <= cum) {
        chosen = b;
        break;
      }
    }
    out[i] = chosen;
  }
  return out;
}

// Helper to convert 4-letter DNA string to 0..255 index
function k4(str) {
  const m = { A: 0, C: 1, G: 2, T: 3 };
  return (m[str[0]] << 6) | (m[str[1]] << 4) | (m[str[2]] << 2) | m[str[3]];
}

/**
 * Assemble a complete bacterial chromosome segment with embedded HGT genomic islands
 */
function buildChromosomeSegment(spec) {
  const rng = createRng(spec.seed);
  const seq = synthesizeRegion(spec.length, spec.hostProfile, rng, 0);

  for (const isl of spec.islands) {
    const islRng = createRng(spec.seed + isl.start * 13 + 97);
    const islSeq = synthesizeRegion(isl.end - isl.start, isl.seqProfile, islRng, isl.start);
    seq.set(islSeq, isl.start);
  }
  return seq;
}

export const PRESET_SPECS = [
  {
    id: 'ecoli_lee',
    seed: 104729,
    length: 11400,
    organism: 'Escherichia coli O157:H7 (Sakai)',
    name: {
      tr: 'E. coli O157:H7 — LEE Patojenite Adası',
      en: 'E. coli O157:H7 — LEE Pathogenicity Island',
    },
    shortLabel: {
      tr: 'E. coli O157:H7 (LEE + Stx2 Profaj)',
      en: 'E. coli O157:H7 (LEE + Stx2 Prophage)',
    },
    description: {
      tr: 'Enterohemorajik E. coli kromozomunda (~%51 GC) tRNA-selC lokusuna yerleşmiş AT-zengin LEE patojenite adası (~%37 GC) ve BP-933W Shiga toksin profajı.',
      en: 'Enterohemorrhagic E. coli chromosome (~51% GC) carrying the AT-rich LEE pathogenicity island (~37% GC) inserted at tRNA-selC plus the BP-933W Shiga toxin prophage.',
    },
    hostProfile: {
      gcPos: [0.53, 0.41, 0.52],
      diWeights: makeDiWeights({ cg: 1.14, gc: 1.20, ta: 0.78, cc: 0.94, ca: 1.06, aa: 1.02 }),
      motifBias: {
        [k4('CTAG')]: 0.22,
        [k4('CTGG')]: 1.45,
        [k4('CCAG')]: 1.45,
        [k4('GCGC')]: 1.30,
      },
    },
    islands: [
      {
        start: 2400,
        end: 5100,
        islandClass: 'PAI',
        title: {
          tr: 'LEE Patojenite Adası (Tip III Salgı Sistemi)',
          en: 'LEE Pathogenicity Island (Type III Secretion)',
        },
        locus: {
          tr: 'tRNA-selC insersiyon bölgesi (35 kb LEE çekirdek örneği)',
          en: 'tRNA-selC insertion locus (representative LEE core)',
        },
        genes: {
          tr: 'eae (intimin), tir, espA/B/D, escN (T3SS şırıngası)',
          en: 'eae (intimin), tir, espA/B/D, escN (T3SS needle)',
        },
        donorNote: {
          tr: 'AT-zengin enterik dışı / plazmid kökenli donör (~%37 GC)',
          en: 'AT-rich non-enteric / plasmid-borne donor (~37% GC)',
        },
        seqProfile: {
          gcPos: [0.44, 0.40, 0.30],
          diWeights: makeDiWeights({ cg: 0.72, gc: 0.82, ta: 1.24, aa: 1.20, at: 1.12, cc: 0.88 }),
          motifBias: {
            [k4('AATT')]: 1.45,
            [k4('TATA')]: 1.40,
            [k4('AAAA')]: 1.35,
            [k4('TTTT')]: 1.35,
          },
        },
      },
      {
        start: 7800,
        end: 9450,
        islandClass: 'PROPHAGE',
        title: {
          tr: 'BP-933W Shiga Toksin Profajı (Stx2)',
          en: 'BP-933W Shiga Toxin Prophage (Stx2)',
        },
        locus: {
          tr: 'wrbA profaj entegrasyon noktası (λ-benzeri faj)',
          en: 'wrbA prophage attachment site (lambdoid phage)',
        },
        genes: {
          tr: 'stx2A, stx2B (Shiga toksini), int, cI represör',
          en: 'stx2A, stx2B (Shiga toxin), int, cI repressor',
        },
        donorNote: {
          tr: 'Lambdoid bakteriyofaj genomik imzası (CpG baskılanmış, TpA yüksek)',
          en: 'Lambdoid bacteriophage signature (CpG-depleted, TpA-elevated)',
        },
        seqProfile: {
          gcPos: [0.47, 0.43, 0.39],
          diWeights: makeDiWeights({ cg: 0.58, gc: 0.76, ta: 1.38, ac: 1.24, ca: 0.80, ag: 1.20 }),
          motifBias: {
            [k4('CTAG')]: 1.60,
            [k4('ATAT')]: 1.45,
            [k4('TATA')]: 1.45,
            [k4('GATC')]: 0.45,
          },
        },
      },
    ],
  },

  {
    id: 'mrsa_sccmec',
    seed: 209317,
    length: 10800,
    organism: 'Staphylococcus aureus USA300 (MRSA)',
    name: {
      tr: 'S. aureus MRSA — SCCmec Antibiyotik Direnç Adası',
      en: 'S. aureus MRSA — SCCmec Antibiotic Resistance Island',
    },
    shortLabel: {
      tr: 'S. aureus MRSA (SCCmec IV + SaPI1)',
      en: 'S. aureus MRSA (SCCmec IV + SaPI1)',
    },
    description: {
      tr: 'AT-zengin S. aureus çekirdeğinde (~%33 GC) orfX lokusuna entegre olmuş daha yüksek GC oranlı (%45) SCCmec metisilin direnç kaseti ve SaPI1 adası.',
      en: 'AT-rich S. aureus chromosome (~33% GC) harboring the elevated-GC (~45%) SCCmec methicillin resistance cassette integrated at orfX plus the SaPI1 island.',
    },
    hostProfile: {
      gcPos: [0.43, 0.35, 0.25],
      diWeights: makeDiWeights({ aa: 1.15, at: 1.10, ta: 0.90, cg: 0.78, gc: 0.88, ca: 1.08 }),
      motifBias: {
        [k4('AAAT')]: 1.35,
        [k4('ATTT')]: 1.35,
        [k4('CGCC')]: 0.45,
        [k4('GGCG')]: 0.45,
      },
    },
    islands: [
      {
        start: 3000,
        end: 5550,
        islandClass: 'AMR',
        title: {
          tr: 'SCCmec Tip IV Metisilin Direnç Kaseti',
          en: 'SCCmec Type IV Methicillin Resistance Cassette',
        },
        locus: {
          tr: 'orfX (rlmH) 3′ ucu attB rekombinasyon bölgesi',
          en: 'orfX (rlmH) 3′ end attB recombination site',
        },
        genes: {
          tr: 'mecA (PBP2a), mecR1, ΔmecI, ccrA2/ccrB2 rekombinaz',
          en: 'mecA (PBP2a), mecR1, ΔmecI, ccrA2/ccrB2 recombinase',
        },
        donorNote: {
          tr: 'Koagülaz-negatif Staphylococcus (S. fleurettii / S. sciuri) donör kaseti (~%45 GC)',
          en: 'Coagulase-negative Staphylococcus (S. fleurettii) donor cassette (~45% GC)',
        },
        seqProfile: {
          gcPos: [0.47, 0.39, 0.44],
          diWeights: makeDiWeights({ cg: 1.24, gc: 1.28, cc: 1.14, ta: 0.70, aa: 0.86 }),
          motifBias: {
            [k4('GCGC')]: 1.50,
            [k4('CCGG')]: 1.45,
            [k4('CGCG')]: 1.40,
          },
        },
      },
      {
        start: 7800,
        end: 9150,
        islandClass: 'PAI',
        title: {
          tr: 'SaPI1 Patojenite Adası (Süperantijen)',
          en: 'SaPI1 Pathogenicity Island (Superantigen)',
        },
        locus: {
          tr: 'tyrB yakını faj-yardımlı mobil ada insersiyonu',
          en: 'Phage-inducible chromosomal island near tyrB',
        },
        genes: {
          tr: 'tst (TSST-1 toksini), sek, seq, int, str',
          en: 'tst (TSST-1 toxin), sek, seq, int, str',
        },
        donorNote: {
          tr: 'Yardımcı fajla taşınan mobil kromozomal ada (PICI, ~%42 GC)',
          en: 'Helper-phage mobilized chromosomal island (PICI, ~42% GC)',
        },
        seqProfile: {
          gcPos: [0.45, 0.40, 0.40],
          diWeights: makeDiWeights({ cg: 1.22, ta: 1.26, ac: 1.24, aa: 0.78, ga: 1.18 }),
          motifBias: {
            [k4('GTAC')]: 1.55,
            [k4('ACGT')]: 1.50,
            [k4('TGCA')]: 1.45,
          },
        },
      },
    ],
  },

  {
    id: 'salmonella_spi1',
    seed: 314159,
    length: 12000,
    organism: 'Salmonella enterica ser. Typhimurium LT2',
    name: {
      tr: 'Salmonella enterica — SPI-1 İnvazyon Adası',
      en: 'Salmonella enterica — SPI-1 Invasion Island',
    },
    shortLabel: {
      tr: 'S. enterica (SPI-1 + SPI-2 Adaları)',
      en: 'S. enterica (SPI-1 + SPI-2 Islands)',
    },
    description: {
      tr: 'Salmonella çekirdek genomunda (~%52 GC) epitel hücre invazyonunu sağlayan AT-zengin SPI-1 (~%40 GC) ve makrofaj içi yaşamı yöneten SPI-2 (~%42 GC) adaları.',
      en: 'Salmonella core chromosome (~52% GC) containing AT-rich SPI-1 (~40% GC) driving epithelial invasion and SPI-2 (~42% GC) enabling intracellular survival.',
    },
    hostProfile: {
      gcPos: [0.54, 0.41, 0.55],
      diWeights: makeDiWeights({ cg: 1.16, gc: 1.22, ta: 0.74, ca: 1.06, cc: 0.96 }),
      motifBias: {
        [k4('CTAG')]: 0.24,
        [k4('CGCG')]: 1.40,
        [k4('CTGG')]: 1.45,
        [k4('CCAG')]: 1.45,
      },
    },
    islands: [
      {
        start: 1950,
        end: 4500,
        islandClass: 'PAI',
        title: {
          tr: 'SPI-1 Epitel İnvazyon Adası (T3SS-1)',
          en: 'SPI-1 Epithelial Invasion Island (T3SS-1)',
        },
        locus: {
          tr: 'fhlA – mutS arası antik yatay transfer lokusu',
          en: 'fhlA – mutS chromosomal insertion locus',
        },
        genes: {
          tr: 'invA, hilA, sipA/B/C, prgH, spaP (T3SS-1)',
          en: 'invA, hilA, sipA/B/C, prgH, spaP (T3SS-1)',
        },
        donorNote: {
          tr: 'Düşük GC enterik olmayan donör (~%40 GC · Salmonella soy ayrımı)',
          en: 'Low-GC non-enteric donor (~40% GC · Salmonella speciation event)',
        },
        seqProfile: {
          gcPos: [0.46, 0.41, 0.34],
          diWeights: makeDiWeights({ cg: 0.72, gc: 0.82, ta: 1.24, aa: 1.20, at: 1.12 }),
          motifBias: {
            [k4('TATA')]: 1.45,
            [k4('AATT')]: 1.40,
            [k4('TTAA')]: 1.40,
          },
        },
      },
      {
        start: 7650,
        end: 9750,
        islandClass: 'PAI',
        title: {
          tr: 'SPI-2 İntraselüler Yaşam Adası (T3SS-2)',
          en: 'SPI-2 Intracellular Survival Island (T3SS-2)',
        },
        locus: {
          tr: 'tRNA-Val (valV) insersiyon bölgesi',
          en: 'tRNA-Val (valV) insertion site',
        },
        genes: {
          tr: 'ssaV, ssrA/ssrB iki-bileşenli düzenleyici, sseB/C/D',
          en: 'ssaV, ssrA/ssrB two-component regulator, sseB/C/D',
        },
        donorNote: {
          tr: 'Bağımsız ikinci yatay transfer olayı (~%42 GC · belirgin dinükleotid sapması)',
          en: 'Independent second HGT acquisition (~42% GC · distinct dinucleotide bias)',
        },
        seqProfile: {
          gcPos: [0.47, 0.42, 0.36],
          diWeights: makeDiWeights({ cg: 0.64, gc: 0.80, ta: 1.32, ag: 1.22, ac: 1.18 }),
          motifBias: {
            [k4('ATAT')]: 1.50,
            [k4('CTAG')]: 1.45,
            [k4('AAAA')]: 1.35,
          },
        },
      },
    ],
  },

  {
    id: 'vibrio_ctx',
    seed: 482711,
    length: 11100,
    organism: 'Vibrio cholerae O1 El Tor (N16961)',
    name: {
      tr: 'Vibrio cholerae — CTXφ Profaj Entegrasyonu',
      en: 'Vibrio cholerae — CTXφ Prophage Integration',
    },
    shortLabel: {
      tr: 'V. cholerae (CTXφ Profaj + VPI-1)',
      en: 'V. cholerae (CTXφ Prophage + VPI-1)',
    },
    description: {
      tr: 'Vibrio cholerae Kromozom I (~%47.5 GC) üzerinde dif bölgesine yerleşen CTXφ filamentöz kolera toksini profajı ve AT-zengin VPI-1 pilus patojenite adası.',
      en: 'Vibrio cholerae Chr I (~47.5% GC) hosting the filamentous CTXφ cholera toxin prophage at the dif locus and the AT-rich VPI-1 toxin-coregulated pilus island.',
    },
    hostProfile: {
      gcPos: [0.51, 0.40, 0.47],
      diWeights: makeDiWeights({ cg: 1.12, gc: 1.18, ta: 0.82, ca: 1.08, ga: 1.05 }),
      motifBias: {
        [k4('GCGC')]: 1.35,
        [k4('TGCA')]: 1.35,
        [k4('CTAG')]: 0.30,
      },
    },
    islands: [
      {
        start: 2700,
        end: 4650,
        islandClass: 'PROPHAGE',
        title: {
          tr: 'CTXφ Filamentöz Profaj (Kolera Toksini)',
          en: 'CTXφ Filamentous Prophage (Cholera Toxin)',
        },
        locus: {
          tr: 'Kromozom I dif dimer çözümleme bölgesi (XerC/XerD)',
          en: 'Chromosome I dif dimer resolution site (XerC/XerD)',
        },
        genes: {
          tr: 'ctxA, ctxB (kolera toksini), zot, ace, rstA/rstB',
          en: 'ctxA, ctxB (cholera toxin), zot, ace, rstA/rstB',
        },
        donorNote: {
          tr: 'ssDNA filamentöz faj imzası (ılımlı GC kayması + güçlü dinükleotid δ*)',
          en: 'ssDNA filamentous phage signature (moderate GC shift + strong Karlin δ*)',
        },
        seqProfile: {
          gcPos: [0.46, 0.41, 0.36],
          diWeights: makeDiWeights({ cg: 0.56, gc: 0.72, ta: 1.44, ac: 1.28, ag: 1.22, ca: 0.78 }),
          motifBias: {
            [k4('TATA')]: 1.55,
            [k4('CTAG')]: 1.65,
            [k4('AATT')]: 1.45,
            [k4('GCGC')]: 0.45,
          },
        },
      },
      {
        start: 7200,
        end: 9300,
        islandClass: 'PAI',
        title: {
          tr: 'VPI-1 (Vibrio Patojenite Adası 1)',
          en: 'VPI-1 (Vibrio Pathogenicity Island 1)',
        },
        locus: {
          tr: 'ssrA (tmRNA) gen ucu insersiyon bölgesi',
          en: 'ssrA (tmRNA) 3′ insertion site',
        },
        genes: {
          tr: 'tcpA (CTXφ reseptör pilusu), toxT, acfA–D, int',
          en: 'tcpA (CTXφ receptor pilus), toxT, acfA–D, int',
        },
        donorNote: {
          tr: 'Çok düşük GC (%35) yabancı mobil ada — CTXφ reseptörünü kodlar',
          en: 'Strongly AT-rich (~35% GC) mobile island encoding the CTXφ receptor',
        },
        seqProfile: {
          gcPos: [0.42, 0.37, 0.28],
          diWeights: makeDiWeights({ aa: 1.24, at: 1.15, ta: 1.24, cg: 0.68, gc: 0.78 }),
          motifBias: {
            [k4('AAAA')]: 1.45,
            [k4('TTTT')]: 1.45,
            [k4('ATAT')]: 1.45,
          },
        },
      },
    ],
  },

  {
    id: 'pseudomonas_amr',
    seed: 591283,
    length: 11400,
    organism: 'Pseudomonas aeruginosa PA14 / MDR Klinik İzolat',
    name: {
      tr: 'P. aeruginosa — Çoklu İlaç Direnci (MDR) Adası',
      en: 'P. aeruginosa — Multidrug Resistance (MDR) Island',
    },
    shortLabel: {
      tr: 'P. aeruginosa (Yüksek GC · MDR Direnç Adası)',
      en: 'P. aeruginosa (High-GC · MDR Resistance Island)',
    },
    description: {
      tr: 'Çok yüksek GC oranlı P. aeruginosa çekirdeğinde (~%66 GC, %82 GC3) çarpıcı derecede düşük GC oranlı (%45) kazanılmış karbapenemaz/integron MDR adası ve ΦCTX profajı.',
      en: 'High-GC P. aeruginosa core (~66% GC, 82% GC3) disrupted by a dramatic low-GC (~45%) acquired carbapenemase/integron MDR island plus a ΦCTX prophage.',
    },
    hostProfile: {
      gcPos: [0.64, 0.46, 0.78],
      diWeights: makeDiWeights({ cg: 1.18, gc: 1.24, cc: 1.08, ta: 0.64, aa: 0.86, ca: 1.02 }),
      motifBias: {
        [k4('GCGC')]: 1.40,
        [k4('CGCC')]: 1.40,
        [k4('GGCG')]: 1.40,
        [k4('CTAG')]: 0.20,
      },
    },
    islands: [
      {
        start: 3150,
        end: 6000,
        islandClass: 'AMR',
        title: {
          tr: 'Tn402 / Sınıf 1 İntegron MDR Direnç Adası',
          en: 'Tn402 / Class 1 Integron MDR Resistance Island',
        },
        locus: {
          tr: 'tRNA-Lys / comM transpozon direnç kaseti bölgesi',
          en: 'tRNA-Lys / comM transposon resistance cassette locus',
        },
        genes: {
          tr: 'blaVIM-2 (metallo-β-laktamaz), aacA4, sul1, intI1, merA',
          en: 'blaVIM-2 (metallo-β-lactamase), aacA4, sul1, intI1, merA',
        },
        donorNote: {
          tr: 'Geniş konak spektrumlu IncP/Tn21 plazmid & integron (~%45 GC · >20% ΔGC)',
          en: 'Broad-host-range IncP/Tn21 plasmid & integron (~45% GC · >20% ΔGC)',
        },
        seqProfile: {
          gcPos: [0.49, 0.44, 0.42],
          diWeights: makeDiWeights({ cg: 0.80, gc: 0.88, ta: 1.22, aa: 1.16, at: 1.12, cc: 0.86 }),
          motifBias: {
            [k4('AATT')]: 1.45,
            [k4('TATA')]: 1.40,
            [k4('GATC')]: 1.40,
          },
        },
      },
      {
        start: 8250,
        end: 9750,
        islandClass: 'PROPHAGE',
        title: {
          tr: 'ΦCTX Sitotoksin Profaj Bölgesi',
          en: 'ΦCTX Cytotoxin Prophage Region',
        },
        locus: {
          tr: 'tRNA-Ser (attP/attB) faj entegrasyon noktası',
          en: 'tRNA-Ser (attP/attB) phage attachment site',
        },
        genes: {
          tr: 'ctx (por oluşturan sitotoksin), int, xis, cos',
          en: 'ctx (por-forming cytotoxin), int, xis, cos',
        },
        donorNote: {
          tr: 'P2-benzeri Pseudomonad fajı (~%54 GC · belirgin dinükleotid sapması)',
          en: 'P2-like Pseudomonas phage (~54% GC · strong dinucleotide bias)',
        },
        seqProfile: {
          gcPos: [0.55, 0.47, 0.54],
          diWeights: makeDiWeights({ cg: 0.66, gc: 0.82, ta: 1.38, ac: 1.24, ag: 1.20 }),
          motifBias: {
            [k4('CTAG')]: 1.55,
            [k4('ATAT')]: 1.45,
            [k4('TATA')]: 1.45,
          },
        },
      },
    ],
  },
];

// Cache synthesized presets so switching is instantaneous
const presetCache = new Map();

export function getPreset(id) {
  const spec = PRESET_SPECS.find((p) => p.id === id) || PRESET_SPECS[0];
  if (!presetCache.has(spec.id)) {
    const seq = buildChromosomeSegment(spec);
    presetCache.set(spec.id, { ...spec, seq });
  }
  return presetCache.get(spec.id);
}

/**
 * Generate a 10 kb synthetic FASTA string for users to test the Custom FASTA uploader
 */
export function generateSyntheticTestFasta() {
  const rng = createRng(88421);
  const hostProf = {
    gcPos: [0.57, 0.44, 0.62],
    diWeights: makeDiWeights({ cg: 1.25, gc: 1.30, ta: 0.65 }),
    motifBias: { [k4('CTAG')]: 0.2 },
  };
  const alienProf = {
    gcPos: [0.41, 0.37, 0.27],
    diWeights: makeDiWeights({ aa: 1.38, ta: 1.42, cg: 0.52, gc: 0.68 }),
    motifBias: { [k4('TATA')]: 1.75, [k4('AATT')]: 1.7 },
  };
  const seq = synthesizeRegion(9600, hostProf, rng, 0);
  const island = synthesizeRegion(2400, alienProf, createRng(99103), 3600);
  seq.set(island, 3600);

  const alphabet = 'ACGT';
  let fasta = '>Sentetik_Bakteri_Kontig_9600bp_HGT_Test\n';
  for (let i = 0; i < seq.length; i += 80) {
    let line = '';
    const end = Math.min(i + 80, seq.length);
    for (let j = i; j < end; j++) line += alphabet[seq[j]];
    fasta += line + '\n';
  }
  return fasta;
}
