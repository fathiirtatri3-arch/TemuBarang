import { useState, useEffect, useCallback, useRef } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LuSearch,
    LuX,
    LuMapPin,
    LuCalendar,
    LuPackage,
    LuArrowUpRight,
    LuRotateCcw,
    LuSlidersHorizontal,
    LuChevronLeft,
    LuChevronRight,
    LuSearchX,
    LuArrowUpDown,
    LuEyeOff,
    LuUserCheck,
} from 'react-icons/lu';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { StatusBadge, TypeBadge } from '@/Components/ui/StatusBadge';
import { Reveal, Stagger, StaggerItem, EASE } from '@/Components/ui/Motion';

const QUICK_KEYWORDS = ['Dompet', 'Kunci Motor', 'HP', 'KTP / Kartu', 'Tas', 'Helm'];

const SORT_OPTIONS = [
    { value: 'latest', label: 'Terbaru' },
    { value: 'oldest', label: 'Terlama' },
    { value: 'name_asc', label: 'Nama (A–Z)' },
    { value: 'name_desc', label: 'Nama (Z–A)' },
    { value: 'location_asc', label: 'Lokasi (A–Z)' },
];

export default function SearchPage() {
    const { auth } = usePage().props;
    const currentUserId = auth?.user?.id ?? null;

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
        exclude_mine: false,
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
                // abaikan error master sementara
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
                ...(activeFilters.exclude_mine && { exclude_mine: '1' }),
            });

            const response = await fetch(`/api/search?${params}`, {
                credentials: 'include',
                headers: { Accept: 'application/json' },
            });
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
            exclude_mine: false,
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
        if (!date) return '—';
        return new Date(date).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    };

    const activeTags = [];
    if (filters.keyword) activeTags.push({ key: 'keyword', label: `Kata kunci: "${filters.keyword}"`, clear: () => handleFilterChange('keyword', '') });
    if (filters.type !== 'all') activeTags.push({ key: 'type', label: filters.type === 'lost' ? 'Barang Hilang' : 'Barang Temuan', clear: () => handleFilterChange('type', 'all') });
    if (filters.category) activeTags.push({ key: 'category', label: `Kategori: ${filters.category}`, clear: () => handleFilterChange('category', '') });
    if (filters.region_id) {
        const reg = regions.find((r) => String(r.id) === String(filters.region_id));
        activeTags.push({ key: 'region_id', label: `Kel. ${reg?.name || filters.region_id}`, clear: () => handleFilterChange('region_id', '') });
    }
    if (filters.location) activeTags.push({ key: 'location', label: `Lokasi: ${filters.location}`, clear: () => handleFilterChange('location', '') });
    if (filters.date_from || filters.date_to) {
        activeTags.push({
            key: 'date',
            label: `Tanggal: ${filters.date_from || '...'} – ${filters.date_to || '...'}`,
            clear: () => setFilters((prev) => ({ ...prev, date_from: '', date_to: '' })),
        });
    }
    if (filters.exclude_mine) {
        activeTags.push({
            key: 'exclude_mine',
            label: 'Tanpa laporan saya',
            clear: () => handleFilterChange('exclude_mine', false),
        });
    }

    const hasActiveFilter = activeTags.length > 0;

    return (
        <AuthenticatedLayout>
            <Head title="Cari Barang" />

            <AnimatePresence>
                {toast.show && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="fixed top-20 right-6 z-50 bg-white border border-ink-200 border-l-[3px] border-l-rose-600 text-ink-900 px-4 py-3 rounded-lg shadow-lg text-xs font-semibold"
                    >
                        {toast.message}
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="w-full px-5 sm:px-8 py-7 space-y-6">
                {/* Editorial Search Masthead */}
                <Reveal>
                    <header className="pb-6 border-b border-ink-200 space-y-5">
                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">
                                    Direktori Pencarian · 4 Kelurahan Sambikerep
                                </p>
                                <h1 className="mt-1.5 text-2xl sm:text-[30px] font-extrabold text-ink-950 tracking-[-0.025em] leading-tight">
                                    Cari Barang Hilang &amp; Temuan
                                </h1>
                                <p className="text-[13.5px] text-ink-500 mt-1">
                                    Telusuri laporan terverifikasi lintas Kelurahan Sambikerep, Made, Bringin, dan Lontar.
                                </p>
                            </div>
                            <div className="text-xs font-medium text-ink-500 tabular-nums">
                                {loading ? 'Menyelaraskan indeks...' : `${pagination.total} laporan terindeks`}
                            </div>
                        </div>

                        {/* Precision Command Search Input */}
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                fetchResults(filters, 1);
                            }}
                            className="panel p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                        >
                            <div className="relative flex-1">
                                <LuSearch className="w-4 h-4 text-ink-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    type="text"
                                    placeholder="Ketik nama barang, merek, warna, atau ciri khusus (mis. Dompet coklat, STNK, kunci Honda)..."
                                    value={filters.keyword}
                                    onChange={(e) => handleFilterChange('keyword', e.target.value)}
                                    className="w-full pl-10 pr-9 py-2.5 text-sm bg-transparent border-0 focus:ring-0 text-ink-950 placeholder:text-ink-400"
                                />
                                {filters.keyword && (
                                    <button
                                        type="button"
                                        onClick={() => handleFilterChange('keyword', '')}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-ink-400 hover:text-ink-700"
                                        aria-label="Hapus kata kunci"
                                    >
                                        <LuX className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                            <button
                                type="submit"
                                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-brand-800 text-white text-xs font-bold uppercase tracking-[0.06em] hover:bg-brand-900 transition-colors shrink-0"
                            >
                                <LuSearch className="w-3.5 h-3.5" />
                                <span>Telusuri</span>
                            </button>
                        </form>

                        {/* Quick Keyword Suggestions */}
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="text-ink-400 font-medium">Pencarian populer:</span>
                            {QUICK_KEYWORDS.map((kw) => {
                                const isSame = filters.keyword.toLowerCase() === kw.toLowerCase();
                                return (
                                    <button
                                        key={kw}
                                        type="button"
                                        onClick={() => handleFilterChange('keyword', isSame ? '' : kw)}
                                        className={`px-2.5 py-1 rounded-[4px] border text-xs font-medium transition-colors ${
                                            isSame
                                                ? 'bg-ink-950 text-white border-ink-950'
                                                : 'bg-white text-ink-600 border-ink-200 hover:border-brand-600 hover:text-brand-800'
                                        }`}
                                    >
                                        {kw}
                                    </button>
                                );
                            })}
                        </div>
                    </header>
                </Reveal>

                {/* Main Split: 3-col Sticky Filter Desk + 9-col Results */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Filter Desk */}
                    <aside className="lg:col-span-3 lg:sticky lg:top-20">
                        <div className="panel overflow-hidden">
                            <div className="panel-head">
                                <div className="flex items-center gap-2">
                                    <LuSlidersHorizontal className="w-4 h-4 text-brand-700" />
                                    <h2 className="text-xs font-bold uppercase tracking-[0.1em] text-ink-900">
                                        Penyaring
                                    </h2>
                                </div>
                                {hasActiveFilter && (
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 hover:text-brand-900"
                                    >
                                        <LuRotateCcw className="w-3 h-3" />
                                        <span>Reset</span>
                                    </button>
                                )}
                            </div>

                            <div className="divide-y divide-ink-200/80">
                                {/* 01 Tipe Laporan */}
                                <div className="p-4 space-y-2.5">
                                    <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                                        01 · Tipe Laporan
                                    </p>
                                    <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-canvas border border-ink-200">
                                        {[
                                            { value: 'all', label: 'Semua' },
                                            { value: 'lost', label: 'Hilang' },
                                            { value: 'found', label: 'Temuan' },
                                        ].map((opt) => {
                                            const active = filters.type === opt.value;
                                            return (
                                                <button
                                                    key={opt.value}
                                                    type="button"
                                                    onClick={() => handleFilterChange('type', opt.value)}
                                                    className={`py-1.5 rounded-md text-xs font-semibold transition-colors ${
                                                        active
                                                            ? 'bg-brand-800 text-white'
                                                            : 'text-ink-600 hover:text-ink-950'
                                                    }`}
                                                >
                                                    {opt.label}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {currentUserId && (
                                        <label className="mt-2.5 flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg bg-canvas/70 border border-ink-200 cursor-pointer select-none hover:border-ink-300 transition-colors">
                                            <span className="text-xs font-medium text-ink-700">
                                                Sembunyikan laporan saya
                                            </span>
                                            <button
                                                type="button"
                                                role="switch"
                                                aria-checked={filters.exclude_mine}
                                                onClick={() => handleFilterChange('exclude_mine', !filters.exclude_mine)}
                                                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                                                    filters.exclude_mine ? 'bg-brand-800' : 'bg-ink-300'
                                                }`}
                                            >
                                                <span
                                                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                                                        filters.exclude_mine ? 'translate-x-[18px]' : 'translate-x-0.5'
                                                    }`}
                                                />
                                            </button>
                                        </label>
                                    )}
                                </div>

                                {/* 02 Wilayah Kelurahan */}
                                <div className="p-4 space-y-2">
                                    <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                                        02 · Wilayah Kelurahan
                                    </p>
                                    <div className="space-y-1">
                                        <button
                                            type="button"
                                            onClick={() => handleFilterChange('region_id', '')}
                                            className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-colors border-l-2 ${
                                                !filters.region_id
                                                    ? 'bg-canvas border-l-brand-700 text-ink-950 font-semibold'
                                                    : 'border-l-transparent text-ink-600 hover:bg-canvas/60 hover:text-ink-950'
                                            }`}
                                        >
                                            <span>Semua Kelurahan</span>
                                        </button>
                                        {regions.map((region) => {
                                            const active = String(filters.region_id) === String(region.id);
                                            return (
                                                <button
                                                    key={region.id}
                                                    type="button"
                                                    onClick={() => handleFilterChange('region_id', String(region.id))}
                                                    className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-colors border-l-2 ${
                                                        active
                                                            ? 'bg-canvas border-l-brand-700 text-ink-950 font-semibold'
                                                            : 'border-l-transparent text-ink-600 hover:bg-canvas/60 hover:text-ink-950'
                                                    }`}
                                                >
                                                    <span>{region.name}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* 03 Kategori & Lokasi */}
                                <div className="p-4 space-y-3">
                                    <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                                        03 · Kategori &amp; Lokasi
                                    </p>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-ink-600 mb-1">
                                            Kategori Barang
                                        </label>
                                        <select
                                            value={filters.category}
                                            onChange={(e) => handleFilterChange('category', e.target.value)}
                                            className="w-full rounded-lg border border-ink-200 text-xs bg-canvas/50 focus:bg-white py-2 px-3 text-ink-900 focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                                        >
                                            <option value="">Semua Kategori</option>
                                            {categories.map((cat) => (
                                                <option key={cat} value={cat}>{cat}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-[11px] font-semibold text-ink-600 mb-1">
                                            Lokasi Spesifik
                                        </label>
                                        <div className="relative">
                                            <LuMapPin className="w-3.5 h-3.5 text-ink-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                            <input
                                                type="text"
                                                placeholder="Nama jalan atau tempat"
                                                value={filters.location}
                                                onChange={(e) => handleFilterChange('location', e.target.value)}
                                                className="w-full pl-8 pr-3 py-2 border border-ink-200 bg-canvas/50 focus:bg-white rounded-lg text-xs text-ink-900 focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* 04 Rentang Tanggal */}
                                <div className="p-4 space-y-2.5">
                                    <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                                        04 · Rentang Tanggal
                                    </p>
                                    <div className="grid grid-cols-1 gap-2">
                                        <div>
                                            <label className="block text-[11px] text-ink-500 mb-1">Dari</label>
                                            <input
                                                type="date"
                                                value={filters.date_from}
                                                onChange={(e) => handleFilterChange('date_from', e.target.value)}
                                                className="w-full rounded-lg border border-ink-200 text-xs bg-canvas/50 focus:bg-white py-1.5 px-2.5 text-ink-900 focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] text-ink-500 mb-1">Sampai</label>
                                            <input
                                                type="date"
                                                value={filters.date_to}
                                                onChange={(e) => handleFilterChange('date_to', e.target.value)}
                                                className="w-full rounded-lg border border-ink-200 text-xs bg-canvas/50 focus:bg-white py-1.5 px-2.5 text-ink-900 focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </aside>

                    {/* Results Column */}
                    <div className="lg:col-span-9 space-y-4">
                        {/* Results Utility Strip */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ink-200">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-semibold text-ink-700 tabular-nums">
                                    {loading
                                        ? 'Mencari berkas...'
                                        : `Menampilkan ${searchResults.length} dari ${pagination.total} laporan`}
                                </span>
                                {activeTags.map((t) => (
                                    <span
                                        key={t.key}
                                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-white border border-ink-200 text-[11px] font-medium text-ink-700"
                                    >
                                        <span>{t.label}</span>
                                        <button
                                            type="button"
                                            onClick={t.clear}
                                            className="text-ink-400 hover:text-ink-900"
                                            aria-label={`Hapus filter ${t.label}`}
                                        >
                                            <LuX className="w-3 h-3" />
                                        </button>
                                    </span>
                                ))}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                                <LuArrowUpDown className="w-3.5 h-3.5 text-ink-400" />
                                <select
                                    value={filters.sort_by}
                                    onChange={(e) => handleFilterChange('sort_by', e.target.value)}
                                    className="rounded-md border border-ink-200 bg-white py-1.5 pl-2.5 pr-7 text-xs font-medium text-ink-800 focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                                >
                                    {SORT_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Loading / Empty / Grid */}
                        {loading ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                                {[...Array(6)].map((_, i) => (
                                    <div key={i} className="panel overflow-hidden animate-pulse">
                                        <div className="h-[3px] bg-ink-200" />
                                        <div className="px-4 py-2.5 border-b border-ink-100 flex justify-between">
                                            <div className="h-3 w-14 bg-ink-200 rounded" />
                                            <div className="h-4 w-16 bg-ink-200 rounded" />
                                        </div>
                                        <div className="aspect-[16/10] bg-ink-100" />
                                        <div className="p-4 space-y-2.5">
                                            <div className="h-4 bg-ink-200 rounded w-3/4" />
                                            <div className="h-3 bg-ink-100 rounded w-full" />
                                            <div className="h-3 bg-ink-100 rounded w-1/2" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : searchResults.length === 0 ? (
                            <div className="panel px-6 py-16 text-center">
                                <div className="w-12 h-12 rounded-lg bg-canvas border border-ink-200 mx-auto mb-4 flex items-center justify-center text-ink-400">
                                    <LuSearchX className="w-5 h-5" />
                                </div>
                                <h3 className="text-base font-bold text-ink-950">Tidak ada laporan yang cocok</h3>
                                <p className="text-sm text-ink-500 mt-1 max-w-md mx-auto">
                                    {hasActiveFilter
                                        ? 'Coba perluas kata kunci atau hapus sebagian penyaring di sebelah kiri.'
                                        : 'Belum ada laporan terverifikasi yang tersedia untuk ditelusuri saat ini.'}
                                </p>
                                {hasActiveFilter && (
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-ink-300 bg-white text-xs font-semibold text-ink-800 hover:bg-canvas transition-colors"
                                    >
                                        <LuRotateCcw className="w-3.5 h-3.5" />
                                        <span>Reset semua penyaring</span>
                                    </button>
                                )}
                            </div>
                        ) : (
                            <>
                                <Stagger
                                    className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5"
                                    step={0.035}
                                    delay={0.04}
                                >
                                    {searchResults.map((report) => {
                                        const isLost = report.type === 'lost';
                                        const isBlurred = Boolean(report.is_photo_blurred || report.photo_blurred);
                                        const isOwnReport =
                                            currentUserId !== null && Number(report.user_id) === Number(currentUserId);
                                        return (
                                            <StaggerItem key={report.id}>
                                                <Link
                                                    href={`/reports/${report.id}`}
                                                    className={`group panel overflow-hidden flex flex-col h-full transition-all duration-200 ${
                                                        isOwnReport
                                                            ? 'border-saffron-500/80 ring-1 ring-inset ring-saffron-500/25 hover:border-saffron-600'
                                                            : 'hover:border-ink-400/80'
                                                    }`}
                                                >
                                                    <div
                                                        className={`h-[3px] w-full ${
                                                            isOwnReport
                                                                ? 'bg-saffron-500'
                                                                : isLost
                                                                    ? 'bg-rose-600'
                                                                    : 'bg-brand-700'
                                                        }`}
                                                    />

                                                    <div
                                                        className={`px-3.5 py-2.5 flex items-center justify-between gap-2 border-b ${
                                                            isOwnReport
                                                                ? 'bg-saffron-50/45 border-saffron-500/20'
                                                                : 'bg-canvas/40 border-ink-100'
                                                        }`}
                                                    >
                                                        <div className="flex items-center gap-1.5 min-w-0">
                                                            <span className="text-[11px] font-mono font-semibold text-ink-500 tabular-nums shrink-0">
                                                                REG #{report.id}
                                                            </span>
                                                            {isOwnReport && (
                                                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] bg-saffron-500 text-ink-950 text-[9.5px] font-extrabold uppercase tracking-[0.07em] shrink-0">
                                                                    <LuUserCheck className="w-2.5 h-2.5" strokeWidth={2.5} />
                                                                    <span>Milik Anda</span>
                                                                </span>
                                                            )}
                                                        </div>
                                                        <TypeBadge type={report.type} />
                                                    </div>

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

                                                    <div className="p-4 flex-1 flex flex-col">
                                                        {report.category && (
                                                            <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-400">
                                                                {report.category}
                                                            </span>
                                                        )}
                                                        <h3 className="mt-1 text-[15px] font-bold text-ink-950 leading-snug line-clamp-1 group-hover:text-brand-800 transition-colors">
                                                            {report.item_name}
                                                        </h3>
                                                        <p className="mt-1.5 text-xs text-ink-500 line-clamp-2 leading-relaxed">
                                                            {report.description || `Barang ${isLost ? 'hilang' : 'ditemukan'} di wilayah Kecamatan Sambikerep.`}
                                                        </p>

                                                        <div className="mt-3 space-y-1 text-[11.5px] text-ink-500">
                                                            <div className="flex items-center gap-1.5">
                                                                <LuMapPin className="w-3.5 h-3.5 text-ink-400 shrink-0" />
                                                                <span className="truncate">
                                                                    {report.location}
                                                                    {report.region ? `, ${report.region.name}` : ''}
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center gap-1.5 text-ink-400 tabular-nums">
                                                                <LuCalendar className="w-3.5 h-3.5 shrink-0" />
                                                                <span>{formatDate(report.date)}</span>
                                                            </div>
                                                        </div>

                                                        <div className="mt-auto pt-3.5 mt-4 border-t border-ink-100 flex items-center justify-between gap-2">
                                                            <StatusBadge status={report.status} />
                                                            <span
                                                                className={`inline-flex items-center gap-0.5 text-xs font-semibold transition-colors ${
                                                                    isOwnReport
                                                                        ? 'text-brand-800 group-hover:text-brand-950'
                                                                        : 'text-ink-500 group-hover:text-brand-700'
                                                                }`}
                                                            >
                                                                <span>{isOwnReport ? 'Kelola' : 'Detail'}</span>
                                                                <LuArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                                                            </span>
                                                        </div>
                                                    </div>
                                                </Link>
                                            </StaggerItem>
                                        );
                                    })}
                                </Stagger>

                                {pagination.last_page > 1 && (
                                    <div className="flex items-center justify-between pt-4 mt-4 border-t border-ink-200">
                                        <p className="text-xs text-ink-500 tabular-nums">
                                            Halaman <span className="font-semibold text-ink-900">{pagination.current_page}</span> dari{' '}
                                            <span className="font-semibold text-ink-900">{pagination.last_page}</span>
                                        </p>
                                        <div className="flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => handlePageChange(pagination.current_page - 1)}
                                                disabled={pagination.current_page === 1}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-ink-200 bg-white text-xs font-semibold text-ink-700 hover:bg-canvas disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                            >
                                                <LuChevronLeft className="w-3.5 h-3.5" />
                                                <span>Sebelumnya</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handlePageChange(pagination.current_page + 1)}
                                                disabled={pagination.current_page === pagination.last_page}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-ink-200 bg-white text-xs font-semibold text-ink-700 hover:bg-canvas disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                            >
                                                <span>Berikutnya</span>
                                                <LuChevronRight className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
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
