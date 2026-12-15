import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, usePage, router } from '@inertiajs/react';
import { useState, useEffect } from 'react';

export default function ReportsList() {
    const { reports = [] } = usePage().props;

    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [viewMode, setViewMode] = useState('grid');
    const [currentPage, setCurrentPage] = useState(1);

    const [selectedReports, setSelectedReports] = useState([]);
    const [selectAll, setSelectAll] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const itemsPerPage = 12;

    const filteredReports = reports.filter((report) => {
        const q = search.trim().toLowerCase();
        const matchesSearch =
            !q ||
            (report.item_name || '').toLowerCase().includes(q) ||
            (report.location || '').toLowerCase().includes(q) ||
            (report.description && report.description.toLowerCase().includes(q));
        const matchesType = typeFilter === 'all' || report.type === typeFilter;
        const matchesStatus = statusFilter === 'all' || report.status === statusFilter;
        return matchesSearch && matchesType && matchesStatus;
    });

    useEffect(() => {
        setSelectedReports([]);
        setSelectAll(false);
        setCurrentPage(1);
    }, [search, typeFilter, statusFilter]);

    const totalPages = Math.ceil(filteredReports.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedReports = filteredReports.slice(startIndex, startIndex + itemsPerPage);

    const handleSelectReport = (id) => {
        if (selectedReports.includes(id)) {
            setSelectedReports(selectedReports.filter((i) => i !== id));
            setSelectAll(false);
        } else {
            setSelectedReports([...selectedReports, id]);
        }
    };

    const handleSelectAll = () => {
        if (selectAll) {
            setSelectedReports([]);
            setSelectAll(false);
        } else {
            setSelectedReports(filteredReports.map((r) => r.id));
            setSelectAll(true);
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
                    setSelectAll(false);
                    setIsDeleting(false);
                },
                onError: () => {
                    alert('Gagal menghapus laporan.');
                    setIsDeleting(false);
                },
            });
        }
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'pending':
                return { cls: 'bg-amber-50 text-amber-800 border-amber-200', label: 'Menunggu' };
            case 'verified':
                return { cls: 'bg-neutral-100 text-neutral-800 border-neutral-300', label: 'Terverifikasi' };
            case 'resolved':
                return { cls: 'bg-emerald-50 text-emerald-800 border-emerald-200', label: 'Selesai' };
            case 'matched':
                return { cls: 'bg-sky-50 text-sky-800 border-sky-200', label: 'Serah Terima' };
            case 'expired':
                return { cls: 'bg-amber-50 text-amber-800 border-amber-200', label: 'Kedaluwarsa' };
            case 'rejected':
                return { cls: 'bg-rose-50 text-rose-800 border-rose-200', label: 'Ditolak' };
            default:
                return { cls: 'bg-neutral-100 text-neutral-700 border-neutral-200', label: status };
        }
    };

    const hasFilter = Boolean(search || typeFilter !== 'all' || statusFilter !== 'all');

    return (
        <AuthenticatedLayout>
            <Head title="Semua Laporan" />

            <div className="w-full px-6 sm:px-10 lg:px-12 py-8 sm:py-10 space-y-8">
                {/* Editorial Header */}
                <header className="pb-6 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                            Arsip Laporan
                        </p>
                        <h1 className="mt-1.5 text-2xl sm:text-3xl font-semibold text-neutral-950 tracking-[-0.025em]">
                            Semua Laporan
                        </h1>
                        <p className="text-sm text-neutral-500 mt-1">
                            Kelola dan pantau laporan barang hilang maupun temuan di Kecamatan Sambikerep.
                        </p>
                    </div>
                    <Link
                        href="/reports/create"
                        className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors shrink-0"
                    >
                        Buat Laporan
                    </Link>
                </header>

                {/* Filter & Controls Bar */}
                <div className="bg-white border border-neutral-200 rounded-xl p-4 flex flex-wrap items-center gap-3">
                    {filteredReports.length > 0 && (
                        <div className="flex items-center gap-2.5 mr-2">
                            <input
                                type="checkbox"
                                checked={selectAll}
                                onChange={handleSelectAll}
                                className="w-4 h-4 rounded border-neutral-300 text-neutral-950 focus:ring-neutral-950"
                            />
                            <span className="text-xs font-medium text-neutral-600 whitespace-nowrap tabular-nums">
                                Pilih semua ({filteredReports.length})
                            </span>
                            {selectedReports.length > 0 && (
                                <button
                                    type="button"
                                    onClick={handleBulkDelete}
                                    disabled={isDeleting}
                                    className="px-3.5 py-1.5 rounded-full bg-rose-600 text-white hover:bg-rose-700 transition text-xs font-semibold disabled:opacity-50"
                                >
                                    Hapus ({selectedReports.length})
                                </button>
                            )}
                        </div>
                    )}

                    <div className="relative flex-1 min-w-[200px]">
                        <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 text-[18px] pointer-events-none">
                            search
                        </span>
                        <input
                            type="text"
                            placeholder="Cari nama barang, lokasi, atau deskripsi..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-white rounded-lg border border-neutral-300 text-sm focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                        />
                    </div>

                    <select
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value)}
                        className="bg-white border border-neutral-300 rounded-lg px-3.5 py-2 text-sm text-neutral-800 focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                    >
                        <option value="all">Semua Tipe</option>
                        <option value="lost">Hilang</option>
                        <option value="found">Ditemukan</option>
                    </select>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="bg-white border border-neutral-300 rounded-lg px-3.5 py-2 text-sm text-neutral-800 focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                    >
                        <option value="all">Semua Status</option>
                        <option value="pending">Menunggu</option>
                        <option value="verified">Terverifikasi</option>
                        <option value="matched">Serah Terima</option>
                        <option value="resolved">Selesai</option>
                        <option value="expired">Kedaluwarsa</option>
                        <option value="rejected">Ditolak</option>
                    </select>

                    {hasFilter && (
                        <button
                            type="button"
                            onClick={() => {
                                setSearch('');
                                setTypeFilter('all');
                                setStatusFilter('all');
                            }}
                            className="text-xs font-semibold text-neutral-500 hover:text-neutral-950 px-2"
                        >
                            Reset
                        </button>
                    )}

                    <div className="flex items-center bg-white border border-neutral-200 p-1 rounded-full ml-auto">
                        <button
                            type="button"
                            onClick={() => setViewMode('grid')}
                            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                                viewMode === 'grid' ? 'bg-neutral-950 text-white' : 'text-neutral-500 hover:text-neutral-900'
                            }`}
                        >
                            Grid
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('list')}
                            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                                viewMode === 'list' ? 'bg-neutral-950 text-white' : 'text-neutral-500 hover:text-neutral-900'
                            }`}
                        >
                            Daftar
                        </button>
                    </div>
                </div>

                {/* Count */}
                <div className="text-xs font-medium text-neutral-500 tabular-nums">
                    Menampilkan {paginatedReports.length} dari {filteredReports.length} laporan
                </div>

                {/* Content */}
                {filteredReports.length === 0 ? (
                    <div className="py-16 text-center border-y border-neutral-200">
                        <h3 className="text-base font-semibold text-neutral-950">Tidak ada laporan</h3>
                        <p className="text-sm text-neutral-500 mt-1">
                            {hasFilter
                                ? 'Tidak ada laporan yang sesuai dengan filter yang dipilih.'
                                : 'Belum ada laporan barang yang dibuat.'}
                        </p>
                        {!reports.length && (
                            <Link
                                href="/reports/create"
                                className="mt-5 inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors"
                            >
                                Buat Laporan Baru
                            </Link>
                        )}
                    </div>
                ) : viewMode === 'grid' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-7">
                        {paginatedReports.map((report) => {
                            const statusBadge = getStatusBadge(report.status);
                            const isChecked = selectedReports.includes(report.id);
                            return (
                                <article key={report.id} className="group bg-white border border-neutral-200 rounded-xl overflow-hidden hover:border-neutral-400 transition-colors flex flex-col relative">
                                    <div className="absolute top-3 left-3 z-20">
                                        <input
                                            type="checkbox"
                                            checked={isChecked}
                                            onChange={() => handleSelectReport(report.id)}
                                            className="w-4 h-4 rounded border-neutral-300 text-neutral-950 focus:ring-neutral-950 bg-white/95"
                                        />
                                    </div>

                                    <Link href={`/reports/${report.id}`} className="flex flex-col flex-1">
                                        <div className="relative aspect-[4/3] overflow-hidden bg-neutral-100">
                                            {report.photo ? (
                                                <img
                                                    src={`/storage/${report.photo}`}
                                                    alt={report.item_name}
                                                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-neutral-400">
                                                    <span className="material-symbols-outlined text-4xl">
                                                        {report.type === 'lost' ? 'search' : 'inventory_2'}
                                                    </span>
                                                </div>
                                            )}
                                            <span
                                                className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                                    report.type === 'lost'
                                                        ? 'bg-rose-600 text-white'
                                                        : 'bg-neutral-950 text-white'
                                                }`}
                                            >
                                                {report.type === 'lost' ? 'Hilang' : 'Temuan'}
                                            </span>
                                        </div>

                                        <div className="p-4 flex flex-col flex-1">
                                            <div className="flex items-start justify-between gap-2">
                                                <h3 className="font-semibold text-neutral-950 text-sm group-hover:underline underline-offset-4">
                                                    {report.item_name}
                                                </h3>
                                                <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border shrink-0 ${statusBadge.cls}`}>
                                                    {statusBadge.label}
                                                </span>
                                            </div>
                                            <p className="mt-1 text-xs text-neutral-500 truncate">
                                                {report.location}{report.region ? `, ${report.region.name}` : ''}
                                            </p>
                                            <p className="mt-0.5 text-[11px] text-neutral-400 tabular-nums">
                                                {new Date(report.date).toLocaleDateString('id-ID', {
                                                    day: 'numeric',
                                                    month: 'short',
                                                    year: 'numeric',
                                                })} · {report.user?.name || 'Warga'}
                                            </p>
                                        </div>
                                    </Link>
                                </article>
                            );
                        })}
                    </div>
                ) : (
                    <div className="bg-white border border-neutral-200 rounded-xl divide-y divide-neutral-200">
                        {paginatedReports.map((report) => {
                            const statusBadge = getStatusBadge(report.status);
                            const isChecked = selectedReports.includes(report.id);
                            return (
                                <div key={report.id} className="px-5 py-4 flex items-center gap-4 hover:bg-neutral-50/70 transition-colors">
                                    <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => handleSelectReport(report.id)}
                                        className="w-4 h-4 rounded border-neutral-300 text-neutral-950 focus:ring-neutral-950 shrink-0"
                                    />
                                    <Link
                                        href={`/reports/${report.id}`}
                                        className="group flex-1 flex flex-col sm:flex-row sm:items-center gap-4 min-w-0"
                                    >
                                        <div className="w-14 h-14 rounded-md bg-neutral-200/70 overflow-hidden shrink-0 flex items-center justify-center">
                                            {report.photo ? (
                                                <img
                                                    src={`/storage/${report.photo}`}
                                                    alt={report.item_name}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <span className="material-symbols-outlined text-neutral-400 text-[20px]">
                                                    {report.type === 'lost' ? 'search' : 'inventory_2'}
                                                </span>
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <h3 className="font-semibold text-sm text-neutral-950 group-hover:underline underline-offset-4">
                                                    {report.item_name}
                                                </h3>
                                                <span className="text-[11px] font-medium text-neutral-500">
                                                    {report.type === 'lost' ? 'Hilang' : 'Temuan'}
                                                </span>
                                                <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${statusBadge.cls}`}>
                                                    {statusBadge.label}
                                                </span>
                                            </div>
                                            <p className="text-xs text-neutral-500 mt-0.5 truncate">
                                                {report.location}{report.region ? `, ${report.region.name}` : ''} · {new Date(report.date).toLocaleDateString('id-ID')}
                                            </p>
                                        </div>
                                        <span className="text-xs text-neutral-400 shrink-0">
                                            {report.user?.name || 'Warga'} →
                                        </span>
                                    </Link>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex justify-center items-center gap-2 pt-4">
                        <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="px-4 py-2 rounded-full border border-neutral-300 text-xs font-medium text-neutral-700 bg-white hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            Sebelumnya
                        </button>
                        <span className="text-xs font-medium text-neutral-500 px-3 tabular-nums">
                            Halaman {currentPage} / {totalPages}
                        </span>
                        <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                            disabled={currentPage === totalPages}
                            className="px-4 py-2 rounded-full border border-neutral-300 text-xs font-medium text-neutral-700 bg-white hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            Selanjutnya
                        </button>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
