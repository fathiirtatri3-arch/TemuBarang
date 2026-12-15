import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function MatchesList() {
    const { matches = [], stats = {} } = usePage().props;
    const [filter, setFilter] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [refreshing, setRefreshing] = useState(false);

    const handleRefresh = () => {
        setRefreshing(true);
        router.reload({
            only: ['matches', 'stats'],
            onFinish: () => setRefreshing(false),
        });
    };

    const filteredMatches = matches.filter((match) => {
        const matchesFilter =
            filter === 'all' ||
            (filter === 'high' && match.match_score >= 65) ||
            (filter === 'medium' && match.match_score >= 35 && match.match_score < 65);

        const q = searchTerm.trim().toLowerCase();
        const matchesSearch =
            q === '' ||
            (match.user_report_name || '').toLowerCase().includes(q) ||
            (match.matched_report_name || '').toLowerCase().includes(q);

        return matchesFilter && matchesSearch;
    });

    const formatDate = (date) => {
        if (!date) return 'Tanggal tidak tersedia';
        return new Date(date).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Pencocokan AI" />

            <div className="w-full px-6 sm:px-10 lg:px-12 py-8 sm:py-10 space-y-8">
                {/* Editorial Header */}
                <div className="pb-6 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                            Analisis Otomatis
                        </p>
                        <h1 className="mt-1.5 text-2xl sm:text-3xl font-semibold text-neutral-950 tracking-[-0.025em]">
                            Pencocokan Barang AI
                        </h1>
                        <p className="text-sm text-neutral-500 mt-1">
                            Membandingkan laporan terverifikasi Anda lintas 4 kelurahan memakai IMEI, teks, dan Computer Vision.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleRefresh}
                        disabled={refreshing}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-neutral-950 hover:bg-neutral-800 text-white text-sm font-semibold transition-colors disabled:opacity-50 shrink-0"
                    >
                        <span className={`material-symbols-outlined text-[17px] ${refreshing ? 'animate-spin' : ''}`}>
                            refresh
                        </span>
                        <span>{refreshing ? 'Memperbarui...' : 'Perbarui Data'}</span>
                    </button>
                </div>

                {/* Segmented Hairline KPI Bar */}
                <div className="bg-white border border-neutral-200 rounded-xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 overflow-hidden">
                    <div className="p-5 sm:p-6">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">
                            Total Kecocokan
                        </div>
                        <div className="mt-2 text-3xl sm:text-4xl font-semibold text-neutral-950 tabular-nums tracking-[-0.03em]">
                            {stats.total_matches || 0}
                        </div>
                        <p className="mt-1 text-xs text-neutral-500">Kandidat dengan skor minimal 35%</p>
                    </div>

                    <div className="p-5 sm:p-6">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">
                            Sangat Cocok (≥65%)
                        </div>
                        <div className="mt-2 text-3xl sm:text-4xl font-semibold text-emerald-700 tabular-nums tracking-[-0.03em]">
                            {stats.high_score || 0}
                        </div>
                        <p className="mt-1 text-xs text-neutral-500">Prioritas untuk segera diperiksa</p>
                    </div>

                    <div className="p-5 sm:p-6">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">
                            Cukup Cocok (35–64%)
                        </div>
                        <div className="mt-2 text-3xl sm:text-4xl font-semibold text-amber-700 tabular-nums tracking-[-0.03em]">
                            {stats.medium_score || 0}
                        </div>
                        <p className="mt-1 text-xs text-neutral-500">Perlu pengecekan detail manual</p>
                    </div>
                </div>

                {/* Filter Controls */}
                <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
                    <div className="relative flex-1">
                        <span className="material-symbols-outlined text-[18px] text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                            search
                        </span>
                        <input
                            type="text"
                            placeholder="Cari nama barang..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-white border border-neutral-300 rounded-lg text-sm focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                        />
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto shrink-0">
                        {[
                            { id: 'all', label: 'Semua' },
                            { id: 'high', label: 'Sangat Cocok' },
                            { id: 'medium', label: 'Cukup Cocok' },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setFilter(tab.id)}
                                className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                                    filter === tab.id
                                        ? 'bg-neutral-950 text-white'
                                        : 'bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-950'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Results */}
                {filteredMatches.length === 0 ? (
                    <div className="bg-white border border-neutral-200 rounded-xl py-16 px-6 text-center">
                        <h3 className="text-base font-semibold text-neutral-950">Belum Ada Kecocokan</h3>
                        <p className="text-sm text-neutral-500 mt-1 max-w-md mx-auto">
                            {searchTerm
                                ? 'Tidak ada kandidat yang sesuai dengan kata kunci pencarian Anda.'
                                : 'Hasil pencocokan muncul otomatis setelah laporan Anda diverifikasi dan ada laporan lawan tipe yang sesuai.'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {filteredMatches.map((match, idx) => (
                            <article
                                key={`${match.user_report_id}-${match.matched_report_id}-${idx}`}
                                className="bg-white rounded-xl border border-neutral-200 overflow-hidden flex flex-col hover:border-neutral-400 transition-colors"
                            >
                                <div className="p-5 flex-1 space-y-4">
                                    {/* Top Score Row */}
                                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-neutral-200">
                                        <span
                                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold tabular-nums ${
                                                match.match_score >= 65
                                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                            }`}
                                        >
                                            <span className="material-symbols-outlined text-[15px]">
                                                {match.match_score >= 65 ? 'verified' : 'info'}
                                            </span>
                                            {match.match_score}% Cocok
                                        </span>
                                        <span className="text-xs text-neutral-500 tabular-nums">
                                            Teks {match.text_score}% · Foto {match.photo_score}%
                                        </span>
                                    </div>

                                    {/* Laporan Anda */}
                                    <div className="p-3.5 bg-[#FAF9F7] rounded-lg border border-neutral-200">
                                        <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-neutral-500 mb-2">
                                            {match.user_report_type === 'lost' ? 'Laporan Hilang Anda' : 'Laporan Temuan Anda'}
                                        </p>
                                        <div className="flex items-center gap-3.5">
                                            <div className="w-14 h-14 rounded-lg bg-neutral-200/70 overflow-hidden shrink-0 flex items-center justify-center">
                                                {match.user_report_photo ? (
                                                    <img
                                                        src={`/storage/${match.user_report_photo}`}
                                                        alt={match.user_report_name}
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <span className="material-symbols-outlined text-neutral-400 text-[22px]">inventory_2</span>
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <h4 className="font-semibold text-neutral-950 text-sm truncate">
                                                    {match.user_report_name}
                                                </h4>
                                                <p className="text-xs text-neutral-500 tabular-nums mt-0.5">
                                                    ID #{match.user_report_id}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Kandidat Cocok */}
                                    <div className="p-3.5 bg-white rounded-lg border border-neutral-300">
                                        <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-neutral-950 mb-2">
                                            {match.matched_report_type === 'lost' ? 'Kandidat Laporan Hilang' : 'Kandidat Barang Temuan'}
                                        </p>
                                        <div className="flex items-center gap-3.5">
                                            <div className="w-14 h-14 rounded-lg bg-neutral-200/70 overflow-hidden shrink-0 flex items-center justify-center">
                                                {match.matched_photo ? (
                                                    <img
                                                        src={`/storage/${match.matched_photo}`}
                                                        alt={match.matched_report_name}
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <span className="material-symbols-outlined text-neutral-400 text-[22px]">inventory_2</span>
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <h4 className="font-semibold text-neutral-950 text-sm truncate">
                                                    {match.matched_report_name}
                                                </h4>
                                                <p className="text-xs text-neutral-500 truncate mt-0.5">
                                                    {match.matched_location || 'Lokasi tidak tersedia'} · {formatDate(match.matched_date)}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="px-5 py-3.5 bg-[#FAF9F7] border-t border-neutral-200 flex justify-end">
                                    <Link
                                        href={
                                            match.user_report_type === 'lost' && match.matched_report_type === 'found'
                                                ? `/reports/${match.matched_report_id}?lost_report_id=${match.user_report_id}`
                                                : `/reports/${match.matched_report_id}`
                                        }
                                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-neutral-950 hover:bg-neutral-800 text-white font-semibold text-xs transition-colors"
                                    >
                                        <span className="material-symbols-outlined text-[16px]">visibility</span>
                                        <span>Lihat Detail &amp; Klaim</span>
                                    </Link>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
