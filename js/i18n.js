/**
 * YabancıGen — Complete Bilingual Dictionary (Turkish default + English)
 */

export const I18N = {
  tr: {
    brandName: 'YabancıGen',
    brandTagline: 'Yatay Gen Transferi (HGT), Genomik Ada Tespiti & Evrimsel Ameliyorasyon Stüdyosu',
    headerPresetLabel: 'Bakteriyel Genom',
    btnCustomFasta: 'Özel FASTA',
    btnExport: 'Dışa Aktar',
    exportCsv: 'Pencere Profili (.csv)',
    exportGff: 'Genomik Adalar (.gff3)',
    exportJson: 'Tam Adli Rapor (.json)',

    // Time-Machine & Controls
    tmTitle: 'Evrimsel Ameliyorasyon Zaman Makinesi',
    tmSubtitle: 'Lawrence & Ochman (PNAS, 1997) — Nötr konak mutasyon sürüklenmesi altında yabancı DNA kamuflajı',
    tmUnit: 'Milyon Yıl (Myr)',
    tmUnitShort: 'Myr',
    tmPlay: 'Zamanı Oynat',
    tmPause: 'Duraklat',
    tmReset: 't = 0 Sıfırla',
    tmStateFresh: 'Güncel İntegrasyon',
    tmStateMid: 'Kısmi Ameliyorasyon',
    tmStateLate: 'İleri Kamuflaj',
    tmStateBlended: 'Konakla Tam Kamuflaj',
    tmRateLabel: 'Sürüklenme Oranı',
    tmGc3Progress: 'GC3 (Sessiz 3. Pozisyon)',
    tmGc12Progress: 'GC1/2 (Kodlayıcı)',

    paramsTitle: 'Tarama Parametreleri',
    paramWindow: 'Kayan Pencere (bp)',
    paramThreshold: 'Tespit Eşiği (Kompozit Z)',
    paramStepInfo: 'Adım: 150 bp · Hizalamasız TNF + Karlin δ*',

    // KPI Cards
    kpiIslandsTitle: 'Tespit Edilen Yabancı Adalar',
    kpiIslandsNone: 'Eşik üstü ada yok',
    kpiIslandsBadgeHigh: 'Yüksek HGT Yükü',
    kpiIslandsBadgeMod: 'Aktif HGT Adaları',
    kpiIslandsBadgeLow: 'Kamufle / Temiz',
    kpiIslandsSub: '{bp} bp · Kromozomun %{pct}\'i',

    kpiHostGcTitle: 'Konak Çekirdek GC%',
    kpiHostGcSub: 'Konak GC3: %{gc3} · Ada ΔGC: {delta}',
    kpiHostGcBadge: 'Çekirdek Referans',

    kpiAlienTitle: 'Tepe Yabancılık İndeksi',
    kpiAlienSub: 'Tepe Kompozit Z: {z} · Eşik: Z ≥ {thr}',
    kpiAlienBadgeHigh: 'Belirgin Yabancı DNA',
    kpiAlienBadgeMid: 'Sınırda Sinyal',
    kpiAlienBadgeLow: 'Konakla Uyumlu',

    kpiKarlinTitle: 'Maks. Karlin δ* & TNF Sapması',
    kpiKarlinSub: 'Tepe TNF Z: {tnfz} · Dinükleotid Sapması',
    kpiKarlinBadgeHigh: 'Güçlü İmza Zıtlığı',
    kpiKarlinBadgeMid: 'Orta İmza Farkı',
    kpiKarlinBadgeLow: 'Dengelenmiş İmza',

    // Visual Stages
    radarTitle: 'Dairesel Kromozom Radarı',
    radarSubtitle: 'Dış Halka: GC% Isı Haritası · Orta Halka: TNF Yabancılık Pikleri · İç Halka: HGT Adaları',
    radarLegendHost: 'Konak Çekirdeği',
    radarLegendPai: 'Patojenite Adası (PAI)',
    radarLegendProphage: 'Profaj / Mobil',
    radarLegendAmr: 'Antibiyotik Direnci (AMR)',
    radarCenterNative: 'Konak Çekirdeği',
    radarCenterIslands: '{n} Yabancı Ada',
    radarHint: 'Koordinat incelemek için gezinin · Seçmek için adaya tıklayın',

    profileTitle: 'Senkronize Çok-Katmanlı Genomik Profil',
    profileSubtitle: 'Üst: Kompozit Yabancılık İndeksi (0–100) & Eşik · Alt: Kayan Pencere GC% & Karlin δ*',
    profileTrackTop: 'Yabancılık İndeksi (0–100)',
    profileTrackBottom: 'GC% & Karlin δ*',
    profileLegendAlien: 'Yabancılık İndeksi',
    profileLegendThresh: 'Tespit Eşiği',
    profileLegendGc: 'Pencere GC%',
    profileLegendHostGc: 'Konak Çekirdek GC%',
    profileLegendKarlin: 'Karlin δ* (×1000)',

    // Tooltip
    ttCoord: 'Konum',
    ttAlienness: 'Yabancılık',
    ttCompZ: 'Kompozit Z',
    ttGc: 'GC% / GC3%',
    ttKarlin: 'Karlin δ*',
    ttTnfZ: 'TNF Z-Skoru',
    ttStatusIsland: 'Yabancı Ada (HGT)',
    ttStatusHost: 'Konak Çekirdek DNA',

    // Table & Inspector
    tableTitle: 'Tespit Edilen Genomik Adalar (HGT Çağrıları)',
    tableSubtitle: 'Adli imza karşılaştırması için herhangi bir adaya tıklayın',
    colId: 'Ada',
    colClass: 'Tahmini Sınıf',
    colCoords: 'Koordinat (bp)',
    colLen: 'Uzunluk',
    colGc: 'GC% (ΔGC)',
    colKarlin: 'Karlin δ*',
    colAlien: 'Yabancılık',
    colDonor: 'Tahmini Donör GC%',
    tableEmptyTitle: 'Tespit Eşiği Üzerinde Yabancı Ada Yok',
    tableEmptyDesc: 'Evrimsel ameliyorasyon (t = {t} Myr) yabancı DNA imzalarını konak genomuna kamufle etti veya Z eşiği çok yüksek. Zamanı t = 0 Myr konumuna çekin ya da Z eşiğini düşürün.',

    inspectorTitle: 'Ada Adli İnceleme Paneli',
    inspectorSubtitle: 'Seçili yabancı adanın konak çekirdeği ile çok boyutlu imza karşılaştırması',
    inspectorNoneTitle: 'İncelenecek Aktif Ada Seçili Değil',
    inspectorNoneDesc: 'Haritadan veya tablodan bir genomik ada seçin. Ameliyorasyon ileri düzeydeyse zaman kaydırıcısını geri sararak adaların yeniden görünmesini sağlayabilirsiniz.',
    inspectorLocus: 'Biyolojik Lokus / İnsersiyon',
    inspectorGenes: 'Öne Çıkan Genler / İşlev',
    inspectorDonor: 'Tahmini Donör Profili',
    inspectorAge: 'Tahmini Kalış Durumu',
    inspectorMetricsHeader: 'Konak Çekirdeği vs. Seçili Ada',
    inspectorHostLabel: 'Konak',
    inspectorIslandLabel: 'Ada',
    inspectorDinucHeader: 'En Çok Sapan Dinükleotidler (Δρ*XY)',
    inspectorCamouflage: 'Mevcut Kamuflaj İlerlemesi',
    inspectorBtnZoom: 't = 0 ile Karşılaştır',
    inspectorBtnResetTime: 't = 0 Myr\'a Dön',
    inspectorDeNovoLocus: 'De Novo Hizalamasız Tespit',
    inspectorDeNovoGenes: 'Özel FASTA dizisi — yapısal/bileşimsel anomali çağrısı',

    // Classes
    classPAI: 'Patojenite Adası (PAI)',
    classPROPHAGE: 'Profaj / Mobil Eleman',
    classAMR: 'Antibiyotik Direnci (AMR)',
    classPAIShort: 'PAI',
    classPROPHAGEShort: 'Profaj',
    classAMRShort: 'AMR',

    // Age labels
    ageRecent: 'Yeni Kazanım (Güçlü Yabancı İmza)',
    ageIntermediate: 'Orta Evre Ameliyorasyon (GC3 Yakınsıyor)',
    ageAncient: 'İleri Ameliyorasyon (Eşik Sınırında)',

    // Donor guesses
    donorLowGc: 'AT-Zengin Bakteri / Firmicutes veya Faj (%{gc})',
    donorMidGc: 'Orta-GC Proteobakteri / Plazmid (%{gc})',
    donorHighGc: 'GC-Zengin Aktinobakteri / Pseudomonadales (%{gc})',

    // Custom FASTA Modal
    modalTitle: 'Özel DNA / FASTA Dizisi Yükle',
    modalSubtitle: 'En az 2.000 bp uzunluğunda bakteri kromozomu veya kontig yapıştırın (hizalamasız analiz ve zaman makinesi anında çalışır).',
    modalNameLabel: 'Kayıt / Organizma Adı',
    modalNamePlaceholder: 'Örn. Klinik İzolat Kontig-1',
    modalSeqLabel: 'FASTA veya Ham DNA Dizisi (A/C/G/T)',
    modalSeqPlaceholder: '>Klinik_Izolat_1\nATGCGATCGTAGC...',
    modalFileBtn: 'Dosyadan Yükle (.fasta / .fna / .txt)',
    modalSyntheticBtn: 'Sentetik HGT Test Genomunu Doldur (10 kb)',
    modalCancel: 'Vazgeç',
    modalAnalyze: 'Genomu Analiz Et',
    modalErrShort: 'Dizi çok kısa: Geçerli en az 2.000 bp (A/C/G/T) gereklidir. Mevcut: {n} bp.',
    modalErrLong: 'Tarayıcıda 60 FPS akıcılık için dizi en fazla 250.000 bp olabilir. Mevcut: {n} bp.',
    modalStatsValid: 'Geçerli baz: {n} bp · GC%: %{gc} · Temizlenen karakter: {clean}',
    customPresetTag: 'Özel FASTA',

    // Methodology Section
    methodSectionTitle: 'Bilimsel Metodoloji & Biyofiziksel Modeller',
    methodSectionSub: 'YabancıGen, dış referans veritabanı gerektirmeden saf dizilim-temelli (alignment-free) kompozisyonel genomik imza algoritmalarını tarayıcıda gerçek zamanlı çalıştırır.',
    method1Title: '1. 256-mer Tetranükleotid İmzası (TNF)',
    method1Body: 'Her kayan pencere için çift sarmal simetrik 256 olasılıklı 4-mer frekans vektörü hesaplanır. Çekirdek konak genomu referans vektörüyle Kosinüs Uzaklığı ve dayanıklı (MAD tabanlı) Z-skoru (TNF Z) ölçülerek kodon ve oligomer tercihindeki yabancı kökenli kırılmalar yakalanır.',
    method2Title: '2. Karlin Dinükleotid Göreceli Bolluğu (ρ*XY & δ*)',
    method2Body: 'Karlin & Burge (1995) formülasyonu ile her 16 dinükleotid için ρ*XY = f*XY / (f*X · f*Y) oranları çıkarılır. Pencere ile konak çekirdeği arasındaki ortalama mutlak sapma δ* = (1/16) Σ |ρ*XY(w) − ρ*XY(H)| profajlar ve yabancı plazmidler için yüksek duyarlıklı biyolojik parmak izi sunar.',
    method3Title: '3. Evrimsel Ameliyorasyon Zaman Makinesi',
    method3Body: 'Lawrence & Ochman (PNAS, 1997) modeline dayanan bu simülasyon, konak genomunun 3. dereceden kodon-çerçeveli Markov mutasyon dengesine doğru nötr sürüklenmeyi (P = 1 − e^(−k·rc·t)) deterministik olarak uygular. Sessiz 3. kodon pozisyonları (GC3) 1. ve 2. pozisyonlara kıyasla ~3× daha hızlı kamufle olur.',
    refsTitle: 'Temel Literatür Referansları',

    footerNote: 'YabancıGen · Saf HTML5 / CSS3 / ES6 Modülleri · Sıfır Sunucu Bağımlılığı · Açık Bilim Aracı',
  },

  en: {
    brandName: 'YabancıGen',
    brandTagline: 'Horizontal Gene Transfer (HGT), Genomic Island Detection & Evolutionary Amelioration Studio',
    headerPresetLabel: 'Bacterial Genome',
    btnCustomFasta: 'Custom FASTA',
    btnExport: 'Export',
    exportCsv: 'Sliding-Window Profile (.csv)',
    exportGff: 'Genomic Islands (.gff3)',
    exportJson: 'Full Forensic Report (.json)',

    // Time-Machine & Controls
    tmTitle: 'Evolutionary Amelioration Time-Machine',
    tmSubtitle: 'Lawrence & Ochman (PNAS, 1997) — Foreign DNA camouflage under neutral host mutational drift',
    tmUnit: 'Million Years (Myr)',
    tmUnitShort: 'Myr',
    tmPlay: 'Play Time',
    tmPause: 'Pause',
    tmReset: 'Reset t = 0',
    tmStateFresh: 'Recent Integration',
    tmStateMid: 'Partial Amelioration',
    tmStateLate: 'Advanced Camouflage',
    tmStateBlended: 'Fully Ameliorated',
    tmRateLabel: 'Drift Progress',
    tmGc3Progress: 'GC3 (Synonymous 3rd Pos)',
    tmGc12Progress: 'GC1/2 (Coding Sites)',

    paramsTitle: 'Scanning Parameters',
    paramWindow: 'Sliding Window (bp)',
    paramThreshold: 'Detection Threshold (Composite Z)',
    paramStepInfo: 'Step: 150 bp · Alignment-free TNF + Karlin δ*',

    // KPI Cards
    kpiIslandsTitle: 'Detected HGT Islands',
    kpiIslandsNone: 'No islands above threshold',
    kpiIslandsBadgeHigh: 'High HGT Load',
    kpiIslandsBadgeMod: 'Active HGT Islands',
    kpiIslandsBadgeLow: 'Ameliorated / Core',
    kpiIslandsSub: '{bp} bp · {pct}% of chromosome',

    kpiHostGcTitle: 'Host Core GC%',
    kpiHostGcSub: 'Host GC3: {gc3}% · Island ΔGC: {delta}',
    kpiHostGcBadge: 'Core Baseline',

    kpiAlienTitle: 'Peak Alienness Index',
    kpiAlienSub: 'Peak Composite Z: {z} · Cutoff: Z ≥ {thr}',
    kpiAlienBadgeHigh: 'Distinct Alien DNA',
    kpiAlienBadgeMid: 'Borderline Signal',
    kpiAlienBadgeLow: 'Host-Matched',

    kpiKarlinTitle: 'Max Karlin δ* & TNF Bias',
    kpiKarlinSub: 'Peak TNF Z: {tnfz} · Dinucleotide Distance',
    kpiKarlinBadgeHigh: 'Strong Signature Contrast',
    kpiKarlinBadgeMid: 'Moderate Bias',
    kpiKarlinBadgeLow: 'Equilibrated Signature',

    // Visual Stages
    radarTitle: 'Circular Chromosome Radar',
    radarSubtitle: 'Outer Ring: GC% Heatmap · Middle Ring: TNF Alienness Spikes · Inner Ring: HGT Islands',
    radarLegendHost: 'Native Host Core',
    radarLegendPai: 'Pathogenicity Island (PAI)',
    radarLegendProphage: 'Prophage / Mobile',
    radarLegendAmr: 'Antibiotic Resistance (AMR)',
    radarCenterNative: 'Native Host Core',
    radarCenterIslands: '{n} Foreign Islands',
    radarHint: 'Hover to inspect bp coordinates · Click an island arc to focus',

    profileTitle: 'Synchronized Multi-Track Genomic Profile',
    profileSubtitle: 'Top: Composite Alienness Index (0–100) & Cutoff · Bottom: Sliding GC% & Karlin δ*',
    profileTrackTop: 'Alienness Index (0–100)',
    profileTrackBottom: 'GC% & Karlin δ*',
    profileLegendAlien: 'Alienness Index',
    profileLegendThresh: 'Z Cutoff Line',
    profileLegendGc: 'Window GC%',
    profileLegendHostGc: 'Host Core GC%',
    profileLegendKarlin: 'Karlin δ* (×1000)',

    // Tooltip
    ttCoord: 'Coordinate',
    ttAlienness: 'Alienness',
    ttCompZ: 'Composite Z',
    ttGc: 'GC% / GC3%',
    ttKarlin: 'Karlin δ*',
    ttTnfZ: 'TNF Z-Score',
    ttStatusIsland: 'Alien Island (HGT)',
    ttStatusHost: 'Native Host Core',

    // Table & Inspector
    tableTitle: 'Detected Genomic Islands (HGT Calls)',
    tableSubtitle: 'Click any island call to open its multi-metric forensic comparison',
    colId: 'Island',
    colClass: 'Predicted Class',
    colCoords: 'Coordinates (bp)',
    colLen: 'Length',
    colGc: 'GC% (ΔGC)',
    colKarlin: 'Karlin δ*',
    colAlien: 'Alienness',
    colDonor: 'Est. Donor GC%',
    tableEmptyTitle: 'No Foreign Islands Above Threshold',
    tableEmptyDesc: 'Evolutionary amelioration (t = {t} Myr) has camouflaged foreign DNA signatures into the host genome, or the Z-cutoff is stringent. Rewind time to t = 0 Myr or lower the Z threshold.',

    inspectorTitle: 'Island Forensic Inspector',
    inspectorSubtitle: 'Multi-dimensional genomic signature contrast between Host Core and selected island',
    inspectorNoneTitle: 'No Active Island Selected',
    inspectorNoneDesc: 'Select a genomic island from the radar, profile, or table. If amelioration has hidden all islands, rewind the time slider to see them re-emerge.',
    inspectorLocus: 'Biological Locus / Insertion Site',
    inspectorGenes: 'Signature Genes / Function',
    inspectorDonor: 'Estimated Donor Profile',
    inspectorAge: 'Residence State',
    inspectorMetricsHeader: 'Host Core vs. Selected Island',
    inspectorHostLabel: 'Host',
    inspectorIslandLabel: 'Island',
    inspectorDinucHeader: 'Top Deviant Dinucleotides (Δρ*XY)',
    inspectorCamouflage: 'Current Camouflage Progress',
    inspectorBtnZoom: 'Compare with t = 0',
    inspectorBtnResetTime: 'Return to t = 0 Myr',
    inspectorDeNovoLocus: 'De Novo Alignment-Free Call',
    inspectorDeNovoGenes: 'Custom FASTA sequence — compositional anomaly call',

    // Classes
    classPAI: 'Pathogenicity Island (PAI)',
    classPROPHAGE: 'Prophage / Mobile Element',
    classAMR: 'Antibiotic Resistance (AMR)',
    classPAIShort: 'PAI',
    classPROPHAGEShort: 'Prophage',
    classAMRShort: 'AMR',

    // Age labels
    ageRecent: 'Recent Acquisition (Stark Alien Signature)',
    ageIntermediate: 'Intermediate Amelioration (GC3 Converging)',
    ageAncient: 'Advanced Amelioration (Near Detection Limit)',

    // Donor guesses
    donorLowGc: 'AT-Rich Bacteria / Firmicutes or Phage ({gc}%)',
    donorMidGc: 'Mid-GC Proteobacteria / Plasmid ({gc}%)',
    donorHighGc: 'High-GC Actinobacteria / Pseudomonadales ({gc}%)',

    // Custom FASTA Modal
    modalTitle: 'Load Custom DNA / FASTA Sequence',
    modalSubtitle: 'Paste a bacterial chromosome or contig (≥ 2,000 bp). Alignment-free HGT detection and the Amelioration Time-Machine run natively in-browser.',
    modalNameLabel: 'Record / Organism Name',
    modalNamePlaceholder: 'e.g. Clinical Isolate Contig-1',
    modalSeqLabel: 'FASTA or Raw DNA Sequence (A/C/G/T)',
    modalSeqPlaceholder: '>Clinical_Isolate_1\nATGCGATCGTAGC...',
    modalFileBtn: 'Upload File (.fasta / .fna / .txt)',
    modalSyntheticBtn: 'Fill Synthetic HGT Test Genome (10 kb)',
    modalCancel: 'Cancel',
    modalAnalyze: 'Analyze Genome',
    modalErrShort: 'Sequence too short: requires at least 2,000 valid A/C/G/T bases. Found: {n} bp.',
    modalErrLong: 'For smooth 60 FPS interactivity, max supported length is 250,000 bp. Found: {n} bp.',
    modalStatsValid: 'Valid bases: {n} bp · GC%: {gc}% · Stripped chars: {clean}',
    customPresetTag: 'Custom FASTA',

    // Methodology Section
    methodSectionTitle: 'Scientific Methodology & Biophysical Models',
    methodSectionSub: 'YabancıGen runs genuine alignment-free compositional genomics algorithms entirely in-browser with zero external databases.',
    method1Title: '1. 256-mer Tetranucleotide Signature (TNF)',
    method1Body: 'For each sliding window, a strand-symmetrized 256-dimensional 4-mer frequency vector is computed. Cosine distance and MAD-calibrated Z-score (TNF Z) against the robust host core reveal foreign oligonucleotide usage and structural anomalies.',
    method2Title: '2. Karlin Dinucleotide Relative Abundance (ρ*XY & δ*)',
    method2Body: 'Following Karlin & Burge (1995), strand-symmetrized odds ratios ρ*XY = f*XY / (f*X · f*Y) are calculated for all 16 dinucleotides. Mean absolute deviation δ* = (1/16) Σ |ρ*XY(w) − ρ*XY(H)| provides a sensitive signature for prophages and acquired islands.',
    method3Title: '3. Evolutionary Amelioration Time-Machine',
    method3Body: 'Inspired by Lawrence & Ochman (PNAS, 1997), foreign bases undergo deterministic neutral host-directed Markov drift (P = 1 − e^(−k·rc·t)). Synonymous 3rd codon positions (GC3) ameliorate ~3× faster than constrained 1st/2nd coding positions until islands blend into the host.',
    refsTitle: 'Primary Literature References',

    footerNote: 'YabancıGen · Pure HTML5 / CSS3 / ES6 Modules · Zero Server Dependencies · Open Science Tool',
  },
};

export const DINUC_NAMES = [
  'AA', 'AC', 'AG', 'AT',
  'CA', 'CC', 'CG', 'CT',
  'GA', 'GC', 'GG', 'GT',
  'TA', 'TC', 'TG', 'TT',
];

let currentLang = 'tr';

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  currentLang = lang === 'en' ? 'en' : 'tr';
  document.documentElement.lang = currentLang;
}

export function t(key, vars = null) {
  const dict = I18N[currentLang] || I18N.tr;
  let str = dict[key] ?? I18N.tr[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}
