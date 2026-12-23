import { useState, useEffect, useMemo } from 'react';
import { Head, usePage, router, Link } from '@inertiajs/react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LuSearch,
    LuX,
    LuClock3,
    LuCircleCheck,
    LuCircleX,
    LuMapPin,
    LuPackage,
    LuInbox,
    LuArrowUpRight,
    LuChevronLeft,
    LuChevronRight,
    LuCheck,
    LuBan,
} from 'react-icons/lu';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AnimatedNumber from '@/Components/ui/AnimatedNumber';
import { Reveal, EASE } from '@/Components/ui/Motion';

function ClaimStatusTag({ status }) {
    const map = {
        pending: { label: 'Menunggu', Icon: LuClock3, cls: 'text-saffron-600' },
        approved: { label: 'Disetujui', Icon: LuCircleCheck, cls: 'text-emerald-700' },
        rejected: { label: 'Ditolak', Icon: LuCircleX, cls: 'text-rose-600' },
    };
    const meta = map[status] || { label: status, Icon: LuClock3, cls: 'text-ink-500' };
    const Icon = meta.Icon;
    return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-canvas/80 border border-ink-200/90 text-[11px] font-semibold text-ink-800 whitespace-nowrap">
            <Icon className={`w-3.5 h-3.5 shrink-0 ${meta.cls}`} strokeWidth={2.2} />
            <span>{meta.label}</span>
        </span>
    );
}

export default function AdminClaims() {
    const { claims = [], stats = {} } = usePage().props;
    const [filter, setFilter] = useState('all');
    const [selectedClaim, setSelectedClaim] = useState(null);
    const [adminNote, setAdminNote] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [processing, setProcessing] = useState(false);

    const itemsPerPage = 10;

    useEffect(() => {
        setCurrentPage(1);
    }, [filter, searchTerm]);

    const filteredClaims = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        return claims.filter((claim) => {
            const matchesStatus = filter === 'all' || claim.status === filter;
            const matchesSearch =
                !q ||
                (claim.report?.item_name || '').toLowerCase().includes(q) ||
                (claim.claimant?.name || '').toLowerCase().includes(q) ||
                (claim.owner?.name || '').toLowerCase().includes(q) ||
                (claim.report?.location || '').toLowerCase().includes(q);
            return matchesStatus && matchesSearch;
        });
    }, [claims, filter, searchTerm]);

    const totalPages = Math.ceil(filteredClaims.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedClaims = filteredClaims.slice(startIndex, startIndex + itemsPerPage);

    const openVerifyModal = (claim) => {
        setSelectedClaim(claim);
        setAdminNote('');
        setShowModal(true);
    };

    const verifyClaim = (status) => {
        if (!selectedClaim) return;
        setProcessing(true);
        router.put(
            `/admin/claims/${selectedClaim.id}`,
            { status, admin_note: adminNote },
            {
                onSuccess: () => {
                    setShowModal(false);
                    setTimeout(() => window.location.reload(), 400);
                },
                onFinish: () => setProcessing(false),
            }
        );
    };

    const formatDate = (date) => {
        if (!date) return '—';
        return new Date(date).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const totalPending = stats.pending || 0;
    const totalApproved = stats.approved || 0;
    const totalRejected = stats.rejected || 0;

    return (
        <AuthenticatedLayout>
            <Head title="Manajemen Klaim" />

            {/* Verification Modal */}
            <AnimatePresence>
                {showModal && selectedClaim && (
                    <div className="fixed inset-0 z-50 bg-ink-950/55 backdrop-blur-sm flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.97, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.97, y: 8 }}
                            transition={{ duration: 0.2, ease: EASE }}
                            className="bg-white border border-ink-200 rounded-xl max-w-md w-full overflow-hidden shadow-xl"
                        >
                            <div className="h-[3px] bg-brand-800" />
                            <div className="p-6 space-y-4">
                                <div>
                                    <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-brand-700">
                                        Keputusan Klaim · #{selectedClaim.id}
                                    </p>
                                    <h3 className="mt-1 text-lg font-extrabold text-ink-950">Verifikasi Klaim</h3>
                                </div>

                                <div className="divide-y divide-ink-200 rounded-lg border border-ink-200 bg-canvas/60 text-xs">
                                    <div className="p-3">
                                        <span className="block text-[10px] font-bold uppercase tracking-[0.08em] text-ink-400">
                                            Barang
                                        </span>
                                        <p className="font-bold text-ink-950 mt-0.5">{selectedClaim.report?.item_name}</p>
                                    </div>
                                    <div className="p-3">
                                        <span className="block text-[10px] font-bold uppercase tracking-[0.08em] text-ink-400">
                                            Pengklaim
                                        </span>
                                        <p className="font-semibold text-ink-900 mt-0.5">{selectedClaim.claimant?.name}</p>
                                        <p className="text-ink-500">{selectedClaim.claimant?.email}</p>
                                    </div>
                                    {selectedClaim.message && (
                                        <div className="p-3">
                                            <span className="block text-[10px] font-bold uppercase tracking-[0.08em] text-ink-400">
                                                Keterangan Pengklaim
                                            </span>
                                            <p className="text-ink-700 mt-0.5 leading-relaxed">{selectedClaim.message}</p>
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600 mb-1.5">
                                        Catatan / Alasan Penolakan (wajib jika menolak)
                                    </label>
                                    <textarea
                                        value={adminNote}
                                        onChange={(e) => setAdminNote(e.target.value)}
                                        placeholder="Tulis alasan penolakan atau catatan verifikasi..."
                                        rows={3}
                                        className="w-full px-3.5 py-2.5 border border-ink-200 rounded-lg bg-canvas/40 focus:bg-white focus:ring-1 focus:ring-brand-700 focus:border-brand-700 text-sm resize-none"
                                    />
                                </div>

                                <div className="flex items-center gap-2 pt-1">
                                    <button
                                        type="button"
                                        onClick={() => verifyClaim('approved')}
                                        disabled={processing}
                                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition font-semibold text-xs disabled:opacity-50"
                                    >
                                        <LuCheck className="w-3.5 h-3.5" />
                                        <span>Setujui</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => verifyClaim('rejected')}
                                        disabled={processing || !adminNote.trim()}
                                        title={!adminNote.trim() ? 'Isi alasan penolakan terlebih dahulu' : ''}
                                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition font-semibold text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        <LuBan className="w-3.5 h-3.5" />
                                        <span>Tolak</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowModal(false)}
                                        className="py-2.5 px-3.5 border border-ink-200 text-ink-700 rounded-lg hover:bg-canvas transition font-semibold text-xs"
                                    >
                                        Batal
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <div className="w-full px-5 sm:px-8 py-7 space-y-6">
                {/* Editorial Header */}
                <Reveal>
                    <header className="pb-6 border-b border-ink-200">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">
                            Verifikasi Kepemilikan · Kec. Sambikerep
                        </p>
                        <h1 className="mt-1.5 text-2xl sm:text-[30px] font-extrabold text-ink-950 tracking-[-0.025em] leading-tight">
                            Manajemen Klaim
                        </h1>
                        <p className="text-[13.5px] text-ink-500 mt-1 max-w-2xl">
                            Tinjau pengajuan klaim dan klaim tebus. Cocokkan bukti kepemilikan, ciri rahasia, dan nomor seri/IMEI sebelum menyetujui serah terima.
                        </p>
                    </header>
                </Reveal>

                {/* Interactive 4-Cell KPI Ledger */}
                <Reveal delay={0.04}>
                    <div className="panel grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 sm:divide-x divide-ink-200 overflow-hidden">
                        {[
                            { key: 'all', label: 'Total Klaim', value: claims.length, bar: 'bg-ink-900', hint: 'seluruh pengajuan' },
                            { key: 'pending', label: 'Menunggu', value: totalPending, bar: 'bg-saffron-500', hint: 'perlu keputusan' },
                            { key: 'approved', label: 'Disetujui', value: totalApproved, bar: 'bg-emerald-600', hint: 'siap / sudah serah terima' },
                            { key: 'rejected', label: 'Ditolak', value: totalRejected, bar: 'bg-rose-600', hint: 'tidak memenuhi bukti' },
                        ].map((k) => (
                            <button
                                key={k.key}
                                type="button"
                                onClick={() => setFilter(k.key)}
                                className={`p-5 text-left transition-colors ${
                                    filter === k.key ? 'bg-canvas/80' : 'hover:bg-canvas/45'
                                }`}
                            >
                                <span className={`block w-5 h-[2px] mb-2.5 ${k.bar}`} />
                                <p className="text-[11px] font-semibold text-ink-500">{k.label}</p>
                                <div className="mt-1 flex items-baseline gap-2">
                                    <span className="text-2xl sm:text-[28px] font-extrabold text-ink-950 tabular-nums leading-none">
                                        <AnimatedNumber value={k.value} />
                                    </span>
                                    <span className="text-[11px] text-ink-400">{k.hint}</span>
                                </div>
                            </button>
                        ))}
                    </div>
                </Reveal>

                {/* Unified Filter & Search Bar */}
                <Reveal delay={0.08}>
                    <div className="panel px-4 sm:px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="inline-flex items-center p-1 rounded-lg bg-canvas border border-ink-200 self-start">
                            {[
                                { key: 'all', label: 'Semua', count: claims.length },
                                { key: 'pending', label: 'Menunggu', count: totalPending },
                                { key: 'approved', label: 'Disetujui', count: totalApproved },
                                { key: 'rejected', label: 'Ditolak', count: totalRejected },
                            ].map((t) => {
                                const active = filter === t.key;
                                return (
                                    <button
                                        key={t.key}
                                        type="button"
                                        onClick={() => setFilter(t.key)}
                                        className={`relative px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                                            active ? 'text-white' : 'text-ink-600 hover:text-ink-950'
                                        }`}
                                    >
                                        {active && (
                                            <motion.span
                                                layoutId="claims-status-tab"
                                                className="absolute inset-0 rounded-md bg-brand-800"
                                                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                                            />
                                        )}
                                        <span className="relative">{t.label}</span>
                                        <span className={`relative text-[10.5px] tabular-nums ${active ? 'text-brand-200' : 'text-ink-400'}`}>
                                            {t.count}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="relative flex-1 max-w-md">
                            <LuSearch className="w-4 h-4 text-ink-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                placeholder="Cari nama barang, pengklaim, atau penemu..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-9 py-2 bg-canvas/50 focus:bg-white rounded-lg border border-ink-200 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                            />
                            {searchTerm && (
                                <button
                                    type="button"
                                    onClick={() => setSearchTerm('')}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-400 hover:text-ink-700"
                                >
                                    <LuX className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    </div>
                </Reveal>

                {/* Claims Ledger Table */}
                <Reveal delay={0.12}>
                    {paginatedClaims.length === 0 ? (
                        <div className="panel px-6 py-14 text-center">
                            <div className="w-11 h-11 rounded-lg bg-canvas border border-ink-200 mx-auto mb-3 flex items-center justify-center text-ink-400">
                                <LuInbox className="w-5 h-5" />
                            </div>
                            <h3 className="text-sm font-bold text-ink-950">Tidak ada pengajuan klaim</h3>
                            <p className="text-xs text-ink-500 mt-1">
                                Belum ada permintaan klaim yang sesuai dengan filter saat ini.
                            </p>
                        </div>
                    ) : (
                        <div className="panel overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-canvas/80 border-b border-ink-200 text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-500">
                                            <th className="px-5 py-3">Barang &amp; Status</th>
                                            <th className="px-5 py-3">Pengklaim</th>
                                            <th className="px-5 py-3">Penemu Barang</th>
                                            <th className="px-5 py-3">Lokasi &amp; Keterangan</th>
                                            <th className="px-5 py-3 text-right">Tindakan</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-ink-200/70">
                                        {paginatedClaims.map((claim) => (
                                            <tr key={claim.id} className="hover:bg-canvas/50 transition-colors">
                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-3.5 min-w-[220px]">
                                                        <div className="w-12 h-12 rounded-md overflow-hidden bg-canvas border border-ink-200 shrink-0 flex items-center justify-center">
                                                            {claim.report?.photo ? (
                                                                <img
                                                                    src={`/storage/${claim.report.photo}`}
                                                                    alt={claim.report?.item_name}
                                                                    className="w-full h-full object-cover"
                                                                />
                                                            ) : (
                                                                <LuPackage className="w-5 h-5 text-ink-400" />
                                                            )}
                                                        </div>
                                                        <div className="min-w-0 space-y-1">
                                                            <Link
                                                                href={`/admin/claims/${claim.id}`}
                                                                className="block text-[13.5px] font-bold text-ink-950 hover:text-brand-800 transition-colors truncate"
                                                            >
                                                                {claim.report?.item_name}
                                                            </Link>
                                                            <ClaimStatusTag status={claim.status} />
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-5 py-4">
                                                    <p className="text-xs font-semibold text-ink-900">{claim.claimant?.name}</p>
                                                    <p className="text-[11px] text-ink-400">{claim.claimant?.email}</p>
                                                </td>
                                                <td className="px-5 py-4">
                                                    <p className="text-xs font-semibold text-ink-900">{claim.owner?.name}</p>
                                                    <p className="text-[11px] text-ink-400">{claim.owner?.email}</p>
                                                </td>
                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-1.5 text-xs text-ink-700">
                                                        <LuMapPin className="w-3.5 h-3.5 text-ink-400 shrink-0" />
                                                        <span className="truncate max-w-[200px]">{claim.report?.location}</span>
                                                    </div>
                                                    <p className="text-[11px] text-ink-400 mt-0.5 tabular-nums">
                                                        {formatDate(claim.created_at)}
                                                        {claim.report?.region?.name ? ` · ${claim.report.region.name}` : ''}
                                                    </p>
                                                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                                        {claim.status === 'approved' && (
                                                            <span
                                                                className={`px-2 py-0.5 rounded-[4px] border text-[10px] font-semibold ${
                                                                    claim.handed_over_at
                                                                        ? 'bg-white border-ink-200 border-l-2 border-l-emerald-600 text-ink-800'
                                                                        : 'bg-white border-ink-200 border-l-2 border-l-saffron-500 text-ink-800'
                                                                }`}
                                                            >
                                                                {claim.handed_over_at ? 'Sudah diserahkan' : 'Menunggu pengambilan'}
                                                            </span>
                                                        )}
                                                        {claim.is_redemption && (
                                                            <span className="px-2 py-0.5 rounded-[4px] bg-white border border-ink-200 border-l-2 border-l-saffron-500 text-[10px] font-semibold text-ink-800">
                                                                Klaim Tebus
                                                            </span>
                                                        )}
                                                        {!claim.can_decide && (
                                                            <span className="px-2 py-0.5 rounded-[4px] bg-canvas border border-ink-200 text-[10px] font-semibold text-ink-500">
                                                                Hanya info
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-5 py-4 text-right">
                                                    <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                                                        {claim.status === 'pending' && claim.can_decide && (
                                                            <button
                                                                type="button"
                                                                onClick={() => openVerifyModal(claim)}
                                                                className="px-3 py-1.5 rounded-md bg-brand-800 text-white text-xs font-semibold hover:bg-brand-900 transition-colors"
                                                            >
                                                                Verifikasi
                                                            </button>
                                                        )}
                                                        <Link
                                                            href={`/admin/claims/${claim.id}`}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-ink-200 bg-white text-xs font-semibold text-ink-700 hover:border-brand-600 hover:text-brand-800 transition-colors"
                                                        >
                                                            <span>Detail</span>
                                                            <LuArrowUpRight className="w-3.5 h-3.5" />
                                                        </Link>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {totalPages > 1 && (
                                <div className="px-5 py-3.5 flex items-center justify-between border-t border-ink-200 bg-canvas/40">
                                    <p className="text-xs text-ink-500 tabular-nums">
                                        Menampilkan {startIndex + 1}–{Math.min(startIndex + itemsPerPage, filteredClaims.length)} dari{' '}
                                        {filteredClaims.length} klaim
                                    </p>
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                            disabled={currentPage === 1}
                                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-ink-200 bg-white text-xs font-semibold text-ink-700 hover:bg-canvas disabled:opacity-40"
                                        >
                                            <LuChevronLeft className="w-3.5 h-3.5" />
                                            <span>Sebelumnya</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                            disabled={currentPage === totalPages}
                                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-ink-200 bg-white text-xs font-semibold text-ink-700 hover:bg-canvas disabled:opacity-40"
                                        >
                                            <span>Berikutnya</span>
                                            <LuChevronRight className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </Reveal>
            </div>
        </AuthenticatedLayout>
    );
}
