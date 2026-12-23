import { useState, useEffect } from 'react';
import { Head, usePage, Link } from '@inertiajs/react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LuX,
    LuSearch,
    LuPackage,
    LuSearchX,
    LuScanSearch,
    LuPalette,
    LuCalendar,
    LuMapPin,
    LuUser,
    LuTag,
    LuArrowUpRight,
    LuGitCompareArrows,
    LuArrowLeft,
} from 'react-icons/lu';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ScoreRing from '@/Components/ui/ScoreRing';
import { TypeBadge } from '@/Components/ui/StatusBadge';
import { EASE } from '@/Components/ui/Motion';
import useSmartBack from '@/hooks/useSmartBack';

export default function MatchResult() {
    const { reportId: idFromProps } = usePage().props;
    const [matches, setMatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [reportInfo, setReportInfo] = useState(null);
    const [toast, setToast] = useState({ show: false, message: '', type: 'info' });

    const id = idFromProps ?? (typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('id')
        : null);

    const reportId = id;
    const { backUrl, backLabel } = useSmartBack(reportId ? `/reports/${reportId}` : '/matches', reportId ? 'Detail Laporan' : 'Pencocokan AI');

    const showToast = (message, type = 'info') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: '', type: 'info' }), 3000);
    };

    const formatDate = (date) => {
        if (!date) return '—';
        return new Date(date).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    };

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const [reportResponse, matchResponse] = await Promise.all([
                    fetch(`/api/reports/${reportId}`, { credentials: 'include' }),
                    fetch(`/api/reports/${reportId}/match`, { credentials: 'include' }),
                ]);

                if (reportResponse.ok) {
                    const reportData = await reportResponse.json();
                    setReportInfo(reportData.data || reportData);
                }

                if (matchResponse.ok) {
                    const matchData = await matchResponse.json();
                    setMatches(Array.isArray(matchData) ? matchData : (matchData.data || []));
                }
            } catch {
                showToast('Gagal memuat data pencocokan.', 'error');
            } finally {
                setLoading(false);
            }
        };

        if (reportId) {
            fetchData();
        } else {
            setLoading(false);
        }
    }, [reportId]);

    const getScoreMeta = (score) => {
        if (score >= 80) {
            return {
                label: 'Kecocokan Tinggi',
                bar: 'border-l-emerald-600',
                tag: 'text-emerald-700',
            };
        }
        if (score >= 60) {
            return {
                label: 'Kecocokan Menengah',
                bar: 'border-l-saffron-500',
                tag: 'text-saffron-700',
            };
        }
        return {
            label: 'Perlu Verifikasi',
            bar: 'border-l-ink-400',
            tag: 'text-ink-600',
        };
    };

    return (
        <AuthenticatedLayout>
            <Head title="Hasil Pencocokan AI" />

            {/* Toast */}
            <AnimatePresence>
                {toast.show && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className={`fixed top-20 right-6 z-[60] bg-white border border-ink-200 border-l-[3px] px-4 py-3 rounded-lg shadow-lg text-xs font-semibold text-ink-900 ${
                            toast.type === 'error' ? 'border-l-rose-600' : 'border-l-brand-700'
                        }`}
                    >
                        {toast.message}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Backdrop Dialog */}
            <div className="fixed inset-0 z-50 bg-ink-950/55 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6">
                <motion.div
                    initial={{ opacity: 0, y: 12, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.25, ease: EASE }}
                    className="w-full max-w-3xl max-h-[88vh] bg-white border border-ink-200 rounded-xl overflow-hidden flex flex-col shadow-xl"
                >
                    {/* Top 3px civic accent bar */}
                    <div className="h-[3px] w-full bg-brand-800 shrink-0" />

                    {/* Dialog Header */}
                    <div className="px-6 py-4 border-b border-ink-200 flex items-start justify-between gap-4 shrink-0 bg-canvas/50">
                        <div className="min-w-0">
                            <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-brand-700">
                                Analisis Pencocokan AI {reportId ? `· REG #${reportId}` : ''}
                            </p>
                            <h2 className="mt-0.5 text-lg sm:text-xl font-extrabold text-ink-950 tracking-tight truncate">
                                {reportInfo?.item_name ? `Kandidat untuk "${reportInfo.item_name}"` : 'Hasil Pencocokan'}
                            </h2>
                            <p className="text-xs text-ink-500 mt-0.5">
                                {loading
                                    ? 'Menganalisis kemiripan teks, lokasi, dan visual foto lintas 4 kelurahan...'
                                    : matches.length > 0
                                        ? `Ditemukan ${matches.length} kandidat laporan yang memiliki kemiripan.`
                                        : 'Belum ditemukan kandidat laporan yang cocok saat ini.'}
                            </p>
                        </div>

                        <Link
                            href={backUrl}
                            className="p-2 rounded-lg border border-ink-200 bg-white text-ink-500 hover:text-ink-950 hover:bg-canvas transition-colors shrink-0"
                            aria-label="Tutup dialog"
                        >
                            <LuX className="w-4 h-4" />
                        </Link>
                    </div>

                    {/* Dialog Scrollable Body */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-canvas/35">
                        {loading ? (
                            <div className="py-16 text-center">
                                <div className="relative w-14 h-14 mx-auto mb-4">
                                    <div className="w-14 h-14 rounded-full border-2 border-ink-200 border-t-brand-700 animate-spin" />
                                    <div className="absolute inset-0 flex items-center justify-center text-brand-700">
                                        <LuScanSearch className="w-5 h-5" />
                                    </div>
                                </div>
                                <h3 className="text-sm font-bold text-ink-950">Memindai Kandidat Kecocokan</h3>
                                <p className="text-xs text-ink-500 mt-1 max-w-xs mx-auto">
                                    Membandingkan deskripsi, koordinat lokasi, dan fitur visual foto.
                                </p>
                            </div>
                        ) : matches.length === 0 ? (
                            <div className="panel px-6 py-12 text-center">
                                <div className="w-12 h-12 rounded-lg bg-canvas border border-ink-200 mx-auto mb-3.5 flex items-center justify-center text-ink-400">
                                    <LuSearchX className="w-5 h-5" />
                                </div>
                                <h3 className="text-base font-bold text-ink-950">Belum Ada Kecocokan</h3>
                                <p className="text-xs text-ink-500 mt-1 max-w-sm mx-auto leading-relaxed">
                                    Sistem akan terus memantau laporan baru di seluruh kelurahan Sambikerep dan mengirim notifikasi otomatis bila ada kandidat cocok.
                                </p>
                                <Link
                                    href={reportId ? `/reports/${reportId}` : '/reports'}
                                    className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-800 text-white text-xs font-semibold hover:bg-brand-900 transition-colors"
                                >
                                    <LuArrowLeft className="w-3.5 h-3.5" />
                                    <span>Kembali ke Laporan</span>
                                </Link>
                            </div>
                        ) : (
                            matches.map((match, idx) => {
                                const matchedId = match.matched_report_id || match.id;
                                const matchedName = match.item_name || match.matched_report_name || 'Barang Kandidat';
                                const matchedType = match.type || match.matched_report_type || 'found';
                                const matchedPhoto = match.photo || match.matched_photo;
                                const score = Math.round(match.match_score || 0);
                                const scoreMeta = getScoreMeta(score);

                                return (
                                    <article
                                        key={matchedId || idx}
                                        className={`panel overflow-hidden border-l-[3px] ${scoreMeta.bar}`}
                                    >
                                        {/* Candidate Header Strip */}
                                        <div className="px-4 py-2.5 bg-canvas/50 border-b border-ink-100 flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-[11px] font-mono font-semibold text-ink-500 tabular-nums">
                                                    REG #{matchedId}
                                                </span>
                                                <TypeBadge type={matchedType} />
                                                <span className={`text-[11px] font-bold ${scoreMeta.tag}`}>
                                                    · {scoreMeta.label}
                                                </span>
                                            </div>
                                            <span className="text-[11px] font-semibold text-ink-400 tabular-nums">
                                                Kandidat #{idx + 1}
                                            </span>
                                        </div>

                                        {/* Candidate Content */}
                                        <div className="p-4 sm:p-5">
                                            <div className="flex flex-col sm:flex-row gap-4 items-start">
                                                {/* Photo */}
                                                <div className="w-full sm:w-32 h-32 rounded-lg overflow-hidden border border-ink-200 bg-canvas shrink-0">
                                                    {matchedPhoto ? (
                                                        <img
                                                            src={`/storage/${matchedPhoto}`}
                                                            alt={matchedName}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-ink-400">
                                                            {matchedType === 'lost' ? (
                                                                <LuSearch className="w-5 h-5" />
                                                            ) : (
                                                                <LuPackage className="w-5 h-5" />
                                                            )}
                                                            <span className="text-[10px]">Tanpa foto</span>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Details + ScoreRing */}
                                                <div className="flex-1 min-w-0 w-full">
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div className="min-w-0">
                                                            <h3 className="text-base font-extrabold text-ink-950 leading-snug">
                                                                {matchedName}
                                                            </h3>
                                                            <div className="mt-1 inline-flex items-center gap-1.5 text-xs text-ink-500">
                                                                <LuTag className="w-3.5 h-3.5 text-ink-400" />
                                                                <span>{match.category || match.matched_category || 'Tanpa kategori'}</span>
                                                            </div>
                                                        </div>
                                                        <div className="shrink-0">
                                                            <ScoreRing value={score} size={52} />
                                                        </div>
                                                    </div>

                                                    <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-ink-600">
                                                        <div className="flex items-center gap-1.5">
                                                            <LuPalette className="w-3.5 h-3.5 text-brand-700 shrink-0" />
                                                            <span className="truncate">{match.color || match.matched_color || '—'}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 tabular-nums">
                                                            <LuCalendar className="w-3.5 h-3.5 text-brand-700 shrink-0" />
                                                            <span>{formatDate(match.date || match.matched_date)}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <LuMapPin className="w-3.5 h-3.5 text-brand-700 shrink-0" />
                                                            <span className="truncate">{match.location || match.matched_location || '—'}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <LuUser className="w-3.5 h-3.5 text-brand-700 shrink-0" />
                                                            <span className="truncate">
                                                                {match.user?.name || match.matched_user?.name || 'Warga'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Side-by-side Descriptions */}
                                            {match.description && match.matched_description && (
                                                <div className="mt-4 pt-4 border-t border-ink-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                    <div className="p-3 rounded-lg bg-canvas/70 border border-ink-200/80">
                                                        <span className="block text-[10px] font-bold uppercase tracking-[0.1em] text-ink-400 mb-1">
                                                            Deskripsi Laporan Anda
                                                        </span>
                                                        <p className="text-xs text-ink-700 leading-relaxed">
                                                            {match.description}
                                                        </p>
                                                    </div>
                                                    <div className="p-3 rounded-lg bg-canvas/70 border border-ink-200/80">
                                                        <span className="block text-[10px] font-bold uppercase tracking-[0.1em] text-ink-400 mb-1">
                                                            Deskripsi Kandidat
                                                        </span>
                                                        <p className="text-xs text-ink-700 leading-relaxed">
                                                            {match.matched_description}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Candidate Actions */}
                                            <div className="mt-4 pt-3.5 border-t border-ink-100 flex flex-wrap items-center justify-end gap-2">
                                                {reportId && matchedId && (
                                                    <Link
                                                        href={`/matches/${reportId}/${matchedId}`}
                                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-800 text-white text-xs font-semibold hover:bg-brand-900 transition-colors"
                                                    >
                                                        <LuGitCompareArrows className="w-3.5 h-3.5" />
                                                        <span>Detail Pencocokan</span>
                                                    </Link>
                                                )}
                                                {matchedId && (
                                                    <Link
                                                        href={`/reports/${matchedId}${reportId ? `?lost_report_id=${reportId}` : ''}`}
                                                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-ink-200 bg-white text-xs font-semibold text-ink-800 hover:bg-canvas transition-colors"
                                                    >
                                                        <span>Buka Laporan</span>
                                                        <LuArrowUpRight className="w-3.5 h-3.5" />
                                                    </Link>
                                                )}
                                            </div>
                                        </div>
                                    </article>
                                );
                            })
                        )}
                    </div>

                    {/* Dialog Footer */}
                    <div className="px-6 py-3.5 bg-white border-t border-ink-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
                        <Link
                            href={backUrl}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-ink-200 text-xs font-semibold text-ink-700 hover:bg-canvas transition-colors"
                        >
                            <LuArrowLeft className="w-3.5 h-3.5" />
                            <span>Kembali ke {backLabel}</span>
                        </Link>
                        <Link
                            href="/matches"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-900 transition-colors"
                        >
                            <span>Lihat semua pencocokan AI</span>
                            <LuArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                </motion.div>
            </div>
        </AuthenticatedLayout>
    );
}
