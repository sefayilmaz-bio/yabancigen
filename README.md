# YabancıGen 🧬

**Yatay Gen Transferi (HGT), Genomik Ada ("Yabancı DNA") Tespiti ve Evrimsel Ameliyorasyon Zaman Makinesi**  
**Horizontal Gene Transfer (HGT), Genomic Island ("Alien DNA") Detection & Evolutionary Amelioration Time-Machine**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-0F766E?style=flat-square)](https://sefayilmaz-bio.github.io/yabancigen/)
[![Repository](https://img.shields.io/badge/GitHub-sefayilmaz--bio%2Fyabancigen-111827?style=flat-square)](https://github.com/sefayilmaz-bio/yabancigen)
[![Tech](https://img.shields.io/badge/Stack-Pure%20HTML5%20%2F%20CSS3%20%2F%20ES6-E11D48?style=flat-square)](#)

- **Canlı Uygulama / Live App:** [https://sefayilmaz-bio.github.io/yabancigen/](https://sefayilmaz-bio.github.io/yabancigen/)
- **Kaynak Kod / Repository:** [https://github.com/sefayilmaz-bio/yabancigen](https://github.com/sefayilmaz-bio/yabancigen)

---

## 🇹🇷 Türkçe — Genel Bakış

**YabancıGen**, bakteriyel kromozomlarda dış referans veritabanı gerektirmeyen (**alignment-free**) kompozisyonel genomik imza algoritmalarıyla **Yatay Gen Transferi (HGT)** bölgelerini, patojenite adalarını (PAI), antibiyotik direnci kasetlerini (AMR) ve profaj entegrasyonlarını gerçek zamanlı tespit eden etkileşimli bir karşılaştırmalı mikrobiyal genomik stüdyosudur.

### Temel Bilimsel Özellikler
1. **256-mer Tetranükleotid Genomik İmzası (TNF):** Her kayan pencere (300–1200 bp, 150 bp adım) için çift sarmal simetrik 256-mer frekans vektörü hesaplanır ve dayanıklı (medyan/MAD kalibreli) konak çekirdek referansına göre Kosinüs Uzaklığı ve `TNF Z` skoru çıkarılır.
2. **Karlin Dinükleotid Göreceli Bolluğu ($\rho^*_{XY}$ ve $\delta^*$):** Karlin & Burge (*Trends Genet*, 1995) yaklaşımıyla tüm 16 dinükleotid için $\rho^*_{XY} = f^*_{XY} / (f^*_X f^*_Y)$ ve genomik imza farkı $\delta^* = \frac{1}{16}\sum|\rho^*_{XY}(w)-\rho^*_{XY}(H)|$ hesaplanır.
3. **GC% ve GC3% (3. Kodon Pozisyonu) Sapması + Kompozit Yabancılık İndeksi (0–100):** Eşik üstü (`Z ≥ 1.2–3.0`) ardışık pencereler birleştirilerek **Genomik Ada** çağrılarına dönüştürülür, biyolojik sınıf (`PAI`, `Profaj`, `AMR`) ve tahmini donör GC% belirlenir.
4. **Evrimsel Ameliyorasyon Zaman Makinesi (`0 → 200 Milyon Yıl`):** Lawrence & Ochman (*PNAS*, 1997) modelinden esinlenerek, yabancı DNA adalarının konak genomunun kodon-çerçeveli 3. dereceden Markov mutasyon dengesine doğru nötr sürüklenmesini (`P = 1 - exp(-k·r_c·t)`) deterministik olarak canlandırır. Sessiz 3. kodon pozisyonlarının (`GC3`) kodlayıcı 1./2. pozisyonlardan daha hızlı kamufle oluşunu ve yabancı adaların 100–200 Myr içinde tespit eşiğinin altına inişini canlı izleyin!
5. **Senkronize Çift Canvas Enstrümanlar:** 60 FPS koyu **Dairesel Kromozom Radarı** ve eşzamanlı **Çok-Katmanlı Doğrusal Profil** + **Ada Adli İnceleme Paneli**, **Özel FASTA Yükleme** ve `.csv` / `.gff3` / `.json` dışa aktarım.

### Küratörlü Bakteriyel Genom Örnekleri
- ***Escherichia coli* O157:H7** — LEE Patojenite Adası (~%37 GC) + BP-933W Shiga Toksin Profajı
- ***Staphylococcus aureus* MRSA** — AT-zengin konakta (~%33 GC) yüksek-GC (~%45) SCCmec IV direnç kaseti + SaPI1
- ***Salmonella enterica* Typhimurium** — SPI-1 & SPI-2 T3SS İnvazyon Adaları
- ***Vibrio cholerae* O1 El Tor** — CTXφ Filamentöz Kolera Toksini Profajı + VPI-1 Adası
- ***Pseudomonas aeruginosa* MDR** — Yüksek-GC konakta (~%66 GC) çarpıcı düşük-GC (~%45) karbapenemaz/integron direnç adası

---

## 🇬🇧 English — Overview

**YabancıGen** is a zero-build, in-browser comparative microbial genomics studio for alignment-free **Horizontal Gene Transfer (HGT) & Genomic Island ("Alien DNA") Detection** paired with an interactive **Evolutionary Amelioration Time-Machine**.

### Scientific Capabilities
1. **Strand-Symmetrized 256-mer Tetranucleotide Frequency (TNF):** Computes sliding-window (`300–1200 bp`, `150 bp` step) cosine distance and MAD-calibrated `TNF Z-score` against an iteratively trimmed native host core signature.
2. **Karlin Dinucleotide Relative Abundance ($\rho^*_{XY}$ & $\delta^*$):** Implements Karlin & Burge (*Trends Genet*, 1995) strand-symmetrized dinucleotide odds ratios and average signature difference $\delta^*$ to highlight prophages and acquired islands even under mild GC shifts.
3. **GC% / GC3% Bias & Composite Alienness Index (0–100):** Combines TNF Z, Karlin $\delta^*$, GC%, and GC3% deviations, merging contiguous windows above a user-adjustable `Z` cutoff into classified **HGT Genomic Islands** (`PAI`, `Prophage`, `AMR`) with estimated donor GC% and top deviant dinucleotides ($\Delta\rho^*_{XY}$).
4. **Evolutionary Amelioration Time-Machine (`0 → 200 Myr`):** Models deterministic, codon-position-weighted neutral host Markov substitution drift (Lawrence & Ochman, *PNAS* 1997). Watch synonymous 3rd codon positions (`GC3`) converge ~3× faster than constrained 1st/2nd positions as foreign islands gradually camouflage into the host chromosome.
5. **Synchronized Interactive Instruments:** Live 60 FPS dark **Circular Chromosome Radar** paired with a synchronized **Multi-Track Linear Profile**, **Island Forensic Inspector**, **Custom FASTA upload** (any sequence ≥ 2,000 bp), full **TR / EN bilingual toggle**, and `.csv`, `.gff3`, and `.json` exports.

---

## 📁 Proje Yapısı / Project Architecture

```text
yabancigen/
├── index.html            # Editorial scientific studio markup & Custom FASTA modal
├── styles.css            # Slate/crimson/teal lab paper theme & responsive grid
├── js/
│   ├── i18n.js           # Complete TR (default) + EN bilingual dictionary
│   ├── hgt_engine.js     # Alignment-free TNF, Karlin δ*, GC/GC3 & Amelioration engine
│   ├── presets.js        # 5 curated bacterial chromosome segments + synthetic FASTA helper
│   ├── canvas_genome.js  # Live 60 FPS HiDPI Circular Chromosome Radar (#0E131B)
│   ├── canvas_profile.js # Synchronized HiDPI Multi-Track Linear Profile (#0E131B)
│   └── main.js           # Controller, Time-Machine playback, Inspector & CSV/GFF3/JSON export
├── .gitignore
└── README.md
```

## 🚀 Yerel Çalıştırma / Running Locally

Sıfır derleme adımı gerektirir (Node/npm gerekmez). Herhangi bir statik sunucuyla başlatın:

```bash
python -m http.server 8080
# http://localhost:8080
```

## 📚 Referanslar / Literature References
- Lawrence, J. G., & Ochman, H. (1997). *Amelioration of bacterial genomes: rates of change and exchange.* **PNAS**, 94(20), 10724–10729.
- Karlin, S., & Burge, C. (1995). *Dinucleotide relative abundance extremes: a genomic signature.* **Trends in Genetics**, 11(7), 283–290.
- Karlin, S. (2001). *Detecting anomalous gene clusters and pathogenicity islands in diverse bacterial genomes.* **Trends in Microbiology**, 9(7), 335–343.
- Langille, M. G. I., Hsiao, W. W. L., & Brinkman, F. S. L. (2010). *Detecting genomic islands using bioinformatics approaches.* **Nature Reviews Microbiology**, 8(5), 373–382.
- Vernikos, G. S., & Parkhill, J. (2006). *Interpolated variable order motifs for identification of horizontally acquired DNA.* **Bioinformatics**, 22(18), 2196–2203.
