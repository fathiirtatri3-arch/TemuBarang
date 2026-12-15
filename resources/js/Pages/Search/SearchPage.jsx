import { useState, useEffect, useCallback, useRef } from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function SearchPage() {
    const [searchResults, setSearchResults] = useState([]);
    const [loading, setLoading] = useState(true);
    const [categories, setCategories] = useState([]);
    const [regions, setRegions] = useState([]);
    const [pagination, setPagination] = useState({
        current_page: 1,
        last_page: 1,
        per_page: 12,
        total: 0,
    });

    const [filters, setFilters] = useState({
        keyword: '',
        type: 'all',
        category: '',
        location: '',
        region_id: '',
        date_from: '',
        date_to: '',
        sort_by: 'latest',
        per_page: 12,
    });

    const [toast, setToast] = useState({ show: false, message: '' });
    const debounceRef = useRef(null);

    const showToast = (message) => {
        setToast({ show: true, message });
        setTimeout(() => setToast({ show: false, message: '' }), 3000);
    };

    useEffect(() => {
        const loadMaster = async () => {
            try {
                const [catRes, regRes] = await Promise.all([
                    fetch('/api/categories', { credentials: 'include', headers: { Accept: 'application/json' } }),
                    fetch('/api/regions', { credentials: 'include', headers: { Accept: 'application/json' } }),
                ]);
                const catData = await catRes.json();
                const regData = await regRes.json();
                setCategories(catData.data || catData.categories || []);
                if (regData.success) setRegions(regData.data || []);
            } catch {
                // abaikan error master
            }
        };
        loadMaster();
    }, []);

    const fetchResults = useCallback(async (activeFilters, page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page: String(page),
                per_page: String(activeFilters.per_page),
                sort_by: activeFilters.sort_by,
                ...(activeFilters.keyword && { keyword: activeFilters.keyword }),
                ...(activeFilters.type !== 'all' && { type: activeFilters.type }),
                ...(activeFilters.category && { category: activeFilters.category }),
                ...(activeFilters.location && { location: activeFilters.location }),
                ...(activeFilters.region_id && { region_id: activeFilters.region_id }),
                ...(activeFilters.date_from && { date_from: activeFilters.date_from }),
                ...(activeFilters.date_to && { date_to: activeFilters.date_to }),
            });

            const response = await fetch(`/api/search?${params}`);
            const data = await response.json();

            setSearchResults(data.data || []);
            const p = data.pagination || {};
            setPagination({
                current_page: p.current_page || 1,
                last_page: p.last_page || 1,
                per_page: p.per_page || activeFilters.per_page,
                total: p.total ?? data.data?.length ?? 0,
            });
        } catch {
            showToast('Gagal melakukan pencarian. Silakan coba lagi.');
            setSearchResults([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        clearTimeout(debounceRef.current);
        const delay = filters.keyword || filters.location ? 350 : 0;
        debounceRef.current = setTimeout(() => {
            fetchResults(filters, 1);
        }, delay);
        return () => clearTimeout(debounceRef.current);
    }, [filters, fetchResults]);

    const handleFilterChange = (name, value) => {
        setFilters((prev) => ({ ...prev, [name]: value }));
    };

    const resetFilters = () => {
        setFilters({
            keyword: '',
            type: 'all',
            category: '',
            location: '',
            region_id: '',
            date_from: '',
            date_to: '',
            sort_by: 'latest',
            per_page: 12,
        });
    };

    const handlePageChange = (page) => {
        if (page >= 1 && page <= pagination.last_page) {
            fetchResults(filters, page);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const formatDate = (date) => {
        if (!date) return '-';
        return new Date(date).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'pending':
                return { cls: 'bg-amber-50 text-amber-800 border-amber-200', label: 'Menunggu' };
            case 'verified':
                return { cls: 'bg-neutral-100 text-neutral-800 border-neutral-300', label: 'Terverifikasi' };
            case 'resolved':
                return { cls: 'bg-emerald-50 text-emerald-800 border-emerald-200', label: 'Selesai' };
            default:
                return { cls: 'bg-neutral-100 text-neutral-700 border-neutral-200', label: status };
        }
    };

    const hasActiveFilter = Boolean(
        filters.keyword ||
        filters.type !== 'all' ||
        filters.category ||
        filters.location ||
        filters.region_id ||
        filters.date_from ||
        filters.date_to
    );

    const sortOptions = [
        { value: 'latest', label: 'Terbaru' },
        { value: 'oldest', label: 'Terlama' },
        { value: 'name_asc', label: 'Nama (A–Z)' },
        { value: 'name_desc', label: 'Nama (Z–A)' },
        { value: 'location_asc', label: 'Lokasi (A–Z)' },
    ];

    return (
        <AuthenticatedLayout>
            <Head title="Cari Barang" />

            {toast.show && (
                <div className="fixed top-5 right-5 z-50 bg-rose-50 border border-rose-200 text-rose-900 px-4 py-3 rounded-lg shadow-md text-sm font-medium">
                    {toast.message}
                </div>
            )}

            <div className="w-full px-6 sm:px-10 lg:px-12 py-8 sm:py-10 space-y-8">
                {/* Editorial Header */}
                <div className="pb-6 border-b border-neutral-200">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                        Pencarian Lintas Kelurahan
                    </p>
                    <h1 className="mt-1.5 text-2xl sm:text-3xl font-semibold text-neutral-950 tracking-[-0.025em]">
                        Cari Barang Hilang &amp; Temuan
                    </h1>
                    <p className="text-sm text-neutral-500 mt-1">
                        Telusuri seluruh laporan terverifikasi di Kecamatan Sambikerep berdasarkan kata kunci, kategori, atau wilayah.
                    </p>
                </div>

                {/* Search Input Bar */}
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        fetchResults(filters, 1);
                    }}
                    className="flex flex-col sm:flex-row gap-3"
                >
                    <div className="relative flex-1">
                        <span className="material-symbols-outlined text-[19px] text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                            search
                        </span>
                        <input
                            type="text"
                            placeholder="Cari nama barang atau deskripsi (mis. Dompet, Kunci Motor, HP)..."
                            value={filters.keyword}
                            onChange={(e) => handleFilterChange('keyword', e.target.value)}
                            className="w-full pl-11 pr-4 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                        />
                    </div>
                    <button
                        type="submit"
                        className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors shrink-0"
                    >
                        Cari
                    </button>
                </form>

                {/* Results Count Bar */}
                <div className="flex items-center justify-between text-xs text-neutral-500 border-b border-neutral-200 pb-3">
                    <span className="tabular-nums">
                        {loading
                            ? 'Memuat hasil pencarian...'
                            : `Menampilkan ${searchResults.length} dari ${pagination.total} laporan`}
                    </span>
                    {hasActiveFilter && (
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="font-semibold text-neutral-950 hover:underline underline-offset-4"
                        >
                            Reset semua filter
                        </button>
                    )}
                </div>

                {/* Main Split */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                    {/* Bordered Filter Sidebar */}
                    <aside className="lg:col-span-3 bg-white border border-neutral-200 rounded-xl p-5 space-y-5">
                        <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500 mb-2">
                                Tipe Laporan
                            </label>
                            <div className="space-y-2">
                                {[
                                    { value: 'all', label: 'Semua Laporan' },
                                    { value: 'lost', label: 'Barang Hilang' },
                                    { value: 'found', label: 'Barang Temuan' },
                                ].map((opt) => (
                                    <label key={opt.value} className="flex items-center gap-2.5 cursor-pointer text-sm text-neutral-700">
                                        <input
                                            type="radio"
                                            name="report_type"
                                            value={opt.value}
                                            checked={filters.type === opt.value}
                                            onChange={() => handleFilterChange('type', opt.value)}
                                            className="w-4 h-4 text-neutral-950 border-neutral-300 focus:ring-neutral-950"
                                        />
                                        <span>{opt.label}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500 mb-1.5">
                                Kategori
                            </label>
                            <select
                                value={filters.category}
                                onChange={(e) => handleFilterChange('category', e.target.value)}
                                className="w-full rounded-lg border border-neutral-300 text-sm bg-white py-2 px-3 focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                            >
                                <option value="">Semua Kategori</option>
                                {categories.map((cat) => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500 mb-1.5">
                                Kelurahan
                            </label>
                            <select
                                value={filters.region_id}
                                onChange={(e) => handleFilterChange('region_id', e.target.value)}
                                className="w-full rounded-lg border border-neutral-300 text-sm bg-white py-2 px-3 focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                            >
                                <option value="">Semua Kelurahan</option>
                                {regions.map((region) => (
                                    <option key={region.id} value={region.id}>{region.name}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500 mb-1.5">
                                Lokasi Spesifik
                            </label>
                            <input
                                type="text"
                                placeholder="Nama jalan atau tempat"
                                value={filters.location}
                                onChange={(e) => handleFilterChange('location', e.target.value)}
                                className="w-full px-3 py-2 border border-neutral-300 bg-white rounded-lg text-sm focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                            />
                        </div>

                        <div className="space-y-2">
                            <span className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">
                                Rentang Tanggal
                            </span>
                            <input
                                type="date"
                                value={filters.date_from}
                                onChange={(e) => handleFilterChange('date_from', e.target.value)}
                                className="w-full rounded-lg border border-neutral-300 text-sm bg-white py-1.5 px-3 focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                            />
                            <input
                                type="date"
                                value={filters.date_to}
                                onChange={(e) => handleFilterChange('date_to', e.target.value)}
                                className="w-full rounded-lg border border-neutral-300 text-sm bg-white py-1.5 px-3 focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500 mb-1.5">
                                Urutkan
                            </label>
                            <select
                                value={filters.sort_by}
                                onChange={(e) => handleFilterChange('sort_by', e.target.value)}
                                className="w-full rounded-lg border border-neutral-300 text-sm bg-white py-2 px-3 focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                            >
                                {sortOptions.map((opt) => (
                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                            </select>
                        </div>
                    </aside>

                    {/* Results Grid */}
                    <div className="lg:col-span-9">
                        {loading ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-7">
                                {[...Array(6)].map((_, i) => (
                                    <div key={i} className="animate-pulse space-y-3">
                                        <div className="aspect-[4/3] bg-neutral-200 rounded-lg" />
                                        <div className="h-4 bg-neutral-200 rounded w-3/4" />
                                        <div className="h-3 bg-neutral-200 rounded w-1/2" />
                                    </div>
                                ))}
                            </div>
                        ) : searchResults.length === 0 ? (
                            <div className="py-16 text-center border-y border-neutral-200">
                                <h3 className="text-base font-semibold text-neutral-950">Tidak ada hasil ditemukan</h3>
                                <p className="text-sm text-neutral-500 mt-1 max-w-sm mx-auto">
                                    {hasActiveFilter
                                        ? 'Coba ubah kata kunci atau reset filter pencarian Anda.'
                                        : 'Belum ada laporan terverifikasi yang tersedia untuk dicari saat ini.'}
                                </p>
                                {hasActiveFilter && (
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        className="mt-5 px-5 py-2.5 bg-neutral-950 text-white rounded-full text-sm font-semibold hover:bg-neutral-800 transition-colors"
                                    >
                                        Reset Filter
                                    </button>
                                )}
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-7">
                                    {searchResults.map((report) => {
                                        const st = getStatusBadge(report.status);
                                        return (
                                            <Link
                                                key={report.id}
                                                href={`/reports/${report.id}`}
                                                className="group bg-white border border-neutral-200 rounded-xl overflow-hidden hover:border-neutral-400 transition-colors flex flex-col"
                                            >
                                                <div className="aspect-[4/3] relative bg-neutral-100 overflow-hidden">
                                                    <span
                                                        className={`absolute top-2.5 left-2.5 z-10 px-2.5 py-0.5 text-[11px] font-semibold rounded-full ${
                                                            report.type === 'lost'
                                                                ? 'bg-rose-600 text-white'
                                                                : 'bg-neutral-950 text-white'
                                                        }`}
                                                    >
                                                        {report.type === 'lost' ? 'Hilang' : 'Temuan'}
                                                    </span>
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
                                                </div>

                                                <div className="p-4 flex-1 flex flex-col">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <h3 className="font-semibold text-neutral-950 group-hover:underline underline-offset-4 text-sm">
                                                            {report.item_name}
                                                        </h3>
                                                        <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border shrink-0 ${st.cls}`}>
                                                            {st.label}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-neutral-500 mt-1 line-clamp-2">
                                                        {report.description || `Barang ${report.type === 'lost' ? 'hilang' : 'ditemukan'} di Kecamatan Sambikerep.`}
                                                    </p>
                                                    <div className="mt-2 text-xs text-neutral-400 truncate">
                                                        {report.location}{report.region ? `, ${report.region.name}` : ''} · {formatDate(report.date)}
                                                    </div>
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>

                                {pagination.last_page > 1 && (
                                    <div className="flex justify-center items-center gap-2 mt-10">
                                        <button
                                            type="button"
                                            onClick={() => handlePageChange(pagination.current_page - 1)}
                                            disabled={pagination.current_page === 1}
                                            className="px-4 py-2 border border-neutral-300 rounded-full text-xs font-medium text-neutral-700 bg-white hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed"
                                        >
                                            Sebelumnya
                                        </button>
                                        <span className="text-xs font-medium text-neutral-500 px-3 tabular-nums">
                                            Halaman {pagination.current_page} / {pagination.last_page}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => handlePageChange(pagination.current_page + 1)}
                                            disabled={pagination.current_page === pagination.last_page}
                                            className="px-4 py-2 border border-neutral-300 rounded-full text-xs font-medium text-neutral-700 bg-white hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed"
                                        >
                                            Selanjutnya
                                        </button>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
