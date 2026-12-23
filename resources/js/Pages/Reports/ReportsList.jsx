import { useState, useEffect, useMemo } from 'react';
import { Head, Link, usePage, router } from '@inertiajs/react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LuSearch,
    LuX,
    LuLayoutGrid,
    LuList,
    LuMapPin,
    LuCalendar,
    LuUser,
    LuTrash2,
    LuArrowUpRight,
    LuPackage,
    LuSearchX,
    LuEyeOff,
    LuChevronLeft,
    LuChevronRight,
    LuRotateCcw,
} from 'react-icons/lu';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AnimatedNumber from '@/Components/ui/AnimatedNumber';
import { StatusBadge, TypeBadge } from '@/Components/ui/StatusBadge';
import { Reveal, Stagger, StaggerItem, EASE } from '@/Components/ui/Motion';

const STATUS_OPTIONS = [
    { key: 'all', label: 'Semua' },
    { key: 'pending', label: 'Menunggu' },
    { key: 'verified', label: 'Terverifikasi' },
    { key: 'matched', label: 'Serah Terima' },
    { key: 'resolved', label: 'Selesai' },
    { key: 'expired', label: 'Kedaluwarsa' },
    { key: 'rejected', label: 'Ditolak' },
];

export default function ReportsList() {
    const { reports = [] } = usePage().props;

    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [viewMode, setViewMode] = useState('grid');
    const [currentPage, setCurrentPage] = useState(1);

    const [selectedReports, setSelectedReports] = useState([]);
    const [isDeleting, setIsDeleting] = useState(false);

    const itemsPerPage = 12;

    const counts = useMemo(() => {
        const lost = reports.filter((r) => r.type === 'lost').length;
        const found = reports.filter((r) => r.type === 'found').length;
        const resolved = reports.filter((r) => r.status === 'resolved').length;
        const byStatus = {};
        STATUS_OPTIONS.forEach((o) => {
            byStatus[o.key] = o.key === 'all' ? reports.length : reports.filter((r) => r.status === o.key).length;
        });
        return { total: reports.length, lost, found, resolved, byStatus };
    }, [reports]);

    const filteredReports = useMemo(() => {
        const q = search.trim().toLowerCase();
        return reports.filter((report) => {
            const matchesSearch =
                !q ||
                (report.item_name || '').toLowerCase().includes(q) ||
                (report.location || '').toLowerCase().includes(q) ||
                (report.region?.name || '').toLowerCase().includes(q) ||
                (report.category || '').toLowerCase().includes(q) ||
                String(report.id).includes(q) ||
                (report.description && report.description.toLowerCase().includes(q));
            const matchesType = typeFilter === 'all' || report.type === typeFilter;
            const matchesStatus = statusFilter === 'all' || report.status === statusFilter;
            return matchesSearch && matchesType && matchesStatus;
        });
    }, [reports, search, typeFilter, statusFilter]);

    useEffect(() => {
        setSelectedReports([]);
        setCurrentPage(1);
    }, [search, typeFilter, statusFilter]);

    const totalPages = Math.ceil(filteredReports.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedReports = filteredReports.slice(startIndex, startIndex + itemsPerPage);

    const allFilteredSelected =
        filteredReports.length > 0 && selectedReports.length === filteredReports.length;

    const handleSelectReport = (id) => {
        setSelectedReports((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const handleToggleSelectAll = () => {
        if (allFilteredSelected) {
            setSelectedReports([]);
        } else {
            setSelectedReports(filteredReports.map((r) => r.id));
        }
    };

    const handleBulkDelete = () => {
        if (selectedReports.length === 0) return;
        if (confirm(`Yakin ingin menghapus ${selectedReports.length} laporan yang dipilih?`)) {
            setIsDeleting(true);
            router.delete('/reports/bulk-delete', {
                data: { ids: selectedReports },
                onSuccess: () => {
                    setSelectedReports([]);
                    setIsDeleting(false);
                },
                onError: () => {
                    alert('Gagal menghapus laporan.');
                    setIsDeleting(false);
                },
            });
        }
    };

    const resetFilters = () => {
        setSearch('');
        setTypeFilter('all');
        setStatusFilter('all');
    };

    const hasFilter = Boolean(search || typeFilter !== 'all' || statusFilter !== 'all');

    const formatDate = (dateStr) => {
        if (!dateStr) return '—';
        return new Date(dateStr).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Semua Laporan" />

            <div className="w-full px-5 sm:px-8 py-7 space-y-6">
                {/* Editorial Masthead + Inline Metric Ledger (No green banner, no duplicate CTA) */}
                <Reveal>
                    <header className="flex flex-col xl:flex-row xl:items-end justify-between gap-5 pb-6 border-b border-ink-200">
                        <div className="min-w-0">
                            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">
                                Buku Induk Laporan · Kec. Sambikerep
                            </p>
                            <h1 className="mt-1.5 text-2xl sm:text-[30px] font-extrabold text-ink-950 tracking-[-0.025em] leading-tight">
                                Semua Laporan
                            </h1>
                            <p className="text-[13.5px] text-ink-500 mt-1">
                                Arsip seluruh laporan barang hilang dan temuan anda yang tercatat lintas empat kelurahan.
                            </p>
                        </div>

                        {/* Architectural 4-cell metric strip */}
                        <div className="panel grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-ink-200 shrink-0 overflow-hidden">
                            {[
                                {
                                    key: 'all',
                                    label: 'Total Arsip',
                                    val: counts.total,
                                    accent: 'bg-ink-800',
                                    onClick: () => {
                                        setTypeFilter('all');
                                        setStatusFilter('all');
                                    },
                                    active: typeFilter === 'all' && statusFilter === 'all',
                                },
                                {
                                    key: 'lost',
                                    label: 'Barang Hilang',
                                    val: counts.lost,
                                    accent: 'bg-rose-600',
                                    onClick: () => setTypeFilter(typeFilter === 'lost' ? 'all' : 'lost'),
                                    active: typeFilter === 'lost',
                                },
                                {
                                    key: 'found',
                                    label: 'Barang Temuan',
                                    val: counts.found,
                                    accent: 'bg-brand-700',
                                    onClick: () => setTypeFilter(typeFilter === 'found' ? 'all' : 'found'),
                                    active: typeFilter === 'found',
                                },
                                {
                                    key: 'resolved',
                                    label: 'Selesai',
                                    val: counts.resolved,
                                    accent: 'bg-emerald-600',
                                    onClick: () => setStatusFilter(statusFilter === 'resolved' ? 'all' : 'resolved'),
                                    active: statusFilter === 'resolved',
                                },
                            ].map((m) => (
                                <button
                                    key={m.key}
                                    type="button"
                                    onClick={m.onClick}
                                    className={`relative px-4 py-3 text-left transition-colors min-w-[118px] ${
                                        m.active ? 'bg-canvas/90' : 'hover:bg-canvas/50'
                                    }`}
                                >
                                    <span className={`block w-5 h-[2px] mb-2 ${m.accent}`} />
                                    <div className="text-[11px] font-semibold text-ink-500">{m.label}</div>
                                    <div className="mt-0.5 text-xl font-extrabold text-ink-950 tabular-nums leading-none">
                                        <AnimatedNumber value={m.val} />
                                    </div>
                                </button>
                            ))}
                        </div>
                    </header>
                </Reveal>

                {/* Civic Command Bar */}
                <Reveal delay={0.05}>
                    <section className="panel overflow-hidden">
                        {/* Row 1: Type tabs + Search + View switch */}
                        <div className="px-4 sm:px-5 py-3.5 flex flex-col lg:flex-row lg:items-center gap-3.5 border-b border-ink-200/80">
                            {/* Type Segmented Control */}
                            <div className="inline-flex items-center p-1 rounded-lg bg-canvas border border-ink-200 self-start shrink-0">
                                {[
                                    { key: 'all', label: 'Semua', count: counts.total },
                                    { key: 'lost', label: 'Hilang', count: counts.lost },
                                    { key: 'found', label: 'Temuan', count: counts.found },
                                ].map((tab) => {
                                    const active = typeFilter === tab.key;
                                    return (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            onClick={() => setTypeFilter(tab.key)}
                                            className={`relative px-3 py-1.5 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                                                active ? 'text-white' : 'text-ink-600 hover:text-ink-950'
                                            }`}
                                        >
                                            {active && (
                                                <motion.span
                                                    layoutId="reports-type-tab"
                                                    className="absolute inset-0 rounded-md bg-brand-800"
                                                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                                                />
                                            )}
                                            <span className="relative">{tab.label}</span>
                                            <span
                                                className={`relative text-[10.5px] tabular-nums ${
                                                    active ? 'text-brand-200' : 'text-ink-400'
                                                }`}
                                            >
                                                {tab.count}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Search Input */}
                            <div className="relative flex-1 min-w-[220px]">
                                <LuSearch className="w-4 h-4 text-ink-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    type="text"
                                    placeholder="Cari nama barang, #ID, lokasi, atau kelurahan..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="w-full pl-10 pr-9 py-2 bg-canvas/50 focus:bg-white rounded-lg border border-ink-200 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-700 focus:ring-1 focus:ring-brand-700 transition-colors"
                                />
                                {search && (
                                    <button
                                        type="button"
                                        onClick={() => setSearch('')}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-ink-400 hover:text-ink-700"
                                        aria-label="Hapus pencarian"
                                    >
                                        <LuX className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>

                            {/* View Mode Switch (Crisp rectangular architectural switch) */}
                            <div className="inline-flex items-center rounded-lg border border-ink-200 bg-canvas p-1 self-start lg:self-auto shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setViewMode('grid')}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                                        viewMode === 'grid'
                                            ? 'bg-white text-ink-950 shadow-sm ring-1 ring-ink-200/80'
                                            : 'text-ink-500 hover:text-ink-900'
                                    }`}
                                >
                                    <LuLayoutGrid className="w-3.5 h-3.5" />
                                    <span>Kartu</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setViewMode('list')}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                                        viewMode === 'list'
                                            ? 'bg-white text-ink-950 shadow-sm ring-1 ring-ink-200/80'
                                            : 'text-ink-500 hover:text-ink-900'
                                    }`}
                                >
                                    <LuList className="w-3.5 h-3.5" />
                                    <span>Daftar</span>
                                </button>
                            </div>
                        </div>

                        {/* Row 2: Status Filter Strip + Bulk Selection Controls */}
                        <div className="px-4 sm:px-5 py-2.5 bg-canvas/45 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                                {STATUS_OPTIONS.map((opt) => {
                                    const active = statusFilter === opt.key;
                                    const c = counts.byStatus[opt.key] ?? 0;
                                    return (
                                        <button
                                            key={opt.key}
                                            type="button"
                                            onClick={() => setStatusFilter(opt.key)}
                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] text-xs font-medium border transition-colors ${
                                                active
                                                    ? 'bg-ink-950 text-white border-ink-950'
                                                    : 'bg-white text-ink-600 border-ink-200 hover:border-ink-400 hover:text-ink-950'
                                            }`}
                                        >
                                            <span>{opt.label}</span>
                                            <span
                                                className={`text-[10.5px] tabular-nums ${
                                                    active ? 'text-ink-300' : 'text-ink-400'
                                                }`}
                                            >
                                                {c}
                                            </span>
                                        </button>
                                    );
                                })}

                                {hasFilter && (
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-brand-700 hover:text-brand-900 transition-colors"
                                    >
                                        <LuRotateCcw className="w-3 h-3" />
                                        <span>Reset</span>
                                    </button>
                                )}
                            </div>

                            {filteredReports.length > 0 && (
                                <div className="flex items-center gap-3 text-xs">
                                    <label className="inline-flex items-center gap-2 cursor-pointer select-none text-ink-600 hover:text-ink-950">
                                        <input
                                            type="checkbox"
                                            checked={allFilteredSelected}
                                            onChange={handleToggleSelectAll}
                                            className="w-3.5 h-3.5 rounded-[3px] border-ink-300 text-brand-700 focus:ring-brand-600"
                                        />
                                        <span className="font-medium tabular-nums">
                                            Pilih semua ({filteredReports.length})
                                        </span>
                                    </label>
                                    <span className="text-ink-300">|</span>
                                    <span className="text-ink-500 tabular-nums">
                                        {paginatedReports.length} dari {filteredReports.length} berkas
                                    </span>
                                </div>
                            )}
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
                            <div className="flex items-center gap-2.5 text-sm">
                                <span className="px-2 py-0.5 rounded-[4px] bg-saffron-500 text-ink-950 text-xs font-extrabold tabular-nums">
                                    {selectedReports.length}
                                </span>
                                <span className="font-medium">laporan dipilih untuk tindakan massal</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setSelectedReports([])}
                                    className="px-3 py-1.5 rounded-md text-xs font-semibold text-brand-100 hover:bg-white/10 transition-colors"
                                >
                                    Batalkan
                                </button>
                                <button
                                    type="button"
                                    onClick={handleBulkDelete}
                                    disabled={isDeleting}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                                >
                                    <LuTrash2 className="w-3.5 h-3.5" />
                                    <span>{isDeleting ? 'Menghapus...' : `Hapus (${selectedReports.length})`}</span>
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Main Content */}
                {filteredReports.length === 0 ? (
                    <Reveal>
                        <div className="panel px-6 py-16 text-center">
                            <div className="w-12 h-12 rounded-lg bg-canvas border border-ink-200 mx-auto mb-4 flex items-center justify-center text-ink-400">
                                <LuSearchX className="w-5 h-5" />
                            </div>
                            <h3 className="text-base font-bold text-ink-950">Tidak ada berkas laporan</h3>
                            <p className="text-sm text-ink-500 mt-1 max-w-md mx-auto">
                                {hasFilter
                                    ? 'Tidak ada laporan yang cocok dengan kata kunci atau filter yang dipilih.'
                                    : 'Belum ada laporan barang hilang maupun temuan yang tercatat.'}
                            </p>
                            {hasFilter ? (
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-ink-300 bg-white text-xs font-semibold text-ink-800 hover:bg-canvas transition-colors"
                                >
                                    <LuRotateCcw className="w-3.5 h-3.5" />
                                    <span>Reset semua filter</span>
                                </button>
                            ) : (
                                <Link
                                    href="/reports/create"
                                    className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-700 text-white text-xs font-semibold hover:bg-brand-800 transition-colors"
                                >
                                    <span>Buat Laporan Pertama</span>
                                </Link>
                            )}
                        </div>
                    </Reveal>
                ) : viewMode === 'grid' ? (
                    /* Contact-Sheet Card Grid */
                    <Stagger
                        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
                        step={0.035}
                        delay={0.05}
                    >
                        {paginatedReports.map((report) => {
                            const isChecked = selectedReports.includes(report.id);
                            const isLost = report.type === 'lost';
                            const isBlurred = Boolean(report.is_photo_blurred || report.photo_blurred);

                            return (
                                <StaggerItem key={report.id}>
                                    <article
                                        className={`group panel overflow-hidden flex flex-col h-full transition-all duration-200 ${
                                            isChecked
                                                ? 'ring-2 ring-brand-700 border-brand-700'
                                                : 'hover:border-ink-400/80'
                                        }`}
                                    >
                                        {/* Top 3px architectural type strip */}
                                        <div className={`h-[3px] w-full ${isLost ? 'bg-rose-600' : 'bg-brand-700'}`} />

                                        {/* Card Registry Header */}
                                        <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 border-b border-ink-100 bg-canvas/40">
                                            <label className="inline-flex items-center gap-2 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={isChecked}
                                                    onChange={() => handleSelectReport(report.id)}
                                                    className="w-3.5 h-3.5 rounded-[3px] border-ink-300 text-brand-700 focus:ring-brand-600"
                                                />
                                                <span className="text-[11px] font-mono font-semibold text-ink-500 tabular-nums">
                                                    REG #{report.id}
                                                </span>
                                            </label>
                                            <TypeBadge type={report.type} />
                                        </div>

                                        {/* Clickable Card Body */}
                                        <Link href={`/reports/${report.id}`} className="flex flex-col flex-1">
                                            {/* Framed Evidence Photo */}
                                            <div className="relative aspect-[16/10] bg-ink-100 overflow-hidden border-b border-ink-100">
                                                {report.photo ? (
                                                    <img
                                                        src={`/storage/${report.photo}`}
                                                        alt={report.item_name}
                                                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-ink-400 bg-canvas/70">
                                                        {isLost ? (
                                                            <LuSearch className="w-6 h-6" strokeWidth={1.6} />
                                                        ) : (
                                                            <LuPackage className="w-6 h-6" strokeWidth={1.6} />
                                                        )}
                                                        <span className="text-[11px] font-medium">Tanpa foto</span>
                                                    </div>
                                                )}

                                                {isBlurred && (
                                                    <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-ink-950/75 backdrop-blur-sm text-white text-[10px] font-semibold">
                                                        <LuEyeOff className="w-3 h-3" />
                                                        <span>Privasi</span>
                                                    </span>
                                                )}
                                            </div>

                                            {/* Text Metadata */}
                                            <div className="p-4 flex flex-col flex-1">
                                                {report.category && (
                                                    <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-400">
                                                        {report.category}
                                                    </span>
                                                )}
                                                <h3 className="mt-1 text-[15px] font-bold text-ink-950 leading-snug line-clamp-1 group-hover:text-brand-800 transition-colors">
                                                    {report.item_name}
                                                </h3>

                                                <div className="mt-2.5 space-y-1.5 text-xs text-ink-500">
                                                    <div className="flex items-start gap-1.5">
                                                        <LuMapPin className="w-3.5 h-3.5 text-ink-400 shrink-0 mt-0.5" />
                                                        <span className="line-clamp-1">
                                                            {report.location}
                                                            {report.region ? `, ${report.region.name}` : ''}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center justify-between gap-2 text-[11.5px] text-ink-400">
                                                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                                                            <LuCalendar className="w-3.5 h-3.5 shrink-0" />
                                                            {formatDate(report.date)}
                                                        </span>
                                                        <span className="inline-flex items-center gap-1 truncate max-w-[115px]">
                                                            <LuUser className="w-3 h-3 shrink-0" />
                                                            <span className="truncate">{report.user?.name || 'Warga'}</span>
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Card Footer Ledger */}
                                                <div className="mt-auto pt-3.5 mt-4 border-t border-ink-100 flex items-center justify-between gap-2">
                                                    <StatusBadge status={report.status} />
                                                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-ink-500 group-hover:text-brand-700 transition-colors">
                                                        <span>Detail</span>
                                                        <LuArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                                                    </span>
                                                </div>
                                            </div>
                                        </Link>
                                    </article>
                                </StaggerItem>
                            );
                        })}
                    </Stagger>
                ) : (
                    /* Structured Civic Ledger Table */
                    <Reveal delay={0.06}>
                        <div className="panel overflow-hidden">
                            <div className="hidden md:grid grid-cols-12 gap-3 px-5 py-2.5 bg-canvas/80 border-b border-ink-200 text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-500">
                                <span className="col-span-4 pl-7">Berkas &amp; Barang</span>
                                <span className="col-span-1">Tipe</span>
                                <span className="col-span-3">Lokasi &amp; Kelurahan</span>
                                <span className="col-span-2">Tanggal &amp; Pelapor</span>
                                <span className="col-span-2 text-right">Status</span>
                            </div>

                            <div className="divide-y divide-ink-200/80">
                                {paginatedReports.map((report) => {
                                    const isChecked = selectedReports.includes(report.id);
                                    const isLost = report.type === 'lost';
                                    return (
                                        <div
                                            key={report.id}
                                            className={`px-5 py-3.5 flex items-center gap-3.5 transition-colors ${
                                                isChecked ? 'bg-brand-50/50' : 'hover:bg-canvas/50'
                                            }`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={isChecked}
                                                onChange={() => handleSelectReport(report.id)}
                                                className="w-3.5 h-3.5 rounded-[3px] border-ink-300 text-brand-700 focus:ring-brand-600 shrink-0"
                                            />

                                            <Link
                                                href={`/reports/${report.id}`}
                                                className="group flex-1 grid grid-cols-12 gap-3 items-center min-w-0"
                                            >
                                                <div className="col-span-12 md:col-span-4 flex items-center gap-3 min-w-0">
                                                    <div className="w-11 h-11 rounded-md bg-canvas border border-ink-200 overflow-hidden shrink-0 flex items-center justify-center">
                                                        {report.photo ? (
                                                            <img
                                                                src={`/storage/${report.photo}`}
                                                                alt={report.item_name}
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : isLost ? (
                                                            <LuSearch className="w-4 h-4 text-ink-400" />
                                                        ) : (
                                                            <LuPackage className="w-4 h-4 text-ink-400" />
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-[10.5px] font-mono text-ink-400 tabular-nums">
                                                                #{report.id}
                                                            </span>
                                                            {report.category && (
                                                                <span className="text-[10.5px] text-ink-400 truncate">
                                                                    {report.category}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <h3 className="text-[13.5px] font-bold text-ink-950 truncate group-hover:text-brand-800 transition-colors">
                                                            {report.item_name}
                                                        </h3>
                                                    </div>
                                                </div>

                                                <div className="col-span-4 md:col-span-1">
                                                    <TypeBadge type={report.type} />
                                                </div>

                                                <div className="col-span-8 md:col-span-3 min-w-0">
                                                    <div className="text-xs font-medium text-ink-800 truncate">
                                                        {report.location}
                                                    </div>
                                                    <div className="text-[11px] text-ink-400 truncate">
                                                        {report.region?.name || 'Kec. Sambikerep'}
                                                    </div>
                                                </div>

                                                <div className="col-span-6 md:col-span-2 min-w-0">
                                                    <div className="text-xs text-ink-700 tabular-nums">
                                                        {formatDate(report.date)}
                                                    </div>
                                                    <div className="text-[11px] text-ink-400 truncate">
                                                        {report.user?.name || 'Warga'}
                                                    </div>
                                                </div>

                                                <div className="col-span-6 md:col-span-2 flex items-center justify-end gap-2">
                                                    <StatusBadge status={report.status} />
                                                    <LuArrowUpRight className="hidden sm:block w-4 h-4 text-ink-300 group-hover:text-brand-700 transition-colors shrink-0" />
                                                </div>
                                            </Link>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </Reveal>
                )}

                {/* Architectural Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between pt-2 border-t border-ink-200">
                        <p className="text-xs text-ink-500 tabular-nums">
                            Halaman <span className="font-semibold text-ink-900">{currentPage}</span> dari{' '}
                            <span className="font-semibold text-ink-900">{totalPages}</span>
                        </p>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-ink-200 bg-white text-xs font-semibold text-ink-700 hover:bg-canvas disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                            >
                                <LuChevronLeft className="w-3.5 h-3.5" />
                                <span>Sebelumnya</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-ink-200 bg-white text-xs font-semibold text-ink-700 hover:bg-canvas disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                            >
                                <span>Berikutnya</span>
                                <LuChevronRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
