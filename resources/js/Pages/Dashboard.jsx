import { useState, useEffect } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import api from '@/services/api';

export default function Dashboard() {
    const { stats = {}, auth } = usePage().props;
    const user = auth?.user;
    const userName = user?.name || 'Pengguna';
    const isSuperAdmin = user?.role === 'super_admin';
    const isAdmin = isSuperAdmin || user?.role === 'admin_kelurahan';

    const [greeting, setGreeting] = useState('Selamat Datang');
    const [currentDate, setCurrentDate] = useState('');
    const [recommendations, setRecommendations] = useState([]);
    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const hour = new Date().getHours();
        if (hour < 12) setGreeting('Selamat Pagi');
        else if (hour < 15) setGreeting('Selamat Siang');
        else if (hour < 18) setGreeting('Selamat Sore');
        else setGreeting('Selamat Malam');

        setCurrentDate(
            new Date().toLocaleDateString('id-ID', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
            })
        );
    }, []);

    useEffect(() => {
        let mounted = true;
        const fetchData = async () => {
            try {
                setLoading(true);
                const [recRes, actRes] = await Promise.all([
                    api.get('/recommendations'),
                    api.get('/activities'),
                ]);
                if (!mounted) return;
                if (recRes.data?.success) setRecommendations(recRes.data.data || []);
                if (actRes.data?.success) setActivities(actRes.data.data || []);
            } catch {
                if (mounted) setError('Gagal memuat ringkasan rekomendasi dan aktivitas.');
            } finally {
                if (mounted) setLoading(false);
            }
        };
        fetchData();
        return () => {
            mounted = false;
        };
    }, []);

    const totalReports = stats.total_reports ?? 0;
    const pendingReports = stats.pending_reports ?? 0;
    const resolvedReports = stats.resolved_reports ?? 0;
    const activeReports = Math.max(totalReports - resolvedReports, 0);

    const roleLabel = isSuperAdmin
        ? 'Admin Kecamatan'
        : isAdmin
            ? (user?.region_name ? `Admin ${user.region_name}` : 'Admin Kelurahan')
            : 'Warga Sambikerep';

    const statItems = [
        {
            key: 'total',
            label: 'Total Laporan',
            value: totalReports,
            sub: isAdmin ? 'Dalam cakupan wilayah Anda' : 'Laporan yang Anda buat',
            href: '/reports',
        },
        {
            key: 'pending',
            label: 'Menunggu Verifikasi',
            value: pendingReports,
            sub: pendingReports > 0 ? 'Perlu ditinjau admin kelurahan' : 'Tidak ada antrean tertunda',
            href: isAdmin ? '/admin' : '/reports',
        },
        {
            key: 'resolved',
            label: 'Laporan Selesai',
            value: resolvedReports,
            sub: 'Telah diserahkan atau ditindaklanjuti',
            href: '/reports',
        },
        {
            key: 'active',
            label: 'Dalam Proses',
            value: activeReports,
            sub: 'Aktif dicocokkan lintas kelurahan',
            href: '/reports',
        },
    ];

    const quickLinks = [
        { label: 'Buat Laporan', desc: 'Laporkan barang hilang atau temuan baru', href: '/reports/create' },
        { label: 'Papan Temuan', desc: 'Lihat barang tersimpan di 4 kelurahan', href: '/barang-temuan' },
        { label: 'Cari Barang', desc: 'Filter berdasarkan kategori dan wilayah', href: '/search' },
        { label: 'Pencocokan AI', desc: 'Tinjau kandidat kecocokan otomatis', href: '/matches' },
    ];

    const tips = [
        {
            num: '01',
            title: 'Catat Ciri Khusus atau IMEI',
            desc: 'Untuk perangkat elektronik, simpan nomor IMEI 15 digit. Untuk barang lain, catat ciri unik yang tidak terlihat pada foto.',
        },
        {
            num: '02',
            title: 'Gunakan Foto Jelas dan Terang',
            desc: 'Foto dengan pencahayaan baik meningkatkan akurasi pencocokan Computer Vision lintas kelurahan.',
        },
        {
            num: '03',
            title: 'Serah Terima di Kantor Kelurahan',
            desc: 'Seluruh proses pengambilan barang dilakukan gratis dan terverifikasi resmi di kantor kelurahan terkait.',
        },
    ];

    return (
        <AuthenticatedLayout>
            <Head title="Dashboard" />

            <div className="w-full px-6 sm:px-10 lg:px-12 py-8 sm:py-10 space-y-10">
                {/* Editorial Greeting Header */}
                <section className="pb-8 border-b border-neutral-200 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                    <div>
                        <p className="text-xs font-medium text-neutral-500">
                            {roleLabel} · {currentDate}
                        </p>
                        <h1 className="mt-2 text-3xl sm:text-4xl font-semibold text-neutral-950 tracking-[-0.03em]">
                            {greeting}, {userName}
                        </h1>
                        {pendingReports > 0 && (
                            <p className="mt-2 text-sm text-amber-800">
                                Terdapat <strong className="tabular-nums">{pendingReports}</strong> laporan yang sedang menunggu verifikasi admin kelurahan.
                            </p>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <Link
                            href="/search"
                            className="inline-flex items-center justify-center px-5 py-2.5 rounded-full border border-neutral-300 bg-white text-neutral-900 text-sm font-medium hover:bg-neutral-50 transition-colors"
                        >
                            Cari Barang
                        </Link>
                        <Link
                            href="/reports/create"
                            className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors"
                        >
                            Buat Laporan
                        </Link>
                    </div>
                </section>

                {/* Segmented Hairline KPI Bar */}
                <section className="bg-white border border-neutral-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 sm:divide-x divide-neutral-200 overflow-hidden">
                    {statItems.map((stat) => (
                        <Link
                            key={stat.key}
                            href={stat.href}
                            className="group block p-5 sm:p-6 hover:bg-neutral-50/80 transition-colors"
                        >
                            <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500 group-hover:text-neutral-900 transition-colors">
                                {stat.label}
                            </div>
                            <div className="mt-2 text-3xl sm:text-4xl font-semibold text-neutral-950 tabular-nums tracking-[-0.03em]">
                                {stat.value}
                            </div>
                            <p className="mt-1.5 text-xs text-neutral-500 leading-relaxed">{stat.sub}</p>
                        </Link>
                    ))}
                </section>

                {/* Quick Navigation Strip — Minimal Hairline Columns */}
                <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {quickLinks.map((action) => (
                        <Link
                            key={action.href}
                            href={action.href}
                            className="group bg-white border border-neutral-200 rounded-xl p-5 hover:border-neutral-950 transition-colors flex flex-col justify-between"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-semibold text-neutral-950">{action.label}</span>
                                <span className="text-neutral-400 group-hover:text-neutral-950 group-hover:translate-x-0.5 transition-all text-sm">
                                    →
                                </span>
                            </div>
                            <p className="mt-2 text-xs text-neutral-500 leading-relaxed">{action.desc}</p>
                        </Link>
                    ))}
                </section>

                {/* Main Split: Rekomendasi AI + Panduan */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <section className="lg:col-span-8 bg-white border border-neutral-200 rounded-xl p-6">
                        <div className="flex items-baseline justify-between pb-4 border-b border-neutral-200">
                            <div>
                                <h2 className="text-base font-semibold text-neutral-950">Rekomendasi Kecocokan AI</h2>
                                <p className="text-xs text-neutral-500 mt-0.5">
                                    Kandidat barang yang berpotensi cocok dengan laporan terverifikasi Anda
                                </p>
                            </div>
                            <Link
                                href="/matches"
                                className="text-xs font-semibold text-neutral-900 hover:text-neutral-600 transition-colors shrink-0"
                            >
                                Lihat semua →
                            </Link>
                        </div>

                        {loading ? (
                            <div className="py-10 text-sm text-neutral-500">
                                Memuat rekomendasi kecocokan...
                            </div>
                        ) : error ? (
                            <div className="py-10 text-sm text-amber-800">
                                {error}
                            </div>
                        ) : recommendations.length === 0 ? (
                            <div className="py-10">
                                <p className="text-sm font-semibold text-neutral-900">
                                    Belum ada rekomendasi kecocokan saat ini.
                                </p>
                                <p className="text-xs text-neutral-500 mt-1 max-w-md leading-relaxed">
                                    Rekomendasi muncul otomatis setelah laporan Anda diverifikasi oleh admin kelurahan dan ditemukan kecocokan lintas wilayah.
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-neutral-200 mt-1">
                                {recommendations.slice(0, 4).map((item, idx) => {
                                    const score = item.match_score || item.similarity || 0;
                                    const scoreTone =
                                        score >= 80
                                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                            : score >= 60
                                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                                : 'bg-neutral-100 text-neutral-700 border-neutral-200';
                                    return (
                                        <Link
                                            key={idx}
                                            href={`/reports/${item.matched_report_id || item.id}`}
                                            className="group py-4 flex items-center gap-4 hover:bg-neutral-50 transition-colors px-2 -mx-2 rounded-lg"
                                        >
                                            <div className="w-14 h-14 rounded-md bg-neutral-200/70 overflow-hidden shrink-0 flex items-center justify-center">
                                                {item.matched_photo ? (
                                                    <img
                                                        src={`/storage/${item.matched_photo}`}
                                                        alt={item.matched_report_name}
                                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                    />
                                                ) : (
                                                    <span className="material-symbols-outlined text-neutral-400 text-[20px]">inventory_2</span>
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2.5 flex-wrap">
                                                    <h3 className="font-semibold text-neutral-950 text-sm truncate">
                                                        {item.matched_report_name || item.name}
                                                    </h3>
                                                    <span className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold tabular-nums ${scoreTone}`}>
                                                        {score}% cocok
                                                    </span>
                                                </div>
                                                <p className="text-xs text-neutral-500 mt-0.5 truncate">
                                                    Cocok dengan: {item.user_report_name}
                                                </p>
                                            </div>
                                            <span className="text-xs text-neutral-400 group-hover:text-neutral-950 transition-colors shrink-0">
                                                Lihat →
                                            </span>
                                        </Link>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    <aside className="lg:col-span-4 bg-white border border-neutral-200 rounded-xl p-6">
                        <div className="pb-4 border-b border-neutral-200">
                            <h2 className="text-base font-semibold text-neutral-950">Panduan Pelaporan</h2>
                        </div>
                        <div className="divide-y divide-neutral-200">
                            {tips.map((tip) => (
                                <div key={tip.num} className="py-4 last:pb-0">
                                    <div className="text-[11px] font-semibold text-neutral-400 tabular-nums">
                                        {tip.num}
                                    </div>
                                    <h3 className="mt-1 text-sm font-semibold text-neutral-950">{tip.title}</h3>
                                    <p className="mt-1 text-xs text-neutral-600 leading-relaxed">{tip.desc}</p>
                                </div>
                            ))}
                        </div>
                    </aside>
                </div>

                {/* Aktivitas Terkini */}
                <section className="bg-white border border-neutral-200 rounded-xl p-6">
                    <div className="flex items-baseline justify-between pb-4 border-b border-neutral-200">
                        <div>
                            <h2 className="text-base font-semibold text-neutral-950">Aktivitas Terkini</h2>
                            <p className="text-xs text-neutral-500 mt-0.5">Notifikasi dan pembaruan status laporan terbaru</p>
                        </div>
                        <Link
                            href="/notifications"
                            className="text-xs font-semibold text-neutral-900 hover:text-neutral-600 transition-colors"
                        >
                            Buka notifikasi →
                        </Link>
                    </div>

                    {loading ? (
                        <div className="py-8 text-sm text-neutral-500">Memuat aktivitas...</div>
                    ) : activities.length === 0 ? (
                        <div className="py-8 text-sm text-neutral-500">
                            Belum ada aktivitas terkini.
                        </div>
                    ) : (
                        <div className="divide-y divide-neutral-200">
                            {activities.slice(0, 5).map((activity, idx) => (
                                <div key={idx} className="py-4 last:pb-0 flex items-baseline justify-between gap-6">
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-neutral-950 truncate">
                                            {activity.title || 'Pembaruan Laporan'}
                                        </p>
                                        {activity.message && (
                                            <p className="text-xs text-neutral-500 mt-0.5 line-clamp-1">
                                                {activity.message}
                                            </p>
                                        )}
                                    </div>
                                    <span className="text-xs text-neutral-400 shrink-0 whitespace-nowrap tabular-nums">
                                        {activity.created_at || 'Baru saja'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
