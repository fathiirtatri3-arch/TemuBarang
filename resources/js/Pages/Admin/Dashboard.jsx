import { useState, useEffect, useMemo } from 'react';
import { Head, Link, usePage, router } from '@inertiajs/react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LuSearch,
    LuX,
    LuMapPin,
    LuEyeOff,
    LuHash,
    LuPackage,
    LuInbox,
    LuCheck,
    LuBan,
    LuTrash2,
    LuArrowUpRight,
    LuChevronLeft,
    LuChevronRight,
    LuRotateCcw,
    LuPackageCheck,
    LuTriangleAlert,
} from 'react-icons/lu';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AnimatedNumber from '@/Components/ui/AnimatedNumber';
import { StatusBadge, TypeBadge } from '@/Components/ui/StatusBadge';
import { Reveal, EASE } from '@/Components/ui/Motion';

const STATUS_TABS = [
    { key: 'all', label: 'Semua' },
    { key: 'pending', label: 'Menunggu' },
    { key: 'verified', label: 'Terverifikasi' },
    { key: 'matched', label: 'Serah Terima' },
    { key: 'resolved', label: 'Selesai' },
    { key: 'expired', label: 'Kedaluwarsa' },
    { key: 'rejected', label: 'Ditolak' },
];

export default function AdminDashboard() {
    const { reports = [], auth, regionName } = usePage().props;
    const isSuperAdmin = auth?.user?.role === 'super_admin';

    const [statusFilter, setStatusFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState('all');
    const [regionFilter, setRegionFilter] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [sortField, setSortField] = useState('created_at');
    const [sortDirection, setSortDirection] = useState('desc');
    const [selectedReports, setSelectedReports] = useState([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
    const [showBulkModal, setShowBulkModal] = useState(false);
    const [bulkAction, setBulkAction] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [regions, setRegions] = useState([]);
    const [rejectTarget, setRejectTarget] = useState(null);
    const [rejectReason, setRejectReason] = useState('');
    const [rejectError, setRejectError] = useState('');
    const [rejecting, setRejecting] = useState(false);

    const itemsPerPage = 10;

    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3200);
    };

    useEffect(() => {
        const fetchRegions = async () => {
            try {
                const response = await fetch('/api/regions', {
                    credentials: 'include',
                    headers: { Accept: 'application/json' },
                });
                const data = await response.json();
                if (data.success) setRegions(data.data || []);
            } catch {
                // abaikan error sementara
            }
        };
        fetchRegions();
    }, []);

    const stats = useMemo(() => {
        const byStatus = {};
        STATUS_TABS.forEach((t) => {
            byStatus[t.key] = t.key === 'all' ? reports.length : reports.filter((r) => r.status === t.key).length;
        });
        return {
            total: reports.length,
            pending: byStatus.pending || 0,
            verified: byStatus.verified || 0,
            resolved: byStatus.resolved || 0,
            expired: byStatus.expired || 0,
            lost: reports.filter((r) => r.type === 'lost').length,
            found: reports.filter((r) => r.type === 'found').length,
            byStatus,
        };
    }, [reports]);

    const filteredReports = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        return reports.filter((report) => {
            const matchesStatus = statusFilter === 'all' || report.status === statusFilter;
            const matchesType = typeFilter === 'all' || report.type === typeFilter;
            const matchesRegion = regionFilter === 'all' || String(report.region_id) === String(regionFilter);
            const matchesSearch =
                !q ||
                (report.item_name || '').toLowerCase().includes(q) ||
                (report.user?.name || '').toLowerCase().includes(q) ||
                (report.location || '').toLowerCase().includes(q) ||
                String(report.id).includes(q);
            return matchesStatus && matchesType && matchesRegion && matchesSearch;
        });
    }, [reports, statusFilter, typeFilter, regionFilter, searchTerm]);

    useEffect(() => {
        setSelectedReports([]);
        setCurrentPage(1);
    }, [statusFilter, typeFilter, searchTerm, regionFilter]);

    const sortedReports = useMemo(() => {
        return [...filteredReports].sort((a, b) => {
            let aVal = a[sortField];
            let bVal = b[sortField];
            if (sortField === 'user') {
                aVal = a.user?.name || '';
                bVal = b.user?.name || '';
            }
            if (typeof aVal === 'string') aVal = aVal.toLowerCase();
            if (typeof bVal === 'string') bVal = bVal.toLowerCase();
            if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
            if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
            return 0;
        });
    }, [filteredReports, sortField, sortDirection]);

    const totalPages = Math.ceil(sortedReports.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedReports = sortedReports.slice(startIndex, startIndex + itemsPerPage);

    const allPageSelected =
        paginatedReports.length > 0 && paginatedReports.every((r) => selectedReports.includes(r.id));

    const handleToggleSelectAll = () => {
        if (allPageSelected) {
            setSelectedReports([]);
        } else {
            setSelectedReports(paginatedReports.map((r) => r.id));
        }
    };

    const handleSelectReport = (id) => {
        setSelectedReports((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const handleBulkDelete = () => {
        if (selectedReports.length === 0) return;
        if (confirm(`Yakin ingin menghapus ${selectedReports.length} laporan?`)) {
            setIsDeleting(true);
            router.delete('/reports/bulk-delete', {
                data: { ids: selectedReports },
                onSuccess: () => {
                    showToast(`${selectedReports.length} laporan berhasil dihapus.`, 'success');
                    setSelectedReports([]);
                    setTimeout(() => window.location.reload(), 1200);
                },
                onError: () => {
                    showToast('Gagal menghapus laporan.', 'error');
                    setIsDeleting(false);
                },
            });
        }
    };

    const updateStatus = async (reportId, newStatus) => {
        setIsProcessing(true);
        try {
            const response = await fetch(`/admin/reports/${reportId}/verify`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content || '',
                    Accept: 'application/json',
                },
                body: JSON.stringify({ status: newStatus }),
            });

            if (response.ok) {
                const statusLabel = newStatus === 'verified' ? 'Terverifikasi' : 'Selesai';
                showToast(`Laporan berhasil diubah menjadi ${statusLabel}.`, 'success');
                setTimeout(() => window.location.reload(), 1100);
            } else {
                const error = await response.json();
                showToast(error.message || 'Gagal mengubah status.', 'error');
            }
        } catch {
            showToast('Terjadi kesalahan jaringan.', 'error');
        } finally {
            setIsProcessing(false);
        }
    };

    const submitReject = () => {
        if (rejectReason.trim().length < 5) {
            setRejectError('Alasan penolakan wajib diisi (minimal 5 karakter).');
            return;
        }
        setRejecting(true);
        router.put(
            `/admin/reports/${rejectTarget.id}/reject`,
            { reason: rejectReason },
            {
                preserveScroll: true,
                onSuccess: (page) => {
                    const f = page.props.flash || {};
                    setRejectTarget(null);
                    showToast(f.error || f.success || 'Laporan ditolak.', f.error ? 'error' : 'success');
                },
                onError: (errs) => setRejectError(errs.reason || 'Gagal menolak laporan.'),
                onFinish: () => setRejecting(false),
            }
        );
    };

    const receiveReport = (reportId) => {
        router.put(
            `/admin/reports/${reportId}/receive`,
            {},
            {
                preserveScroll: true,
                onSuccess: (page) => {
                    const f = page.props.flash || {};
                    showToast(f.error || f.success || 'Penerimaan barang dicatat.', f.error ? 'error' : 'success');
                },
            }
        );
    };

    const confirmBulkAction = async () => {
        setIsProcessing(true);
        try {
            const responses = await Promise.all(
                selectedReports.map((reportId) =>
                    fetch(`/admin/reports/${reportId}/verify`, {
                        method: 'PUT',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content || '',
                            Accept: 'application/json',
                        },
                        body: JSON.stringify({ status: bulkAction }),
                    })
                )
            );
            const okCount = responses.filter((r) => r.ok).length;
            const failCount = responses.length - okCount;
            const actionLabel = bulkAction === 'verified' ? 'diverifikasi' : 'diselesaikan';
            showToast(
                failCount === 0
                    ? `${okCount} laporan berhasil ${actionLabel}.`
                    : `${okCount} berhasil ${actionLabel}, ${failCount} gagal (di luar wilayah atau status tidak sesuai).`,
                failCount === 0 ? 'success' : 'error'
            );
            setSelectedReports([]);
            setShowBulkModal(false);
            setTimeout(() => window.location.reload(), 1200);
        } catch {
            showToast('Gagal melakukan aksi massal.', 'error');
        } finally {
            setIsProcessing(false);
        }
    };

    const getRoleLabel = (role) => {
        switch (role) {
            case 'super_admin':
                return 'Admin Kecamatan';
            case 'admin_kelurahan':
                return 'Admin Kelurahan';
            default:
                return 'Warga';
        }
    };

    const resetFilters = () => {
        setStatusFilter('all');
        setTypeFilter('all');
        setRegionFilter('all');
        setSearchTerm('');
    };

    const hasFilter = statusFilter !== 'all' || typeFilter !== 'all' || regionFilter !== 'all' || Boolean(searchTerm);

    const pendingSelectedCount = selectedReports.filter(
        (id) => filteredReports.find((r) => r.id === id)?.status === 'pending'
    ).length;
    const verifiedSelectedCount = selectedReports.filter(
        (id) => filteredReports.find((r) => r.id === id)?.status === 'verified'
    ).length;

    return (
        <AuthenticatedLayout>
            <Head title="Verifikasi Laporan" />

            {/* Toast */}
            <AnimatePresence>
                {toast.show && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className={`fixed top-20 right-6 z-50 bg-white border border-ink-200 border-l-[3px] px-4 py-3 rounded-lg shadow-lg text-xs font-semibold text-ink-900 ${
                            toast.type === 'error' ? 'border-l-rose-600' : 'border-l-emerald-600'
                        }`}
                    >
                        {toast.message}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Reject Report Modal */}
            <AnimatePresence>
                {rejectTarget && (
                    <div className="fixed inset-0 z-50 bg-ink-950/55 backdrop-blur-sm flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.97, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.97, y: 8 }}
                            transition={{ duration: 0.2, ease: EASE }}
                            className="bg-white border border-ink-200 rounded-xl max-w-md w-full overflow-hidden shadow-xl"
                        >
                            <div className="h-[3px] bg-rose-600" />
                            <div className="p-6">
                                <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-rose-700">
                                    Penolakan Berkas · REG #{rejectTarget.id}
                                </p>
                                <h3 className="mt-1 text-lg font-extrabold text-ink-950">Tolak Laporan</h3>
                                <p className="text-xs text-ink-500 mt-0.5 truncate">{rejectTarget.item_name}</p>

                                <div className="mt-4">
                                    <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600 mb-1.5">
                                        Alasan penolakan <span className="text-rose-600">*</span>
                                    </label>
                                    <textarea
                                        value={rejectReason}
                                        onChange={(e) => {
                                            setRejectReason(e.target.value);
                                            setRejectError('');
                                        }}
                                        rows={3}
                                        maxLength={500}
                                        placeholder="Contoh: foto buram / lokasi kurang spesifik / data tidak sesuai"
                                        className="w-full px-3.5 py-2.5 border border-ink-200 rounded-lg bg-canvas/40 focus:bg-white focus:ring-1 focus:ring-brand-700 focus:border-brand-700 text-sm resize-none"
                                    />
                                    {rejectError && <p className="text-xs text-rose-600 mt-1.5">{rejectError}</p>}
                                    <p className="text-[11px] text-ink-400 mt-2">
                                        Alasan ini dikirim ke pelapor agar mereka dapat memperbaiki dan mengajukan ulang berkasnya.
                                    </p>
                                </div>

                                <div className="flex items-center justify-end gap-2.5 mt-5">
                                    <button
                                        type="button"
                                        onClick={() => setRejectTarget(null)}
                                        className="px-4 py-2 border border-ink-200 rounded-lg text-ink-700 hover:bg-canvas transition text-xs font-semibold"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="button"
                                        onClick={submitReject}
                                        disabled={rejecting}
                                        className="px-4 py-2 bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition disabled:opacity-50 text-xs font-semibold"
                                    >
                                        {rejecting ? 'Memproses...' : 'Ya, Tolak Laporan'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Bulk Action Modal */}
            <AnimatePresence>
                {showBulkModal && (
                    <div className="fixed inset-0 z-50 bg-ink-950/55 backdrop-blur-sm flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.97, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.97, y: 8 }}
                            transition={{ duration: 0.2, ease: EASE }}
                            className="bg-white border border-ink-200 rounded-xl max-w-md w-full overflow-hidden shadow-xl"
                        >
                            <div className="h-[3px] bg-brand-800" />
                            <div className="p-6">
                                <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-brand-700">
                                    Konfirmasi Aksi Massal
                                </p>
                                <h3 className="mt-1 text-lg font-extrabold text-ink-950">
                                    Ubah status {selectedReports.length} berkas?
                                </h3>
                                <p className="text-xs text-ink-600 mt-2 leading-relaxed">
                                    Seluruh laporan yang dipilih akan diubah statusnya menjadi{' '}
                                    <strong className="text-ink-950">
                                        {bulkAction === 'verified' ? 'Terverifikasi' : 'Selesai'}
                                    </strong>.
                                </p>
                                <div className="flex items-center justify-end gap-2.5 mt-6">
                                    <button
                                        type="button"
                                        onClick={() => setShowBulkModal(false)}
                                        className="px-4 py-2 border border-ink-200 rounded-lg text-ink-700 hover:bg-canvas transition text-xs font-semibold"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="button"
                                        onClick={confirmBulkAction}
                                        disabled={isProcessing}
                                        className="px-4 py-2 bg-brand-800 text-white rounded-lg hover:bg-brand-900 transition disabled:opacity-50 text-xs font-semibold"
                                    >
                                        {isProcessing ? 'Memproses...' : 'Ya, Lanjutkan'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <div className="w-full px-5 sm:px-8 py-7 space-y-6">
                {/* Editorial Header + Priority Alerts */}
                <Reveal>
                    <header className="pb-6 border-b border-ink-200 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">
                                Administrasi · {regionName || 'Kecamatan Sambikerep'}
                            </p>
                            <h1 className="mt-1.5 text-2xl sm:text-[30px] font-extrabold text-ink-950 tracking-[-0.025em] leading-tight">
                                Meja Verifikasi Laporan
                            </h1>
                            <p className="text-[13.5px] text-ink-500 mt-1">
                                {regionName
                                    ? `Periksa kelengkapan berkas, penerimaan barang fisik, dan status laporan di wilayah ${regionName}.`
                                    : 'Kendali verifikasi laporan barang hilang dan temuan lintas empat kelurahan Sambikerep.'}
                            </p>
                        </div>

                        {(stats.pending > 0 || stats.expired > 0) && (
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                {stats.pending > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setStatusFilter('pending')}
                                        className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-ink-200 border-l-[3px] border-l-saffron-500 text-xs font-semibold text-ink-900 hover:bg-canvas transition-colors"
                                    >
                                        <span className="tabular-nums font-extrabold text-saffron-700">{stats.pending}</span>
                                        <span>antrean verifikasi</span>
                                    </button>
                                )}
                                {stats.expired > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setStatusFilter('expired')}
                                        className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-ink-200 border-l-[3px] border-l-rose-600 text-xs font-semibold text-ink-900 hover:bg-canvas transition-colors"
                                    >
                                        <LuTriangleAlert className="w-3.5 h-3.5 text-rose-600" />
                                        <span className="tabular-nums font-extrabold text-rose-700">{stats.expired}</span>
                                        <span>perlu tindak lanjut</span>
                                    </button>
                                )}
                            </div>
                        )}
                    </header>
                </Reveal>

                {/* Interactive 6-Cell KPI Ledger */}
                <Reveal delay={0.04}>
                    <div className="panel grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-ink-200 overflow-hidden">
                        {[
                            { key: 'total', label: 'Total Berkas', value: stats.total, bar: 'bg-ink-900', onClick: resetFilters },
                            { key: 'pending', label: 'Menunggu', value: stats.pending, bar: 'bg-saffron-500', onClick: () => setStatusFilter('pending') },
                            { key: 'verified', label: 'Terverifikasi', value: stats.verified, bar: 'bg-brand-700', onClick: () => setStatusFilter('verified') },
                            { key: 'resolved', label: 'Selesai', value: stats.resolved, bar: 'bg-emerald-600', onClick: () => setStatusFilter('resolved') },
                            { key: 'lost', label: 'Hilang', value: stats.lost, bar: 'bg-rose-600', onClick: () => setTypeFilter(typeFilter === 'lost' ? 'all' : 'lost') },
                            { key: 'found', label: 'Temuan', value: stats.found, bar: 'bg-brand-600', onClick: () => setTypeFilter(typeFilter === 'found' ? 'all' : 'found') },
                        ].map((k) => (
                            <button
                                key={k.key}
                                type="button"
                                onClick={k.onClick}
                                className="p-4 sm:p-5 text-left hover:bg-canvas/60 transition-colors"
                            >
                                <span className={`block w-5 h-[2px] mb-2.5 ${k.bar}`} />
                                <p className="text-[11px] font-semibold text-ink-500">{k.label}</p>
                                <div className="mt-1 text-2xl sm:text-[28px] font-extrabold text-ink-950 tabular-nums leading-none">
                                    <AnimatedNumber value={k.value} />
                                </div>
                            </button>
                        ))}
                    </div>
                </Reveal>

                {/* Unified Command & Filter Bar */}
                <Reveal delay={0.08}>
                    <section className="panel overflow-hidden">
                        <div className="px-4 sm:px-5 py-3.5 flex flex-col lg:flex-row lg:items-center gap-3 border-b border-ink-200/80">
                            <div className="relative flex-1 min-w-[220px]">
                                <LuSearch className="w-4 h-4 text-ink-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    type="text"
                                    placeholder="Cari nama barang, #ID, pelapor, atau lokasi..."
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

                            {isSuperAdmin && (
                                <select
                                    value={regionFilter}
                                    onChange={(e) => setRegionFilter(e.target.value)}
                                    className="rounded-lg border border-ink-200 bg-canvas/50 focus:bg-white py-2 px-3 text-xs font-semibold text-ink-800 focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                                >
                                    <option value="all">Semua Kelurahan</option>
                                    {regions.map((region) => (
                                        <option key={region.id} value={region.id}>{region.name}</option>
                                    ))}
                                </select>
                            )}

                            <div className="inline-flex items-center p-1 rounded-lg bg-canvas border border-ink-200 self-start lg:self-auto shrink-0">
                                {[
                                    { key: 'all', label: 'Semua' },
                                    { key: 'lost', label: 'Hilang' },
                                    { key: 'found', label: 'Temuan' },
                                ].map((t) => (
                                    <button
                                        key={t.key}
                                        type="button"
                                        onClick={() => setTypeFilter(t.key)}
                                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                                            typeFilter === t.key
                                                ? 'bg-brand-800 text-white'
                                                : 'text-ink-600 hover:text-ink-950'
                                        }`}
                                    >
                                        {t.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="px-4 sm:px-5 py-2.5 bg-canvas/45 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                                {STATUS_TABS.map((tab) => {
                                    const active = statusFilter === tab.key;
                                    const count = stats.byStatus[tab.key] ?? 0;
                                    return (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            onClick={() => setStatusFilter(tab.key)}
                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] text-xs font-medium border transition-colors ${
                                                active
                                                    ? 'bg-ink-950 text-white border-ink-950'
                                                    : 'bg-white text-ink-600 border-ink-200 hover:border-ink-400 hover:text-ink-950'
                                            }`}
                                        >
                                            <span>{tab.label}</span>
                                            <span className={`text-[10.5px] tabular-nums ${active ? 'text-ink-300' : 'text-ink-400'}`}>
                                                {count}
                                            </span>
                                        </button>
                                    );
                                })}

                                {hasFilter && (
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-brand-700 hover:text-brand-900"
                                    >
                                        <LuRotateCcw className="w-3 h-3" />
                                        <span>Reset</span>
                                    </button>
                                )}
                            </div>

                            <span className="text-xs text-ink-500 tabular-nums">
                                {paginatedReports.length} dari {filteredReports.length} berkas
                            </span>
                        </div>
                    </section>
                </Reveal>

                {/* Contextual Bulk Action Strip */}
                <AnimatePresence>
                    {selectedReports.length > 0 && (
                        <motion.div
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.2, ease: EASE }}
                            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg bg-brand-900 text-white"
                        >
                            <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                                <span className="px-2 py-0.5 rounded-[4px] bg-saffron-500 text-ink-950 text-xs font-extrabold tabular-nums">
                                    {selectedReports.length}
                                </span>
                                <span className="font-medium">berkas dipilih</span>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                {pendingSelectedCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setBulkAction('verified');
                                            setShowBulkModal(true);
                                        }}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white text-brand-900 text-xs font-bold hover:bg-canvas transition-colors"
                                    >
                                        <LuCheck className="w-3.5 h-3.5" />
                                        <span>Verifikasi ({pendingSelectedCount})</span>
                                    </button>
                                )}
                                {verifiedSelectedCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setBulkAction('resolved');
                                            setShowBulkModal(true);
                                        }}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors"
                                    >
                                        <LuPackageCheck className="w-3.5 h-3.5" />
                                        <span>Selesaikan ({verifiedSelectedCount})</span>
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={handleBulkDelete}
                                    disabled={isDeleting}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition-colors disabled:opacity-50"
                                >
                                    <LuTrash2 className="w-3.5 h-3.5" />
                                    <span>Hapus ({selectedReports.length})</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSelectedReports([])}
                                    className="px-2.5 py-1.5 rounded-md text-xs font-semibold text-brand-100 hover:bg-white/10 transition-colors"
                                >
                                    Batal
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Civic Verification Ledger Table */}
                <Reveal delay={0.12}>
                    <div className="panel overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-canvas/80 border-b border-ink-200 text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-500">
                                        <th className="px-4 py-3 w-10">
                                            <input
                                                type="checkbox"
                                                checked={allPageSelected}
                                                onChange={handleToggleSelectAll}
                                                className="w-3.5 h-3.5 rounded-[3px] border-ink-300 text-brand-700 focus:ring-brand-600"
                                            />
                                        </th>
                                        <th className="px-4 py-3">Berkas &amp; Barang</th>
                                        <th className="px-4 py-3">Tipe</th>
                                        <th className="px-4 py-3">Pelapor</th>
                                        <th className="px-4 py-3">Lokasi &amp; Wilayah</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3 text-right">Tindakan</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-ink-200/70">
                                    {paginatedReports.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="px-4 py-14 text-center text-ink-500">
                                                <div className="w-11 h-11 rounded-lg bg-canvas border border-ink-200 mx-auto mb-3 flex items-center justify-center text-ink-400">
                                                    <LuInbox className="w-5 h-5" />
                                                </div>
                                                <p className="text-sm font-semibold text-ink-900">Tidak ada berkas laporan</p>
                                                <p className="text-xs text-ink-500 mt-1">
                                                    Sesuaikan filter atau kata kunci untuk melihat laporan lain.
                                                </p>
                                            </td>
                                        </tr>
                                    ) : (
                                        paginatedReports.map((report) => {
                                            const isChecked = selectedReports.includes(report.id);
                                            const isBlurred = Boolean(report.is_photo_blurred || report.photo_blurred);
                                            return (
                                                <tr
                                                    key={report.id}
                                                    className={`transition-colors ${
                                                        isChecked ? 'bg-brand-50/50' : 'hover:bg-canvas/50'
                                                    }`}
                                                >
                                                    <td className="px-4 py-3.5">
                                                        <input
                                                            type="checkbox"
                                                            checked={isChecked}
                                                            onChange={() => handleSelectReport(report.id)}
                                                            className="w-3.5 h-3.5 rounded-[3px] border-ink-300 text-brand-700 focus:ring-brand-600"
                                                        />
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <div className="flex items-center gap-3 min-w-[210px]">
                                                            <div className="w-11 h-11 rounded-md overflow-hidden border border-ink-200 bg-canvas shrink-0 flex items-center justify-center">
                                                                {report.photo ? (
                                                                    <img
                                                                        src={`/storage/${report.photo}`}
                                                                        alt={report.item_name}
                                                                        className="w-full h-full object-cover"
                                                                    />
                                                                ) : report.type === 'lost' ? (
                                                                    <LuSearch className="w-4 h-4 text-ink-400" />
                                                                ) : (
                                                                    <LuPackage className="w-4 h-4 text-ink-400" />
                                                                )}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <Link
                                                                    href={`/reports/${report.id}`}
                                                                    className="text-[13.5px] font-bold text-ink-950 hover:text-brand-800 transition-colors line-clamp-1"
                                                                >
                                                                    {report.item_name}
                                                                </Link>
                                                                <p className="text-[11px] text-ink-400 font-mono">
                                                                    REG #{report.id} · {report.category || 'Umum'}
                                                                </p>
                                                                {(isBlurred || report.has_reported_imei) && (
                                                                    <div className="flex items-center gap-1.5 mt-1">
                                                                        {isBlurred && (
                                                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] bg-canvas border border-ink-200 text-[10px] font-semibold text-ink-700">
                                                                                <LuEyeOff className="w-2.5 h-2.5 text-saffron-600" />
                                                                                <span>{report.photo_sensitive ? 'Sensitif' : 'Privasi'}</span>
                                                                            </span>
                                                                        )}
                                                                        {report.has_reported_imei && (
                                                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] bg-canvas border border-ink-200 text-[10px] font-semibold text-brand-800">
                                                                                <LuHash className="w-2.5 h-2.5" />
                                                                                <span>IMEI</span>
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <TypeBadge type={report.type} />
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <p className="text-xs font-semibold text-ink-900">{report.user?.name || '—'}</p>
                                                        <p className="text-[11px] text-ink-400">{getRoleLabel(report.user?.role)}</p>
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <div className="max-w-[200px]">
                                                            <div className="flex items-center gap-1 text-xs text-ink-800">
                                                                <LuMapPin className="w-3.5 h-3.5 text-ink-400 shrink-0" />
                                                                <span className="truncate">{report.location}</span>
                                                            </div>
                                                            {report.region && (
                                                                <p className="text-[11px] text-ink-400 pl-4.5 truncate">
                                                                    {report.region.name}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <StatusBadge status={report.status} />
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                                                            {report.status === 'pending' && (
                                                                <>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setRejectTarget(report);
                                                                            setRejectReason('');
                                                                            setRejectError('');
                                                                        }}
                                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-ink-200 text-rose-700 hover:bg-rose-50 hover:border-rose-300 text-xs font-semibold transition-colors"
                                                                    >
                                                                        <LuBan className="w-3 h-3" />
                                                                        <span>Tolak</span>
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => updateStatus(report.id, 'verified')}
                                                                        disabled={isProcessing}
                                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-brand-800 text-white hover:bg-brand-900 text-xs font-semibold transition-colors disabled:opacity-50"
                                                                    >
                                                                        <LuCheck className="w-3.5 h-3.5" />
                                                                        <span>Verifikasi</span>
                                                                    </button>
                                                                </>
                                                            )}
                                                            {report.type === 'found' && report.status === 'verified' && !report.received_at && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        report.category === 'Elektronik'
                                                                            ? router.visit(`/reports/${report.id}`)
                                                                            : receiveReport(report.id)
                                                                    }
                                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-700 text-white hover:bg-emerald-800 text-xs font-semibold transition-colors"
                                                                >
                                                                    <LuPackageCheck className="w-3.5 h-3.5" />
                                                                    <span>Terima Barang</span>
                                                                </button>
                                                            )}
                                                            {report.status === 'verified' && report.type === 'lost' && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => updateStatus(report.id, 'resolved')}
                                                                    disabled={isProcessing}
                                                                    className="px-2.5 py-1.5 rounded-md border border-brand-700 text-brand-800 hover:bg-brand-50 text-xs font-semibold transition-colors disabled:opacity-50"
                                                                >
                                                                    Selesaikan
                                                                </button>
                                                            )}
                                                            {report.type === 'found' && report.status === 'expired' && !report.released_at && (
                                                                <Link
                                                                    href={`/admin/reports/${report.id}/followup`}
                                                                    className="px-2.5 py-1.5 rounded-md bg-saffron-500 text-ink-950 hover:bg-saffron-600 text-xs font-bold transition-colors"
                                                                >
                                                                    Tindak Lanjut
                                                                </Link>
                                                            )}
                                                            <Link
                                                                href={`/reports/${report.id}`}
                                                                className="p-1.5 rounded-md border border-ink-200 bg-white text-ink-500 hover:text-brand-800 hover:border-brand-600 transition-colors"
                                                                aria-label="Lihat detail berkas"
                                                            >
                                                                <LuArrowUpRight className="w-4 h-4" />
                                                            </Link>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-ink-200 bg-canvas/40">
                                <p className="text-xs text-ink-500 tabular-nums">
                                    Menampilkan <span className="font-semibold text-ink-900">{startIndex + 1}</span>–
                                    <span className="font-semibold text-ink-900">
                                        {Math.min(startIndex + itemsPerPage, sortedReports.length)}
                                    </span>{' '}
                                    dari <span className="font-semibold text-ink-900">{sortedReports.length}</span> berkas
                                </p>
                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                        disabled={currentPage === 1}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-ink-200 bg-white text-xs font-semibold text-ink-700 hover:bg-canvas disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        <LuChevronLeft className="w-3.5 h-3.5" />
                                        <span>Sebelumnya</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                        disabled={currentPage === totalPages}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-ink-200 bg-white text-xs font-semibold text-ink-700 hover:bg-canvas disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        <span>Berikutnya</span>
                                        <LuChevronRight className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </Reveal>
            </div>
        </AuthenticatedLayout>
    );
}
