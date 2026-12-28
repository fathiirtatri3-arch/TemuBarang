import { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { motion } from 'framer-motion';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ScoreRing from '@/Components/ui/ScoreRing';
import { TypeBadge } from '@/Components/ui/StatusBadge';
import { Reveal, Stagger, StaggerItem, EASE } from '@/Components/ui/Motion';
import useSmartBack from '@/hooks/useSmartBack';

function statusPalette(status) {
    switch (status) {
        case 'high':
            return {
                stroke: '#1E6862',
                badge: 'bg-brand-50 text-brand-800 border-brand-300',
                bar: 'bg-brand-600',
                dot: 'bg-brand-600',
            };
        case 'medium':
            return {
                stroke: '#E3A21A',
                badge: 'bg-saffron-50 text-saffron-700 border-saffron-500/40',
                bar: 'bg-saffron-500',
                dot: 'bg-saffron-500',
            };
        case 'low':
            return {
                stroke: '#E11D48',
                badge: 'bg-rose-50 text-rose-800 border-rose-200',
                bar: 'bg-rose-500',
                dot: 'bg-rose-500',
            };
        default:
            return {
                stroke: '#C5C2B5',
                badge: 'bg-ink-100 text-ink-600 border-ink-200',
                bar: 'bg-ink-300',
                dot: 'bg-ink-400',
            };
    }
}

/** Garis penghubung horizontal SVG beranimasi dengan pil persentase di tengah */
function ConnectorBridge({ score, status, label = null, delay = 0.1 }) {
    const pal = statusPalette(status);
    const displayText = score !== null && score !== undefined ? `${Math.round(score)}%` : 'N/A';

    return (
        <div className="relative flex flex-col items-center justify-center w-full py-1">
            <div className="relative w-full flex items-center justify-center">
                <svg
                    className="w-full h-6 overflow-visible"
                    viewBox="0 0 240 24"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                >
                    <line
                        x1="8"
                        y1="12"
                        x2="232"
                        y2="12"
                        stroke="#DFDCD1"
                        strokeWidth="2"
                        strokeDasharray="4 4"
                    />
                    <motion.line
                        x1="8"
                        y1="12"
                        x2="232"
                        y2="12"
                        stroke={pal.stroke}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.85, delay, ease: EASE }}
                    />
                    <circle cx="8" cy="12" r="4" fill={pal.stroke} />
                    <circle cx="232" cy="12" r="4" fill={pal.stroke} />
                </svg>

                <span
                    className={`absolute px-3 py-0.5 rounded-full border text-xs font-extrabold tabular-nums shadow-xs ${pal.badge}`}
                >
                    {label ? `${label} ${displayText}` : displayText}
                </span>
            </div>
        </div>
    );
}

export default function MatchDetail() {
    const { userReport, matchedReport, breakdown, claimUrl } = usePage().props;
    const [lightbox, setLightbox] = useState(null);
    const { backUrl, backLabel, isFrom } = useSmartBack('/matches', 'Pencocokan AI');
    const openedFromAdminClaim = isFrom('/admin/claims');

    const summary = breakdown?.summary || {};
    const textFields = breakdown?.text_fields || [];
    const photoComponents = breakdown?.photo_components || [];
    const photoPros = breakdown?.photo_pros || [];
    const photoCons = breakdown?.photo_cons || [];
    const hasBothPhotos = Boolean(breakdown?.has_both_photos);

    const overallScore = Number(summary.score ?? 0);
    const textScore = Number(summary.text_score ?? 0);
    const photoScore = Number(summary.photo_score ?? 0);
    const imeiMatch = Boolean(summary.imei_match);

    const photoStatus = !hasBothPhotos
        ? 'na'
        : photoScore >= 65
            ? 'high'
            : photoScore >= 35
                ? 'medium'
                : 'low';

    const verdictText = imeiMatch
        ? 'Nomor IMEI Identik (100%)'
        : overallScore >= 65
            ? 'Kecocokan Tinggi — Sangat Mirip'
            : overallScore >= 35
                ? 'Kecocokan Menengah — Perlu Verifikasi Detail'
                : 'Kecocokan Rendah';

    return (
        <AuthenticatedLayout>
            <Head title={`Detail Pencocokan — ${userReport.item_name}`} />

            {/* Lightbox Foto */}
            {lightbox && (
                <div
                    className="fixed inset-0 z-50 bg-ink-950/90 backdrop-blur-xs flex items-center justify-center p-4"
                    onClick={() => setLightbox(null)}
                >
                    <div className="relative max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between text-white mb-2.5 px-1">
                            <span className="text-xs font-semibold truncate">{lightbox.title}</span>
                            <button
                                type="button"
                                onClick={() => setLightbox(null)}
                                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition"
                                aria-label="Tutup foto"
                            >
                                <span className="material-symbols-outlined text-[18px]">close</span>
                            </button>
                        </div>
                        <img
                            src={lightbox.src}
                            alt={lightbox.title}
                            className="w-full max-h-[80vh] object-contain rounded-xl bg-ink-900"
                        />
                    </div>
                </div>
            )}

            <div className="w-full px-5 sm:px-8 py-6 space-y-6">
                {/* Banner Ringkasan Skor Pencocokan */}
                <Reveal>
                    <section className="relative overflow-hidden rounded-xl bg-brand-900 text-white border border-brand-800 px-6 py-6 sm:px-7">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                            <div className="space-y-3">
                                <Link
                                    href={backUrl}
                                    className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-200 hover:text-white transition-colors"
                                >
                                    <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                                    Kembali ke {backLabel}
                                </Link>

                                <div className="flex items-center gap-4">
                                    <div className="bg-white rounded-xl p-2 shrink-0">
                                        <ScoreRing value={overallScore} size={62} />
                                    </div>
                                    <div>
                                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-saffron-500">
                                            <span className="w-1.5 h-1.5 rounded-full bg-saffron-500" />
                                            {verdictText}
                                        </span>
                                        <h1 className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight">
                                            Analisis Detail Pencocokan AI
                                        </h1>
                                        <p className="mt-1 text-xs text-brand-100/80 tabular-nums">
                                            {imeiMatch
                                                ? 'Skor 100% ditetapkan langsung karena nomor IMEI 15 digit identik.'
                                                : `Skor gabungan ${overallScore}% dihitung dari 50% kecocokan teks (${textScore}%) + 50% kecocokan visual foto (${photoScore}%).`}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                                {openedFromAdminClaim ? (
                                    <Link
                                        href={backUrl}
                                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-saffron-500 text-ink-950 text-xs font-bold hover:bg-saffron-500/90 transition-colors"
                                    >
                                        <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                                        <span>Kembali ke {backLabel}</span>
                                    </Link>
                                ) : (
                                    <>
                                        <Link
                                            href={`/reports/${userReport.id}`}
                                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-white/10 border border-white/20 text-white text-xs font-semibold hover:bg-white/20 transition-colors"
                                        >
                                            Laporan Saya (#{userReport.id})
                                        </Link>
                                        <Link
                                            href={claimUrl}
                                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-saffron-500 text-ink-950 text-xs font-bold hover:bg-saffron-500/90 transition-colors"
                                        >
                                            <span>Lanjut ke Detail &amp; Klaim</span>
                                            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                                        </Link>
                                    </>
                                )}
                            </div>
                        </div>
                    </section>
                </Reveal>

                {/* BAGIAN 1: Studio Perbandingan Foto + Garis Penghubung + Rincian CV/CNN */}
                <Reveal delay={0.08}>
                    <section className="panel overflow-hidden">
                        <div className="panel-head">
                            <div>
                                <h2 className="text-[15px] font-bold text-ink-950">Perbandingan Visual Foto</h2>
                                <p className="text-xs text-ink-500 mt-0.5">
                                    Klik foto untuk memperbesar · Analisis menggunakan MobileNetV2 ONNX &amp; OpenCV (HSV, HOG, AKAZE, ORB)
                                </p>
                            </div>
                            <span
                                className={`px-2.5 py-1 rounded-md border text-xs font-bold tabular-nums ${
                                    statusPalette(photoStatus).badge
                                }`}
                            >
                                Skor Foto: {hasBothPhotos ? `${photoScore}%` : 'N/A'}
                            </span>
                        </div>

                        <div className="p-5 sm:p-6">
                            {/* Grid Foto Kiri <-> Garis Penghubung <-> Foto Kanan */}
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                                {/* Foto Laporan Anda */}
                                <div className="lg:col-span-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-[11px] font-bold uppercase tracking-wider text-ink-500">
                                            Laporan Anda (#{userReport.id})
                                        </span>
                                        <TypeBadge type={userReport.type} />
                                    </div>
                                    <div
                                        onClick={() =>
                                            userReport.photo &&
                                            setLightbox({
                                                src: `/storage/${userReport.photo}`,
                                                title: `Laporan Anda: ${userReport.item_name}`,
                                            })
                                        }
                                        className={`relative aspect-[4/3] rounded-xl overflow-hidden border border-ink-200 bg-ink-100 ${
                                            userReport.photo ? 'cursor-zoom-in group' : ''
                                        }`}
                                    >
                                        {userReport.photo ? (
                                            <img
                                                src={`/storage/${userReport.photo}`}
                                                alt={userReport.item_name}
                                                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex flex-col items-center justify-center text-ink-400">
                                                <span className="material-symbols-outlined text-4xl">image_not_supported</span>
                                                <span className="text-xs mt-1">Tanpa foto</span>
                                            </div>
                                        )}
                                    </div>
                                    <div className="mt-2.5">
                                        <div className="text-sm font-bold text-ink-950 truncate">{userReport.item_name}</div>
                                        <div className="text-xs text-ink-500 truncate">
                                            {userReport.location}{userReport.region ? `, ${userReport.region}` : ''}
                                        </div>
                                    </div>
                                </div>

                                {/* Garis Penghubung Foto di Tengah */}
                                <div className="lg:col-span-4 flex flex-col items-center justify-center px-2">
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-500 mb-2">
                                        Kemiripan Visual
                                    </span>
                                    <ConnectorBridge
                                        score={hasBothPhotos ? photoScore : null}
                                        status={photoStatus}
                                        label="Foto"
                                        delay={0.15}
                                    />
                                    <p className="mt-2 text-[11px] text-center text-ink-500 max-w-xs leading-relaxed">
                                        {hasBothPhotos
                                            ? 'Dihitung dari kemiripan semantik objek, warna dominan, siluet bentuk, dan detail permukaan.'
                                            : 'Salah satu laporan tidak memiliki foto sehingga skor visual tidak dapat dihitung.'}
                                    </p>
                                </div>

                                {/* Foto Kandidat Cocok */}
                                <div className="lg:col-span-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-[11px] font-bold uppercase tracking-wider text-brand-700">
                                            Kandidat Cocok (#{matchedReport.id})
                                        </span>
                                        <TypeBadge type={matchedReport.type} />
                                    </div>
                                    <div
                                        onClick={() =>
                                            matchedReport.photo &&
                                            setLightbox({
                                                src: `/storage/${matchedReport.photo}`,
                                                title: `Kandidat: ${matchedReport.item_name}`,
                                            })
                                        }
                                        className={`relative aspect-[4/3] rounded-xl overflow-hidden border border-brand-300 bg-ink-100 ${
                                            matchedReport.photo ? 'cursor-zoom-in group' : ''
                                        }`}
                                    >
                                        {matchedReport.photo ? (
                                            <img
                                                src={`/storage/${matchedReport.photo}`}
                                                alt={matchedReport.item_name}
                                                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex flex-col items-center justify-center text-ink-400">
                                                <span className="material-symbols-outlined text-4xl">image_not_supported</span>
                                                <span className="text-xs mt-1">Tanpa foto</span>
                                            </div>
                                        )}
                                        {matchedReport.photo_blurred && (
                                            <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-ink-950/80 text-white text-[10.5px] font-semibold">
                                                <span className="material-symbols-outlined text-[13px]">visibility_off</span>
                                                Disamarkan (AI analisis foto asli)
                                            </span>
                                        )}
                                    </div>
                                    <div className="mt-2.5">
                                        <div className="text-sm font-bold text-ink-950 truncate">{matchedReport.item_name}</div>
                                        <div className="text-xs text-ink-500 truncate">
                                            {matchedReport.location}{matchedReport.region ? `, ${matchedReport.region}` : ''}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Rincian 5 Komponen Computer Vision / CNN */}
                            {photoComponents.length > 0 && (
                                <div className="mt-7 pt-6 border-t border-ink-200 space-y-5">
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-ink-500">
                                        Rincian Komponen Analisis Foto AI
                                    </h3>

                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5">
                                        {photoComponents.map((comp, i) => {
                                            const pal = statusPalette(comp.status);
                                            return (
                                                <div
                                                    key={comp.key}
                                                    className="p-3.5 rounded-lg bg-ink-50/70 border border-ink-200 flex flex-col"
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="text-[11px] font-bold text-ink-800 leading-snug">
                                                            {comp.label}
                                                        </span>
                                                        <span className="text-sm font-extrabold text-ink-950 tabular-nums shrink-0">
                                                            {comp.score}%
                                                        </span>
                                                    </div>
                                                    <div className="mt-2 h-1.5 w-full rounded-full bg-ink-200 overflow-hidden">
                                                        <motion.div
                                                            className={`h-full rounded-full ${pal.bar}`}
                                                            initial={{ width: 0 }}
                                                            animate={{ width: `${Math.max(comp.score, 4)}%` }}
                                                            transition={{ duration: 0.85, delay: 0.1 + i * 0.06, ease: EASE }}
                                                        />
                                                    </div>
                                                    <p className="mt-2 text-[11px] text-ink-600 leading-relaxed">
                                                        {comp.note}
                                                    </p>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Ringkasan Bagian Cocok vs Kurang Cocok */}
                                    {(photoPros.length > 0 || photoCons.length > 0) && (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="p-4 rounded-lg bg-brand-50/60 border border-brand-200/80">
                                                <div className="flex items-center gap-2 text-xs font-bold text-brand-800">
                                                    <span className="material-symbols-outlined text-[17px]">check_circle</span>
                                                    Bagian Foto yang Kuat / Cocok
                                                </div>
                                                {photoPros.length === 0 ? (
                                                    <p className="mt-2 text-xs text-ink-600">
                                                        Belum ada komponen visual dengan skor tinggi (≥65%).
                                                    </p>
                                                ) : (
                                                    <ul className="mt-2 space-y-1.5 text-xs text-ink-700">
                                                        {photoPros.map((line, idx) => (
                                                            <li key={idx} className="flex items-start gap-2">
                                                                <span className="w-1.5 h-1.5 rounded-full bg-brand-600 mt-1.5 shrink-0" />
                                                                <span className="leading-relaxed">{line}</span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </div>

                                            <div className="p-4 rounded-lg bg-saffron-50/70 border border-saffron-500/30">
                                                <div className="flex items-center gap-2 text-xs font-bold text-saffron-700">
                                                    <span className="material-symbols-outlined text-[17px]">info</span>
                                                    Bagian Foto yang Kurang Cocok / Perlu Dicek
                                                </div>
                                                {photoCons.length === 0 ? (
                                                    <p className="mt-2 text-xs text-ink-600">
                                                        Seluruh komponen visual foto berada pada tingkat kecocokan menengah hingga tinggi.
                                                    </p>
                                                ) : (
                                                    <ul className="mt-2 space-y-1.5 text-xs text-ink-700">
                                                        {photoCons.map((line, idx) => (
                                                            <li key={idx} className="flex items-start gap-2">
                                                                <span className="w-1.5 h-1.5 rounded-full bg-saffron-500 mt-1.5 shrink-0" />
                                                                <span className="leading-relaxed">{line}</span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </section>
                </Reveal>

                {/* BAGIAN 2: Perbandingan Detail Atribut & Deskripsi dengan Garis Penghubung */}
                <Reveal delay={0.14}>
                    <section className="panel overflow-hidden">
                        <div className="panel-head">
                            <div>
                                <h2 className="text-[15px] font-bold text-ink-950">
                                    Perbandingan Rinci Deskripsi &amp; Atribut
                                </h2>
                                <p className="text-xs text-ink-500 mt-0.5">
                                    Garis penghubung menampilkan persentase kecocokan tiap kolom antara laporan Anda dan kandidat
                                </p>
                            </div>
                            <span className="px-2.5 py-1 rounded-md border border-brand-200 bg-brand-50 text-brand-800 text-xs font-bold tabular-nums">
                                Skor Teks Sistem: {textScore}%
                            </span>
                        </div>

                        {/* Header Kolom Desktop */}
                        <div className="hidden lg:grid grid-cols-12 gap-4 px-6 py-2.5 bg-ink-50 border-b border-ink-200 text-[11px] font-bold uppercase tracking-wider text-ink-500">
                            <div className="col-span-4">Laporan Anda (#{userReport.id})</div>
                            <div className="col-span-4 text-center">Garis Penghubung &amp; Kecocokan</div>
                            <div className="col-span-4 text-right">Kandidat Cocok (#{matchedReport.id})</div>
                        </div>

                        <Stagger className="divide-y divide-ink-200" step={0.05} delay={0.18}>
                            {textFields.map((field, idx) => (
                                <StaggerItem
                                    key={field.key}
                                    className="px-5 sm:px-6 py-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center hover:bg-ink-50/40 transition-colors"
                                >
                                    {/* Kiri: Laporan Anda */}
                                    <div className="lg:col-span-4">
                                        <div className="text-[11px] font-bold uppercase tracking-wider text-brand-700">
                                            {field.label}
                                        </div>
                                        <p className="mt-1 text-sm font-medium text-ink-950 leading-relaxed break-words">
                                            {field.value_a}
                                        </p>
                                    </div>

                                    {/* Tengah: Garis Penghubung SVG + Persentase + Penjelasan */}
                                    <div className="lg:col-span-4 flex flex-col items-center">
                                        <ConnectorBridge
                                            score={field.score}
                                            status={field.status}
                                            delay={0.12 + idx * 0.05}
                                        />
                                        <p className="mt-1 text-[11px] text-center text-ink-500 leading-snug">
                                            {field.note}
                                        </p>
                                    </div>

                                    {/* Kanan: Kandidat Cocok */}
                                    <div className="lg:col-span-4 lg:text-right">
                                        <div className="lg:hidden text-[11px] font-bold uppercase tracking-wider text-ink-400">
                                            Kandidat · {field.label}
                                        </div>
                                        <p className="mt-1 lg:mt-0 text-sm font-medium text-ink-950 leading-relaxed break-words">
                                            {field.value_b}
                                        </p>
                                    </div>
                                </StaggerItem>
                            ))}
                        </Stagger>

                        {/* Footer Aksi */}
                        <div className="px-6 py-4 bg-ink-50 border-t border-ink-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <p className="text-xs text-ink-600">
                                Merasa barang ini memang milik Anda? Lanjutkan ke halaman detail laporan untuk mengajukan klaim resmi ke kantor kelurahan.
                            </p>
                            <div className="flex items-center gap-2.5 shrink-0">
                                <Link
                                    href="/matches"
                                    className="px-4 py-2 rounded-lg border border-ink-200 bg-white text-ink-800 text-xs font-semibold hover:bg-ink-100 transition-colors"
                                >
                                    Kembali
                                </Link>
                                <Link
                                    href={claimUrl}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-700 text-white text-xs font-semibold hover:bg-brand-800 transition-colors"
                                >
                                    <span>Lanjut ke Detail &amp; Klaim</span>
                                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                                </Link>
                            </div>
                        </div>
                    </section>
                </Reveal>
            </div>
        </AuthenticatedLayout>
    );
}
