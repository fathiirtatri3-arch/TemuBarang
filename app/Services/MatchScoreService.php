<?php

namespace App\Services;

use App\Models\Report;
use Illuminate\Support\Facades\Storage;

/**
 * Satu-satunya tempat perhitungan skor kecocokan.
 * Dipakai oleh halaman Pencocokan, modal "Cari Kecocokan", dan notifikasi
 * kecocokan, sehingga angka persentase selalu sama di semua tempat.
 *
 * Skor akhir = 50% skor teks (konteks manusia + sinonim + fuzzy + lokasi + waktu)
 *            + 50% skor foto (MobileNetV2 CNN + OpenCV).
 */
class MatchScoreService
{
    /** Skor akhir minimal agar notifikasi kecocokan dikirim */
    public const NOTIFY_THRESHOLD = 60;

    /** Kata pengisi umum yang diabaikan agar tidak memicu salah cocok */
    private const STOPWORDS = [
        'barang', 'hilang', 'ditemukan', 'menemukan', 'temuan', 'laporan',
        'foto', 'gambar', 'ada', 'yang', 'dan', 'di', 'ke', 'dari', 'pada',
        'dengan', 'untuk', 'ini', 'itu', 'sebuah', 'satu', 'punya', 'milik',
        'saya', 'aku', 'anda', 'nya', 'aja', 'saja', 'sih', 'ya', 'kan',
        'tes', 'test', 'testing', 'terting', 'coba', 'tolong', 'mohon',
        'warna', 'berwarna', 'dekat', 'depan', 'sekitar', 'area', 'jalan', 'jl',
    ];

    /** Kamus sinonim & ejaan Indonesia agar AI paham konteks laporan manusia */
    private const SYNONYMS = [
        // Parfum & kosmetik
        'parfume' => 'parfum', 'perfume' => 'parfum', 'cologne' => 'parfum', 'wangi' => 'parfum',
        // Elektronik & gadget
        'hape' => 'hp', 'handphone' => 'hp', 'smartphone' => 'hp', 'ponsel' => 'hp', 'telepon' => 'hp', 'iphone' => 'hp',
        'earphone' => 'headset', 'earbuds' => 'headset', 'tws' => 'headset', 'airpods' => 'headset', 'headphone' => 'headset',
        'cas' => 'charger', 'casan' => 'charger', 'adaptor' => 'charger', 'adapter' => 'charger',
        'notebook' => 'laptop', 'macbook' => 'laptop',
        'usb' => 'flashdisk', 'fd' => 'flashdisk',
        // Dokumen & identitas
        'ektp' => 'ktp', 'pengenal' => 'identitas', 'idcard' => 'identitas',
        'ktm' => 'kartu', 'atm' => 'kartu', 'sim' => 'sim', 'stnk' => 'stnk',
        // Dompet, tas, kunci
        'wallet' => 'dompet', 'purse' => 'dompet',
        'ransel' => 'tas', 'backpack' => 'tas', 'totebag' => 'tas', 'slingbag' => 'tas', 'selempang' => 'tas', 'pouch' => 'tas',
        'key' => 'kunci', 'kontak' => 'kunci', 'remot' => 'remote',
        // Aksesoris & pakaian
        'arloji' => 'jamtangan', 'smartwatch' => 'jamtangan', 'watch' => 'jamtangan',
        'sunglasses' => 'kacamata', 'helmet' => 'helm',
        'hoodie' => 'jaket', 'sweater' => 'jaket', 'switer' => 'jaket',
        'sendal' => 'sandal', 'umbrella' => 'payung',
        // Minum & uang
        'tumbler' => 'botol', 'termos' => 'botol', 'thermos' => 'botol', 'flask' => 'botol',
        'duit' => 'uang', 'cash' => 'uang', 'tunai' => 'uang',
        // Warna
        'cokelat' => 'coklat', 'brown' => 'coklat',
        'item' => 'hitam', 'black' => 'hitam', 'gelap' => 'hitam',
        'white' => 'putih',
        'red' => 'merah', 'maroon' => 'merah', 'marun' => 'merah',
        'blue' => 'biru', 'navy' => 'biru',
        'ijo' => 'hijau', 'green' => 'hijau',
        'yellow' => 'kuning',
        'grey' => 'abu', 'gray' => 'abu', 'silver' => 'abu', 'perak' => 'abu',
        'keemasan' => 'emas', 'gold' => 'emas', 'golden' => 'emas',
        'purple' => 'ungu', 'violet' => 'ungu',
        'transparan' => 'bening', 'clear' => 'bening',
    ];

    /** Pasangan kategori berkerabat (sering tertukar oleh pelapor manusia) */
    private const RELATED_CATEGORIES = [
        ['pakaian & aksesoris', 'perhiasan & aksesoris'],
        ['pakaian & aksesoris', 'dompet & tas'],
        ['dokumen & surat', 'kartu & identitas'],
        ['dompet & tas', 'kartu & identitas'],
        ['kendaraan & aksesoris', 'kunci'],
    ];

    private ImageMatchingService $imageService;

    public function __construct(ImageMatchingService $imageService)
    {
        $this->imageService = $imageService;
    }

    /**
     * Skor teks 0-100 berbasis pemahaman konteks manusia:
     * - Identitas benda (nama + konteks deskripsi, sinonim + fuzzy) : maks 45 poin
     * - Warna (per kata warna + sinonim)                             : maks 15 poin
     * - Lokasi & wilayah (GPS Haversine + nama jalan + kelurahan)    : maks 15 poin
     * - Tanggal kejadian                                             : maks 10 poin
     * - Kategori (sama persis / berkerabat)                          : maks 15 poin
     */
    public function textScore(Report $a, Report $b): array
    {
        $criteria = [];

        // 1) Identitas Benda: bandingkan Nama vs Nama dan (Nama+Deskripsi) vs (Nama+Deskripsi)
        $nameRes = $this->semanticSimilarity((string) $a->item_name, (string) $b->item_name, true);
        $ctxA    = trim(($a->item_name ?? '') . ' ' . ($a->description ?? ''));
        $ctxB    = trim(($b->item_name ?? '') . ' ' . ($b->description ?? ''));
        $ctxRes  = $this->semanticSimilarity($ctxA, $ctxB, false);

        // Ambil bobot gabungan, tapi beri dorongan kuat jika kata benda utama cocok
        $objectScore = max(
            ($nameRes['score'] * 0.65) + ($ctxRes['score'] * 0.35),
            min(100, $nameRes['score'] * 0.95)
        );
        $objectPoints = ($objectScore / 100) * 45;
        if ($objectScore >= 40) {
            $criteria[] = 'name';
        }

        // 2) Warna (per kata warna + sinonim)
        $colorScore = 0;
        if (!empty($a->color) && !empty($b->color)) {
            $colRes     = $this->semanticSimilarity((string) $a->color, (string) $b->color, true);
            $colorScore = $colRes['score'];
            if ($colorScore >= 40) {
                $criteria[] = 'color';
            }
        }
        $colorPoints = ($colorScore / 100) * 15;

        // 3) Lokasi & Kelurahan
        $locScore    = $this->locationScore($a, $b)['score'];
        $locPoints   = ($locScore / 100) * 15;
        if ($locScore >= 60) {
            $criteria[] = 'location';
        }

        // 4) Tanggal Kejadian
        $dateScore  = $this->dateScore($a, $b)['score'] ?? 0;
        $datePoints = ($dateScore / 100) * 10;

        // 5) Kategori (sama persis = 15, berkerabat = 8)
        $catA = strtolower(trim((string) $a->category));
        $catB = strtolower(trim((string) $b->category));
        $catPoints = 0;
        if ($catA !== '' && $catB !== '') {
            if ($catA === $catB) {
                $catPoints = 15;
                $criteria[] = 'category';
            } elseif ($this->areRelatedCategories($catA, $catB)) {
                $catPoints = 8;
            }
        }

        $total = round(min(100, $objectPoints + $colorPoints + $locPoints + $datePoints + $catPoints), 2);

        return [
            'score'        => $total,
            'object_score' => round($objectScore, 2),
            'criteria'     => $criteria,
        ];
    }

    /**
     * Skor foto 0-100 (CNN + CV klasik via Python, memakai cache match_results).
     */
    public function photoScore(Report $a, Report $b): float
    {
        $pathA = $this->photoPath($a);
        $pathB = $this->photoPath($b);

        if ($pathA === null || $pathB === null) {
            return 0.0;
        }

        [$first, $second] = $a->id <= $b->id ? [$a, $b] : [$b, $a];
        [$firstPath, $secondPath] = $a->id <= $b->id ? [$pathA, $pathB] : [$pathB, $pathA];

        $result = $this->imageService->compareWithCache(
            $first->id,
            $second->id,
            $firstPath,
            $secondPath
        );

        if (!($result['success'] ?? true)) {
            return 0.0;
        }

        return (float) ($result['photo_score'] ?? 0.0);
    }

    /**
     * Foto yang dipakai AI. Untuk foto yang disamarkan, AI memakai ORIGINAL di disk privat.
     */
    private function photoPath(Report $report): ?string
    {
        if (!empty($report->photo_original)) {
            $path = Storage::disk('local')->path($report->photo_original);
            return file_exists($path) ? $path : null;
        }

        if (!empty($report->photo)) {
            $path = storage_path('app/public/' . $report->photo);
            return file_exists($path) ? $path : null;
        }

        return null;
    }

    /**
     * Skor akhir + rinciannya (dengan pengaman anti salah-cocok antar benda berbeda).
     */
    public function score(Report $a, Report $b): array
    {
        if ($this->imeiMatches($a, $b)) {
            return [
                'score'            => 100.0,
                'text_score'       => 100.0,
                'photo_score'      => 0.0,
                'label'            => $this->label(100.0),
                'matched_criteria' => ['imei'],
                'imei_match'       => true,
            ];
        }

        $text        = $this->textScore($a, $b);
        $photo       = $this->photoScore($a, $b);
        $textScore   = (float) $text['score'];
        $objectScore = (float) ($text['object_score'] ?? 0);

        // Pengaman anti salah-cocok:
        // Jika identitas benda (nama + deskripsi) sama sekali tidak nyambung (< 15%)
        // DAN visual foto juga tidak sangat mirip (< 65%), turunkan bobot teks
        // supaya dua benda berbeda tidak lolos hanya karena kebetulan kategori/tanggal sama.
        if ($objectScore < 15 && $photo < 65) {
            $textScore = min($textScore, 15.0);
        }

        $final = round(($textScore * 0.50) + ($photo * 0.50), 2);

        return [
            'score'            => $final,
            'text_score'       => $textScore,
            'photo_score'      => $photo,
            'label'            => $this->label($final),
            'matched_criteria' => $text['criteria'],
            'imei_match'       => false,
        ];
    }

    /**
     * Dua laporan dianggap cocok bila nomor seri/IMEI yang dilaporkan identik.
     */
    public function imeiMatches(Report $a, Report $b): bool
    {
        if (!$a->hasReportedImei() || !$b->hasReportedImei()) {
            return false;
        }

        return app(ImeiService::class)->matches($a->reported_imei, $b->reported_imei);
    }

    public function label(float $score): string
    {
        if ($score >= 65) return 'sangat_mirip';
        if ($score >= 35) return 'mungkin_cocok';
        return 'tidak_cocok';
    }

    /**
     * Analisis rincian kecocokan per atribut teks & per komponen Computer Vision/CNN
     * untuk halaman Detail Pencocokan AI.
     */
    public function detailedBreakdown(Report $a, Report $b): array
    {
        $summary = $this->score($a, $b);

        $fields = [];

        // Nama Barang
        $nameA = trim((string) $a->item_name);
        $nameB = trim((string) $b->item_name);
        $nameRes = $this->semanticSimilarity($nameA, $nameB, true);
        $fields[] = [
            'key'     => 'item_name',
            'label'   => 'Nama Barang',
            'value_a' => $nameA !== '' ? $nameA : '-',
            'value_b' => $nameB !== '' ? $nameB : '-',
            'score'   => $nameRes['score'],
            'status'  => $this->scoreStatus($nameRes['score']),
            'note'    => $nameRes['note'],
        ];

        // Kategori
        $catA = trim((string) $a->category);
        $catB = trim((string) $b->category);
        $catSame = $catA !== '' && $catB !== '' && strtolower($catA) === strtolower($catB);
        $catRelated = !$catSame && $catA !== '' && $catB !== '' && $this->areRelatedCategories(strtolower($catA), strtolower($catB));
        $catScore = ($catA === '' || $catB === '') ? null : ($catSame ? 100 : ($catRelated ? 55 : 0));
        $fields[] = [
            'key'     => 'category',
            'label'   => 'Kategori',
            'value_a' => $catA !== '' ? $catA : '-',
            'value_b' => $catB !== '' ? $catB : '-',
            'score'   => $catScore,
            'status'  => $this->scoreStatus($catScore),
            'note'    => $catScore === null
                ? 'Salah satu laporan belum mencantumkan kategori.'
                : ($catSame
                    ? 'Kategori barang identik.'
                    : ($catRelated
                        ? 'Kategori berkerabat — sering tertukar saat pelaporan, tetap diperhitungkan.'
                        : 'Kategori berbeda — periksa kemungkinan salah pilih kategori.')),
        ];

        // Warna
        $colA = trim((string) $a->color);
        $colB = trim((string) $b->color);
        if ($colA === '' || $colB === '') {
            $colScore = null;
            $colNote  = 'Salah satu laporan tidak mencantumkan warna.';
        } else {
            $colRes   = $this->semanticSimilarity($colA, $colB, true);
            $colScore = $colRes['score'];
            $colNote  = $colScore >= 70
                ? 'Warna yang dilaporkan selaras.'
                : ($colScore >= 40 ? 'Sebagian kata warna cocok (' . $colRes['note'] . ')' : 'Warna yang ditulis berbeda.');
        }
        $fields[] = [
            'key'     => 'color',
            'label'   => 'Warna',
            'value_a' => $colA !== '' ? $colA : '-',
            'value_b' => $colB !== '' ? $colB : '-',
            'score'   => $colScore,
            'status'  => $this->scoreStatus($colScore),
            'note'    => $colNote,
        ];

        // Lokasi & Wilayah
        $locA = trim((string) $a->location);
        $locB = trim((string) $b->location);
        $regA = $a->region?->name;
        $regB = $b->region?->name;
        $locDisplayA = $locA . ($regA ? " ({$regA})" : '');
        $locDisplayB = $locB . ($regB ? " ({$regB})" : '');
        $locRes = $this->locationScore($a, $b);
        $fields[] = [
            'key'     => 'location',
            'label'   => 'Lokasi & Wilayah',
            'value_a' => trim($locDisplayA) !== '' ? $locDisplayA : '-',
            'value_b' => trim($locDisplayB) !== '' ? $locDisplayB : '-',
            'score'   => $locRes['score'],
            'status'  => $this->scoreStatus($locRes['score']),
            'note'    => $locRes['note'],
        ];

        // Deskripsi
        $descA = trim((string) $a->description);
        $descB = trim((string) $b->description);
        if ($descA === '' || $descB === '') {
            $descScore = null;
            $descNote  = 'Salah satu laporan belum memiliki deskripsi tambahan.';
        } else {
            $descRes   = $this->semanticSimilarity($descA, $descB, false);
            $descScore = $descRes['score'];
            $descNote  = $descRes['note'];
        }
        $fields[] = [
            'key'     => 'description',
            'label'   => 'Deskripsi & Ciri',
            'value_a' => $descA !== '' ? $descA : '-',
            'value_b' => $descB !== '' ? $descB : '-',
            'score'   => $descScore,
            'status'  => $this->scoreStatus($descScore),
            'note'    => $descNote,
        ];

        // Tanggal Kejadian
        $dateA = $a->date ? \Carbon\Carbon::parse($a->date) : null;
        $dateB = $b->date ? \Carbon\Carbon::parse($b->date) : null;
        $dateRes = $this->dateScore($a, $b);
        $fields[] = [
            'key'     => 'date',
            'label'   => 'Tanggal Kejadian',
            'value_a' => $dateA ? $dateA->translatedFormat('d M Y') : '-',
            'value_b' => $dateB ? $dateB->translatedFormat('d M Y') : '-',
            'score'   => $dateRes['score'],
            'status'  => $this->scoreStatus($dateRes['score']),
            'note'    => $dateRes['note'],
        ];

        // IMEI
        $isElectronics = strtolower((string) $a->category) === 'elektronik'
            || strtolower((string) $b->category) === 'elektronik'
            || $a->hasReportedImei()
            || $b->hasReportedImei();

        if ($isElectronics) {
            $imeiMatch = $this->imeiMatches($a, $b);
            $bothHave  = $a->hasReportedImei() && $b->hasReportedImei();
            $imeiScore = $imeiMatch ? 100 : ($bothHave ? 0 : null);
            $fields[] = [
                'key'     => 'imei',
                'label'   => 'Nomor Seri / IMEI',
                'value_a' => $a->hasReportedImei() ? 'Tercatat (dirahasiakan)' : 'Tidak dicantumkan',
                'value_b' => $b->hasReportedImei() ? 'Tercatat (dirahasiakan)' : 'Tidak dicantumkan',
                'score'   => $imeiScore,
                'status'  => $imeiScore === null ? 'na' : ($imeiMatch ? 'high' : 'low'),
                'note'    => $imeiMatch
                    ? 'IMEI 15 digit identik — bukti kepemilikan terkuat.'
                    : ($bothHave ? 'Nomor IMEI tidak cocok.' : 'Salah satu laporan belum mencantumkan IMEI.'),
            ];
        }

        // 2. Rincian Computer Vision & CNN Foto
        $photoComponents = [];
        $photoPros = [];
        $photoCons = [];

        $pathA = $this->photoPath($a);
        $pathB = $this->photoPath($b);

        if ($pathA && $pathB) {
            $cv = $this->imageService->compare($pathA, $pathB);
            if ($cv['success'] ?? false) {
                $rawMetrics = [
                    [
                        'key'   => 'cnn',
                        'label' => 'Pengenalan Objek (MobileNetV2 CNN)',
                        'score' => $cv['cnn_score'] !== null ? round((float) $cv['cnn_score'], 1) : null,
                        'good'  => 'Bentuk dan jenis objek secara keseluruhan dikenali sangat mirip oleh jaringan saraf AI.',
                        'mid'   => 'Objek memiliki kemiripan visual menengah; pastikan dari detail fisik lain.',
                        'bad'   => 'Model AI melihat perbedaan objek atau sudut pengambilan foto cukup jauh.',
                    ],
                    [
                        'key'   => 'histogram',
                        'label' => 'Komposisi Warna (CIE Lab Histogram)',
                        'score' => round((float) ($cv['histogram_score'] ?? 0), 1),
                        'good'  => 'Palet dan distribusi warna dominan pada kedua foto sangat selaras.',
                        'mid'   => 'Sebagian warna cocok, kemungkinan dipengaruhi pencahayaan atau latar foto.',
                        'bad'   => 'Warna dominan berbeda cukup jauh (bisa karena pencahayaan atau latar belakang).',
                    ],
                    [
                        'key'   => 'hog',
                        'label' => 'Bentuk & Siluet (HOG)',
                        'score' => round((float) ($cv['hog_score'] ?? 0), 1),
                        'good'  => 'Kontur tepian dan proporsi bentuk benda pada kedua gambar sangat mirip.',
                        'mid'   => 'Kontur bentuk cukup mendekati meski posisi/rotasi benda agak berbeda.',
                        'bad'   => 'Proporsi atau sudut foto membuat kontur bentuk kurang sejajar.',
                    ],
                    [
                        'key'   => 'akaze',
                        'label' => 'Tekstur & Detail (AKAZE)',
                        'score' => round((float) ($cv['akaze_score'] ?? 0), 1),
                        'good'  => 'Detail permukaan, pola, atau tulisan kecil cocok kuat antar kedua foto.',
                        'mid'   => 'Beberapa titik detail permukaan cocok.',
                        'bad'   => 'Detail tekstur rendah — biasanya terjadi jika foto agak buram, jarak jauh, atau sudut beda.',
                    ],
                    [
                        'key'   => 'orb',
                        'label' => 'Titik Sudut & Fitur (ORB)',
                        'score' => round((float) ($cv['orb_score'] ?? 0), 1),
                        'good'  => 'Titik-titik sudut kunci pada benda terdeteksi saling bersesuaian.',
                        'mid'   => 'Sebagian titik fitur cocok secara parsial.',
                        'bad'   => 'Titik sudut kunci sedikit yang cocok karena perbedaan orientasi atau pencahayaan.',
                    ],
                ];

                foreach ($rawMetrics as $m) {
                    if ($m['score'] === null) continue;
                    $st = $this->scoreStatus($m['score']);
                    $desc = $st === 'high' ? $m['good'] : ($st === 'medium' ? $m['mid'] : $m['bad']);
                    $photoComponents[] = [
                        'key'    => $m['key'],
                        'label'  => $m['label'],
                        'score'  => $m['score'],
                        'status' => $st,
                        'note'   => $desc,
                    ];

                    if ($m['score'] >= 65) {
                        $photoPros[] = "{$m['label']} ({$m['score']}%) — {$m['good']}";
                    } elseif ($m['score'] < 45) {
                        $photoCons[] = "{$m['label']} ({$m['score']}%) — {$m['bad']}";
                    }
                }
            }
        }

        return [
            'summary'          => $summary,
            'text_fields'      => $fields,
            'photo_components' => $photoComponents,
            'photo_pros'       => $photoPros,
            'photo_cons'       => $photoCons,
            'has_both_photos'  => ($pathA !== null && $pathB !== null),
        ];
    }

    /**
     * Pecah teks menjadi token bermakna + normalisasi sinonim Indonesia + buang stopword.
     */
    private function normalizeTokens(string $text): array
    {
        $clean = strtolower(trim(preg_replace('/[^\p{L}\p{N}\s]+/u', ' ', $text)));
        if ($clean === '') {
            return [];
        }

        // Frasa khusus 2 kata sebelum dipecah
        $clean = str_replace(
            ['jam tangan', 'tanda pengenal', 'kartu tanda penduduk', 'id card', 'minyak wangi', 'merah muda'],
            ['jamtangan', 'identitas', 'ktp', 'identitas', 'parfum', 'pink'],
            $clean
        );

        $rawTokens = preg_split('/\s+/', $clean, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $result = [];

        foreach ($rawTokens as $w) {
            if (mb_strlen($w) < 2) {
                continue;
            }
            if (in_array($w, self::STOPWORDS, true)) {
                continue;
            }
            $canonical = self::SYNONYMS[$w] ?? $w;
            $result[] = $canonical;
        }

        return array_values(array_unique($result));
    }

    /**
     * Kemiripan antar 2 token kata (mendukung typo / ejaan mirip seperti parfum vs parfume).
     */
    private function tokenSimilarity(string $a, string $b): float
    {
        if ($a === $b) {
            return 1.0;
        }

        $lenA = strlen($a);
        $lenB = strlen($b);
        $maxLen = max($lenA, $lenB);
        $minLen = min($lenA, $lenB);

        if ($minLen >= 4 && (str_starts_with($a, $b) || str_starts_with($b, $a))) {
            return $minLen / $maxLen >= 0.7 ? 0.92 : 0.75;
        }

        if ($maxLen >= 4) {
            $dist = levenshtein($a, $b);
            $ratio = 1.0 - ($dist / $maxLen);
            if ($ratio >= 0.75) {
                return $ratio;
            }
        }

        return 0.0;
    }

    /**
     * Kemiripan semantik + fuzzy antara dua teks Indonesia.
     */
    private function semanticSimilarity(string $a, string $b, bool $boostStrongMatch): array
    {
        $tokens1 = $this->normalizeTokens($a);
        $tokens2 = $this->normalizeTokens($b);

        if (empty($tokens1) || empty($tokens2)) {
            return ['score' => 0, 'note' => 'Tidak ada kata kunci bermakna yang dapat dibandingkan.'];
        }

        $matchedWords = [];
        $sumBest1 = 0.0;
        foreach ($tokens1 as $t1) {
            $best = 0.0;
            foreach ($tokens2 as $t2) {
                $sim = $this->tokenSimilarity($t1, $t2);
                if ($sim > $best) {
                    $best = $sim;
                }
            }
            $sumBest1 += $best;
            if ($best >= 0.75) {
                $matchedWords[] = $t1;
            }
        }

        $sumBest2 = 0.0;
        foreach ($tokens2 as $t2) {
            $best = 0.0;
            foreach ($tokens1 as $t1) {
                $sim = $this->tokenSimilarity($t1, $t2);
                if ($sim > $best) {
                    $best = $sim;
                }
            }
            $sumBest2 += $best;
        }

        // Dice/F1-style coverage + asymmetric containment (jika satu pihak menulis singkat "Parfume" dan pihak lain "parfum Mr. c")
        $cov1 = $sumBest1 / count($tokens1);
        $cov2 = $sumBest2 / count($tokens2);
        $avgCov = ($cov1 + $cov2) / 2;
        $maxCov = max($cov1, $cov2);

        $rawScore = ($avgCov * 0.55 + $maxCov * 0.45) * 100;

        if ($boostStrongMatch && count($matchedWords) > 0 && $maxCov >= 0.9) {
            $rawScore = max($rawScore, 85);
        }

        $score = (int) round(max(0, min(100, $rawScore)));
        $matchedWords = array_values(array_unique($matchedWords));

        if (count($matchedWords) > 0) {
            $sample = implode(', ', array_slice($matchedWords, 0, 5));
            $note   = "Kata kunci selaras: {$sample}.";
        } else {
            $note = 'Tidak ditemukan kecocokan kata kunci benda.';
        }

        return ['score' => $score, 'note' => $note];
    }

    private function areRelatedCategories(string $catA, string $catB): bool
    {
        foreach (self::RELATED_CATEGORIES as [$x, $y]) {
            if (($catA === $x && $catB === $y) || ($catA === $y && $catB === $x)) {
                return true;
            }
        }
        return false;
    }

    private function locationScore(Report $a, Report $b): array
    {
        $locA = trim((string) $a->location);
        $locB = trim((string) $b->location);
        $sameRegion = $a->region_id && $b->region_id && (int) $a->region_id === (int) $b->region_id;

        $distanceM = null;
        if ($a->latitude && $a->longitude && $b->latitude && $b->longitude) {
            $distanceM = $this->haversineMeters(
                (float) $a->latitude,
                (float) $a->longitude,
                (float) $b->latitude,
                (float) $b->longitude
            );
        }

        $locTextRes = $this->semanticSimilarity($locA, $locB, false);

        if ($distanceM !== null) {
            if ($distanceM <= 200) $distScore = 100;
            elseif ($distanceM <= 500) $distScore = 88;
            elseif ($distanceM <= 1500) $distScore = 72;
            elseif ($distanceM <= 3000) $distScore = 52;
            elseif ($distanceM <= 6000) $distScore = 30;
            else $distScore = 15;

            $score = (int) round(min(100, ($distScore * 0.7) + ($locTextRes['score'] * 0.3) + ($sameRegion ? 8 : 0)));
            $distLabel = $distanceM < 1000
                ? round($distanceM) . ' meter'
                : number_format($distanceM / 1000, 1) . ' km';
            $note = "Jarak koordinat sekitar {$distLabel}" . ($sameRegion ? ' · Kelurahan sama.' : ' · Lintas kelurahan.');
        } else {
            $score = (int) round(min(100, ($locTextRes['score'] * 0.7) + ($sameRegion ? 30 : 0)));
            $note  = $sameRegion
                ? 'Berada di kelurahan yang sama.'
                : 'Berada di kelurahan berbeda (pencocokan tetap berjalan lintas wilayah).';
        }

        return ['score' => $score, 'note' => $note];
    }

    private function dateScore(Report $a, Report $b): array
    {
        $dateA = $a->date ? \Carbon\Carbon::parse($a->date) : null;
        $dateB = $b->date ? \Carbon\Carbon::parse($b->date) : null;

        if (!$dateA || !$dateB) {
            return ['score' => null, 'note' => 'Tanggal tidak lengkap.'];
        }

        $diffDays = (int) abs($dateA->diffInDays($dateB));
        if ($diffDays === 0) $score = 100;
        elseif ($diffDays <= 2) $score = 90;
        elseif ($diffDays <= 5) $score = 75;
        elseif ($diffDays <= 14) $score = 55;
        elseif ($diffDays <= 30) $score = 35;
        else $score = 15;

        $note = $diffDays === 0
            ? 'Tanggal kejadian sama persis.'
            : "Selisih {$diffDays} hari antara tanggal hilang dan temuan.";

        return ['score' => $score, 'note' => $note];
    }

    private function scoreStatus(?float $score): string
    {
        if ($score === null) return 'na';
        if ($score >= 65) return 'high';
        if ($score >= 35) return 'medium';
        return 'low';
    }

    private function haversineMeters(float $lat1, float $lon1, float $lat2, float $lon2): float
    {
        $earthRadius = 6371000;
        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);
        $a = sin($dLat / 2) ** 2
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLon / 2) ** 2;
        return 2 * $earthRadius * asin(sqrt($a));
    }
}
