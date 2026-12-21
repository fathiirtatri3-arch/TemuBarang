<?php

namespace App\Services;

use App\Models\Report;
use Illuminate\Support\Facades\Storage;

/**
 * Satu-satunya tempat perhitungan skor kecocokan.
 * Dipakai oleh halaman Pencocokan, modal "Cari Kecocokan", dan notifikasi
 * kecocokan, sehingga angka persentase selalu sama di semua tempat.
 *
 * Skor akhir = 50% skor teks + 50% skor foto.
 */
class MatchScoreService
{
    /** Skor akhir minimal agar notifikasi kecocokan dikirim */
    public const NOTIFY_THRESHOLD = 60;

    private ImageMatchingService $imageService;

    public function __construct(ImageMatchingService $imageService)
    {
        $this->imageService = $imageService;
    }

    /**
     * Skor teks 0-100:
     * nama saling mengandung = 20 poin, kategori sama = 20 poin,
     * warna saling mengandung = 10 poin, lalu dikali 2 (maksimal 100).
     */
    public function textScore(Report $a, Report $b): array
    {
        $points   = 0;
        $criteria = [];

        $name1 = strtolower(trim((string) $a->item_name));
        $name2 = strtolower(trim((string) $b->item_name));
        if ($name1 !== '' && $name2 !== '' &&
            (str_contains($name1, $name2) || str_contains($name2, $name1))) {
            $points += 20;
            $criteria[] = 'name';
        }

        if (!empty($a->category) && !empty($b->category) &&
            strtolower($a->category) === strtolower($b->category)) {
            $points += 20;
            $criteria[] = 'category';
        }

        if (!empty($a->color) && !empty($b->color)) {
            $c1 = strtolower(trim($a->color));
            $c2 = strtolower(trim($b->color));
            if ($c1 !== '' && $c2 !== '' &&
                (str_contains($c1, $c2) || str_contains($c2, $c1))) {
                $points += 10;
                $criteria[] = 'color';
            }
        }

        return ['score' => min($points * 2, 100), 'criteria' => $criteria];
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

        // Urutan dibuat tetap (id kecil dulu) supaya hasil cache selalu konsisten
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
     * Foto yang dipakai AI. Untuk foto yang disamarkan, AI memakai ORIGINAL di disk privat
     * (publik hanya melihat versi buram).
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
     * Skor akhir + rinciannya.
     */
    public function score(Report $a, Report $b): array
    {
        // Nomor seri/IMEI yang sama = bukti kepemilikan paling kuat.
        // Langsung 100% tanpa perlu melihat nama atau foto.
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

        $text  = $this->textScore($a, $b);
        $photo = $this->photoScore($a, $b);

        $final = round(($text['score'] * 0.50) + ($photo * 0.50), 2);

        return [
            'score'            => $final,
            'text_score'       => $text['score'],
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

        // 1. Rincian per atribut teks
        $fields = [];

        // Nama Barang
        $nameA = trim((string) $a->item_name);
        $nameB = trim((string) $b->item_name);
        $nameRes = $this->textSimilarityDetail($nameA, $nameB, true);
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
        $catScore = ($catA === '' || $catB === '') ? null : ($catSame ? 100 : 0);
        $fields[] = [
            'key'     => 'category',
            'label'   => 'Kategori',
            'value_a' => $catA !== '' ? $catA : '-',
            'value_b' => $catB !== '' ? $catB : '-',
            'score'   => $catScore,
            'status'  => $catScore === null ? 'na' : ($catSame ? 'high' : 'low'),
            'note'    => $catScore === null
                ? 'Salah satu laporan belum mencantumkan kategori.'
                : ($catSame ? 'Kategori barang identik.' : 'Kategori berbeda — periksa kemungkinan salah pilih kategori.'),
        ];

        // Warna
        $colA = trim((string) $a->color);
        $colB = trim((string) $b->color);
        if ($colA === '' || $colB === '') {
            $colScore = null;
            $colNote  = 'Salah satu laporan tidak mencantumkan warna.';
        } else {
            $colRes   = $this->textSimilarityDetail($colA, $colB, true);
            $colScore = $colRes['score'];
            $colNote  = $colScore >= 80
                ? 'Warna yang dilaporkan selaras.'
                : ($colScore >= 40 ? 'Kemiripan warna parsial.' : 'Warna yang ditulis berbeda.');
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

        // Lokasi & Wilayah (+ jarak Haversine jika koordinat tersedia)
        $locA = trim((string) $a->location);
        $locB = trim((string) $b->location);
        $regA = $a->region?->name;
        $regB = $b->region?->name;
        $locDisplayA = $locA . ($regA ? " ({$regA})" : '');
        $locDisplayB = $locB . ($regB ? " ({$regB})" : '');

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

        $locTextRes = $this->textSimilarityDetail($locA, $locB, false);
        if ($distanceM !== null) {
            if ($distanceM <= 200) $distScore = 100;
            elseif ($distanceM <= 500) $distScore = 88;
            elseif ($distanceM <= 1500) $distScore = 72;
            elseif ($distanceM <= 3000) $distScore = 52;
            elseif ($distanceM <= 6000) $distScore = 30;
            else $distScore = 15;

            $locScore = (int) round(min(100, ($distScore * 0.7) + ($locTextRes['score'] * 0.3) + ($sameRegion ? 8 : 0)));
            $distLabel = $distanceM < 1000
                ? round($distanceM) . ' meter'
                : number_format($distanceM / 1000, 1) . ' km';
            $locNote = "Jarak koordinat sekitar {$distLabel}" . ($sameRegion ? ' · Kelurahan sama.' : ' · Lintas kelurahan.');
        } else {
            $locScore = (int) round(min(100, ($locTextRes['score'] * 0.7) + ($sameRegion ? 30 : 0)));
            $locNote  = $sameRegion
                ? 'Berada di kelurahan yang sama.'
                : 'Berada di kelurahan berbeda (pencocokan tetap berjalan lintas wilayah).';
        }
        $fields[] = [
            'key'     => 'location',
            'label'   => 'Lokasi & Wilayah',
            'value_a' => trim($locDisplayA) !== '' ? $locDisplayA : '-',
            'value_b' => trim($locDisplayB) !== '' ? $locDisplayB : '-',
            'score'   => $locScore,
            'status'  => $this->scoreStatus($locScore),
            'note'    => $locNote,
        ];

        // Deskripsi
        $descA = trim((string) $a->description);
        $descB = trim((string) $b->description);
        if ($descA === '' || $descB === '') {
            $descScore = null;
            $descNote  = 'Salah satu laporan belum memiliki deskripsi tambahan.';
        } else {
            $descRes   = $this->textSimilarityDetail($descA, $descB, false);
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
        if ($dateA && $dateB) {
            $diffDays = (int) abs($dateA->diffInDays($dateB));
            if ($diffDays === 0) $dateScore = 100;
            elseif ($diffDays <= 2) $dateScore = 90;
            elseif ($diffDays <= 5) $dateScore = 75;
            elseif ($diffDays <= 14) $dateScore = 55;
            elseif ($diffDays <= 30) $dateScore = 35;
            else $dateScore = 15;

            $dateNote = $diffDays === 0
                ? 'Tanggal kejadian sama persis.'
                : "Selisih {$diffDays} hari antara tanggal hilang dan temuan.";
        } else {
            $dateScore = null;
            $dateNote  = 'Tanggal tidak lengkap.';
        }
        $fields[] = [
            'key'     => 'date',
            'label'   => 'Tanggal Kejadian',
            'value_a' => $dateA ? $dateA->translatedFormat('d M Y') : '-',
            'value_b' => $dateB ? $dateB->translatedFormat('d M Y') : '-',
            'score'   => $dateScore,
            'status'  => $this->scoreStatus($dateScore),
            'note'    => $dateNote,
        ];

        // IMEI (khusus Elektronik atau jika ada IMEI)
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

        // 2. Rincian Computer Vision & CNN Foto (live compare untuk dapat sub-skor lengkap)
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
                        'label' => 'Komposisi Warna (HSV Histogram)',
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

    private function textSimilarityDetail(string $a, string $b, bool $boostSubstring): array
    {
        $n1 = strtolower(trim(preg_replace('/[^\p{L}\p{N}\s]+/u', ' ', $a)));
        $n2 = strtolower(trim(preg_replace('/[^\p{L}\p{N}\s]+/u', ' ', $b)));

        if ($n1 === '' || $n2 === '') {
            return ['score' => 0, 'note' => 'Data teks belum lengkap.'];
        }

        if ($n1 === $n2) {
            return ['score' => 100, 'note' => 'Teks identik persis.'];
        }

        $tokens1 = array_values(array_unique(array_filter(explode(' ', $n1), fn ($w) => mb_strlen($w) >= 2)));
        $tokens2 = array_values(array_unique(array_filter(explode(' ', $n2), fn ($w) => mb_strlen($w) >= 2)));
        $common  = array_values(array_intersect($tokens1, $tokens2));
        $union   = array_values(array_unique(array_merge($tokens1, $tokens2)));

        $jaccard = count($union) > 0 ? (count($common) / count($union)) * 100 : 0;
        similar_text($n1, $n2, $charPct);

        $score = (int) round(($jaccard * 0.6) + ($charPct * 0.4));
        if ($boostSubstring && (str_contains($n1, $n2) || str_contains($n2, $n1))) {
            $score = max($score, 90);
        }
        $score = max(0, min(100, $score));

        if (count($common) > 0) {
            $sample = implode(', ', array_slice($common, 0, 5));
            $note   = "Kata kunci bersama: {$sample}.";
        } elseif ($score >= 40) {
            $note = 'Terdapat kemiripan ejaan atau pola kata.';
        } else {
            $note = 'Tidak ditemukan kata kunci yang sama persis.';
        }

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