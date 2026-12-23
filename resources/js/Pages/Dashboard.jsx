import { useState, useEffect } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { LuShieldCheck, LuArrowLeftRight, LuPackageCheck, LuBell } from 'react-icons/lu';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import api from '@/services/api';
import AnimatedNumber from '@/Components/ui/AnimatedNumber';
import ScoreRing from '@/Components/ui/ScoreRing';
import { StatusBadge, TypeBadge } from '@/Components/ui/StatusBadge';
import { Reveal, Stagger, StaggerItem, EASE } from '@/Components/ui/Motion';

const KELURAHAN_OFFICES = [
    {
        name: 'Kel. Sambikerep',
        area: 'Pusat Kecamatan',
        photo: '/images/kelurahan/sambikerep.png',
        hours: '08.00–15.00 WIB',
    },
    {
        name: 'Kel. Made',
        area: 'Wilayah Barat',
        photo: '/images/kelurahan/made.png',
        hours: '08.00–15.00 WIB',
    },
    {
        name: 'Kel. Bringin',
        area: 'Wilayah Utara',
        photo: '/images/kelurahan/bringin.png',
        hours: '08.00–15.00 WIB',
    },
    {
        name: 'Kel. Lontar',
        area: 'Wilayah Selatan',
        photo: '/images/kelurahan/lontar.png',
        hours: '08.00–15.00 WIB',
    },
];

export default function Dashboard() {
    const { stats = {}, recentReports = [], auth } = usePage().props;
    const user = auth?.user;
    const userName = user?.name?.split(' ')[0] || 'Pengguna';
    const isSuperAdmin = user?.role === 'super_admin';
    const isAdmin = isSuperAdmin || user?.role === 'admin_kelurahan';

    const [greeting, setGreeting] = useState('Selamat datang');
    const [currentDate, setCurrentDate] = useState('');
    const [recommendations, setRecommendations] = useState([]);
    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const hour = new Date().getHours();
        if (hour < 11) setGreeting('Selamat pagi');
        else if (hour < 15) setGreeting('Selamat siang');
        else if (hour < 18) setGreeting('Selamat sore');
        else setGreeting('Selamat malam');

        setCurrentDate(
            new Date().toLocaleDateString('id-ID', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
            }),
        );
    }, []);

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                setLoading(true);
                const [recRes, actRes] = await Promise.all([api.get('/recommendations'), api.get('/activities')]);
                if (!mounted) return;
                if (recRes.data?.success) setRecommendations(recRes.data.data || []);
                if (actRes.data?.success) setActivities(actRes.data.data || []);
            } catch {
                if (mounted) setError('Gagal memuat rekomendasi dan aktivitas.');
            } finally {
                if (mounted) setLoading(false);
            }
        })();
        return () => {
            mounted = false;
        };
    }, []);

    const total = stats.total_reports ?? 0;
    const pending = stats.pending_reports ?? 0;
    const resolved = stats.resolved_reports ?? 0;
    const inProgress = Math.max(total - resolved, 0);
    const completionPct = total > 0 ? Math.round((resolved / total) * 100) : 0;

    const roleLabel = isSuperAdmin
        ? 'Admin Kecamatan'
        : isAdmin
            ? (user?.region_name ? `Admin ${user.region_name}` : 'Admin Kelurahan')
            : 'Warga Sambikerep';

    const kpis = [
        {
            label: 'Total laporan',
            value: total,
            hint: isAdmin ? 'Dalam cakupan wilayah' : 'Laporan yang Anda buat',
            href: '/reports',
            tone: 'text-ink-950',
            bar: 'bg-brand-600',
            dot: 'bg-brand-600',
            pct: total > 0 ? 100 : 0,
        },
        {
            label: 'Menunggu verifikasi',
            value: pending,
            hint: pending > 0 ? 'Perlu ditinjau admin' : 'Tidak ada antrean',
            href: isAdmin ? '/admin' : '/reports',
            tone: pending > 0 ? 'text-saffron-700' : 'text-ink-950',
            bar: 'bg-saffron-500',
            dot: 'bg-saffron-500',
            pct: total > 0 ? Math.round((pending / total) * 100) : 0,
        },
        {
            label: 'Dalam proses',
            value: inProgress,
            hint: 'Aktif dicocokkan lintas kelurahan',
            href: '/reports',
            tone: 'text-brand-700',
            bar: 'bg-brand-500',
            dot: 'bg-brand-500',
            pct: total > 0 ? Math.round((inProgress / total) * 100) : 0,
        },
        {
            label: 'Selesai',
            value: resolved,
            hint: total > 0 ? `${completionPct}% tingkat penyelesaian` : 'Belum ada yang selesai',
            href: '/reports',
            tone: 'text-emerald-700',
            bar: 'bg-emerald-600',
            dot: 'bg-emerald-600',
            pct: completionPct,
        },
    ];

    const shortcuts = [
        { icon: 'description', label: 'Semua laporan', desc: 'Pantau status dan riwayat laporan Anda', href: '/reports' },
        { icon: 'inventory_2', label: 'Papan temuan', desc: 'Barang tersimpan di 4 kelurahan', href: '/barang-temuan' },
        { icon: 'search', label: 'Cari barang', desc: 'Filter kategori, lokasi & tanggal', href: '/search' },
        { icon: 'compare_arrows', label: 'Pencocokan AI', desc: 'Lihat kandidat kecocokan otomatis', href: '/matches' },
    ];

    const formatDate = (d) =>
        d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

    return (
        <AuthenticatedLayout>
            <Head title="Dashboard" />

            <div className="w-full px-5 sm:px-8 py-6 space-y-6">
                {/* Banner Sapaan Teal dengan Sentuhan Foto Wilayah */}
                <Reveal>
                    <section className="relative overflow-hidden rounded-xl bg-brand-900 text-white border border-brand-800">
                        <img
                            src="/images/kelurahan/sambikerep.png"
                            alt=""
                            aria-hidden="true"
                            className="hidden md:block absolute right-0 inset-y-0 w-[45%] h-full object-cover object-center opacity-35"
                        />
                        <div
                            className="pointer-events-none absolute inset-0"
                            style={{
                                background:
                                    'linear-gradient(95deg, rgba(14, 52, 51, 1) 0%, rgba(14, 52, 51, 0.96) 52%, rgba(14, 52, 51, 0.55) 82%, rgba(14, 52, 51, 0.35) 100%)',
                            }}
                        />

                        <div className="relative z-10 px-6 py-6 sm:px-7 sm:py-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                            <div className="max-w-2xl">
                                <div className="flex flex-wrap items-center gap-2 text-xs text-brand-100/80">
                                    <span className="inline-flex items-center gap-1.5 font-medium">
                                        <span className="w-1.5 h-1.5 rounded-full bg-saffron-500" />
                                        {roleLabel}
                                    </span>
                                    <span className="text-brand-400">·</span>
                                    <span>{currentDate}</span>
                                </div>
                                <h1 className="mt-2 text-2xl sm:text-[28px] font-bold tracking-[-0.02em]">
                                    {greeting}, {userName}
                                </h1>
                                <p className="mt-1.5 text-[13px] text-brand-100/75 leading-relaxed max-w-xl">
                                    Pantau status laporan barang hilang maupun temuan Anda secara langsung. Sistem mencocokkan data dan foto lintas empat kelurahan Kecamatan Sambikerep.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                                <Link
                                    href="/barang-temuan"
                                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-white/10 border border-white/20 text-white text-[13px] font-semibold hover:bg-white/20 backdrop-blur-sm transition-colors"
                                >
                                    <span className="material-symbols-outlined text-[18px]">inventory_2</span>
                                    Papan Temuan
                                </Link>
                                <Link
                                    href="/reports/create"
                                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-saffron-500 text-ink-950 text-[13px] font-bold hover:bg-saffron-500/90 transition-colors"
                                >
                                    <span className="material-symbols-outlined text-[18px]">add</span>
                                    Buat Laporan
                                </Link>
                            </div>
                        </div>
                    </section>
                </Reveal>

                {/* Banner Perhatian jika ada antrean */}
                {pending > 0 && (
                    <Reveal delay={0.04}>
                        <Link
                            href={isAdmin ? '/admin' : '/reports'}
                            className="group flex items-center gap-3 px-4 py-3 rounded-xl bg-saffron-50 border border-saffron-500/30 hover:border-saffron-500/60 transition-colors"
                        >
                            <span className="material-symbols-outlined text-[20px] text-saffron-700">pending_actions</span>
                            <p className="flex-1 text-[13px] text-ink-800">
                                <strong className="font-bold tabular-nums">{pending}</strong>{' '}
                                {isAdmin ? 'laporan menunggu verifikasi Anda.' : 'laporan Anda menunggu verifikasi admin kelurahan.'}
                            </p>
                            <span className="text-[13px] font-semibold text-saffron-700 group-hover:translate-x-0.5 transition-transform">
                                {isAdmin ? 'Tinjau sekarang →' : 'Lihat →'}
                            </span>
                        </Link>
                    </Reveal>
                )}

                {/* Statistik Penuh dengan Bar Proporsi */}
                <Stagger
                    className="panel grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-ink-200 overflow-hidden"
                    step={0.06}
                    delay={0.08}
                >
                    {kpis.map((k, i) => (
                        <StaggerItem
                            key={k.label}
                            className={`${i % 2 === 1 ? 'border-l border-ink-200' : ''} ${i >= 1 ? 'lg:border-l lg:border-ink-200' : ''}`}
                        >
                            <Link href={k.href} className="block p-5 hover:bg-ink-50/70 transition-colors h-full">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="flex items-center gap-2 text-[12px] font-semibold text-ink-500">
                                        <span className={`w-2 h-2 rounded-full ${k.dot}`} />
                                        {k.label}
                                    </span>
                                    <span className="text-[11px] font-semibold text-ink-400 tabular-nums">{k.pct}%</span>
                                </div>
                                <div className={`mt-2.5 text-[34px] leading-none font-extrabold tracking-tight ${k.tone}`}>
                                    <AnimatedNumber value={k.value} />
                                </div>
                                <div className="mt-3 h-1 w-full rounded-full bg-ink-100 overflow-hidden">
                                    <motion.div
                                        className={`h-full rounded-full ${k.bar}`}
                                        initial={{ width: 0 }}
                                        animate={{ width: `${Math.max(k.pct, k.value > 0 ? 12 : 0)}%` }}
                                        transition={{ duration: 0.9, delay: 0.15 + i * 0.06, ease: EASE }}
                                    />
                                </div>
                                <p className="mt-2 text-xs text-ink-500">{k.hint}</p>
                            </Link>
                        </StaggerItem>
                    ))}
                </Stagger>

                {/* Grid Utama 12 Kolom Penuh */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                    {/* Kolom Kiri (8 kolom): Laporan Terbaru + Titik Layanan 4 Kelurahan */}
                    <div className="xl:col-span-8 space-y-6">
                        <Reveal delay={0.14}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <div>
                                        <h2 className="text-[15px] font-bold text-ink-950">Laporan terbaru</h2>
                                        <p className="text-xs text-ink-500 mt-0.5">Lima laporan terakhir dalam cakupan Anda</p>
                                    </div>
                                    <Link href="/reports" className="text-[13px] font-semibold text-brand-700 hover:text-brand-800">
                                        Semua laporan →
                                    </Link>
                                </div>

                                {recentReports.length === 0 ? (
                                    <div className="px-5 py-12 text-center">
                                        <p className="text-sm font-semibold text-ink-900">Belum ada laporan</p>
                                        <p className="text-xs text-ink-500 mt-1">Mulai dengan membuat laporan barang hilang atau temuan.</p>
                                        <Link
                                            href="/reports/create"
                                            className="mt-4 inline-flex px-4 py-2 rounded-lg bg-brand-700 text-white text-[13px] font-semibold hover:bg-brand-800 transition-colors"
                                        >
                                            Buat laporan pertama
                                        </Link>
                                    </div>
                                ) : (
                                    <>
                                        <div className="hidden md:grid grid-cols-12 gap-3 px-5 py-2.5 bg-ink-50 border-b border-ink-200 text-[11px] font-bold uppercase tracking-wider text-ink-500">
                                            <span className="col-span-5">Barang</span>
                                            <span className="col-span-2">Jenis</span>
                                            <span className="col-span-2">Status</span>
                                            <span className="col-span-3 text-right">Tanggal</span>
                                        </div>
                                        <Stagger className="divide-y divide-ink-200" step={0.05} delay={0.2}>
                                            {recentReports.map((r) => (
                                                <StaggerItem key={r.id}>
                                                    <Link
                                                        href={`/reports/${r.id}`}
                                                        className="grid grid-cols-12 gap-3 items-center px-5 py-3.5 hover:bg-brand-50/50 transition-colors"
                                                    >
                                                        <div className="col-span-12 md:col-span-5 flex items-center gap-3 min-w-0">
                                                            <div className="w-11 h-11 rounded-lg bg-ink-100 border border-ink-200 overflow-hidden shrink-0 flex items-center justify-center">
                                                                {r.photo ? (
                                                                    <img src={`/storage/${r.photo}`} alt={r.item_name} className="w-full h-full object-cover" />
                                                                ) : (
                                                                    <span className="material-symbols-outlined text-ink-400 text-[20px]">inventory_2</span>
                                                                )}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <div className="text-[13px] font-semibold text-ink-950 truncate">{r.item_name}</div>
                                                                <div className="text-xs text-ink-500 truncate">{r.location}</div>
                                                            </div>
                                                        </div>
                                                        <div className="hidden md:block col-span-2">
                                                            <TypeBadge type={r.type} />
                                                        </div>
                                                        <div className="hidden md:block col-span-2">
                                                            <StatusBadge status={r.status} />
                                                        </div>
                                                        <div className="hidden md:block col-span-3 text-right text-xs text-ink-500 tabular-nums">
                                                            {formatDate(r.date || r.created_at)}
                                                        </div>
                                                    </Link>
                                                </StaggerItem>
                                            ))}
                                        </Stagger>
                                    </>
                                )}
                            </section>
                        </Reveal>

                        {/* Titik Layanan 4 Kantor Kelurahan Sambikerep */}
                        <Reveal delay={0.2}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <div>
                                        <h2 className="text-[15px] font-bold text-ink-950">Titik Layanan Kelurahan</h2>
                                        <p className="text-xs text-ink-500 mt-0.5">Lokasi penyimpanan fisik &amp; serah terima resmi tanpa biaya</p>
                                    </div>
                                    <Link href="/barang-temuan" className="text-[13px] font-semibold text-brand-700 hover:text-brand-800">
                                        Lihat papan temuan →
                                    </Link>
                                </div>
                                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                                    {KELURAHAN_OFFICES.map((office) => (
                                        <Link
                                            key={office.name}
                                            href="/barang-temuan"
                                            className="lift group rounded-lg border border-ink-200 overflow-hidden bg-ink-50/40 hover:border-brand-500"
                                        >
                                            <div className="h-24 bg-ink-100 overflow-hidden relative">
                                                <img
                                                    src={office.photo}
                                                    alt={office.name}
                                                    loading="lazy"
                                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                />
                                                <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded bg-brand-950/75 backdrop-blur-sm text-[10px] font-medium text-white">
                                                    {office.area}
                                                </span>
                                            </div>
                                            <div className="p-3">
                                                <div className="text-[13px] font-bold text-ink-950 truncate">{office.name}</div>
                                                <div className="mt-1 flex items-center gap-1 text-[11px] text-ink-500">
                                                    <span className="material-symbols-outlined text-[13px] text-brand-600">schedule</span>
                                                    <span>{office.hours}</span>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        </Reveal>

                        {/* Aktivitas Terkini */}
                        <Reveal delay={0.26}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <div>
                                        <h2 className="text-[15px] font-bold text-ink-950">Aktivitas terkini</h2>
                                        <p className="text-xs text-ink-500 mt-0.5">Pembaruan status laporan, pencocokan AI, dan klaim</p>
                                    </div>
                                    <Link href="/notifications" className="text-[13px] font-semibold text-brand-700 hover:text-brand-800">
                                        Semua notifikasi →
                                    </Link>
                                </div>
                                {loading ? (
                                    <div className="px-5 py-8 text-sm text-ink-500">Memuat aktivitas...</div>
                                ) : activities.length === 0 ? (
                                    <div className="px-5 py-8 text-sm text-ink-500">Belum ada aktivitas.</div>
                                ) : (
                                    <ol className="px-5 py-4">
                                        {activities.slice(0, 5).map((a, idx, arr) => {
                                            const cleanTitle = (a.title || 'Pembaruan laporan')
                                                .replace(/^[\p{Extended_Pictographic}\u2600-\u27BF\uFE0F\s]+/u, '')
                                                .trim() || 'Pembaruan laporan';
                                            const lower = `${cleanTitle} ${a.message || ''}`.toLowerCase();
                                            const ActivityIcon = lower.includes('cocok') || lower.includes('match') || lower.includes('imei')
                                                ? LuArrowLeftRight
                                                : lower.includes('klaim') || lower.includes('serah') || lower.includes('diterima')
                                                    ? LuPackageCheck
                                                    : lower.includes('verifikasi') || lower.includes('selesai')
                                                        ? LuShieldCheck
                                                        : LuBell;
                                            return (
                                                <li key={idx} className="relative flex gap-3.5 pb-4 last:pb-0">
                                                    {idx < arr.length - 1 && (
                                                        <span className="absolute left-[13px] top-7 bottom-0 w-px bg-ink-200" />
                                                    )}
                                                    <span className="relative mt-0.5 w-7 h-7 rounded-md bg-canvas border border-ink-200 flex items-center justify-center text-brand-700 shrink-0">
                                                        <ActivityIcon className="w-3.5 h-3.5" strokeWidth={2.2} />
                                                    </span>
                                                    <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 pt-0.5">
                                                        <div className="min-w-0">
                                                            <p className="text-[13px] font-semibold text-ink-950 truncate">
                                                                {cleanTitle}
                                                            </p>
                                                            {a.message && <p className="text-xs text-ink-500 line-clamp-1 mt-0.5">{a.message}</p>}
                                                        </div>
                                                        <span className="text-xs text-ink-400 shrink-0 tabular-nums">{a.created_at || 'Baru saja'}</span>
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ol>
                                )}
                            </section>
                        </Reveal>
                    </div>

                    {/* Kolom Kanan (4 kolom): Kecocokan AI + Pintasan + Panduan Cepat */}
                    <div className="xl:col-span-4 space-y-6">
                        <Reveal delay={0.18}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <div>
                                        <h2 className="text-[15px] font-bold text-ink-950">Kecocokan AI</h2>
                                        <p className="text-xs text-ink-500 mt-0.5">Kandidat otomatis untuk laporan Anda</p>
                                    </div>
                                    <Link href="/matches" className="text-[13px] font-semibold text-brand-700 hover:text-brand-800">
                                        Lihat →
                                    </Link>
                                </div>
                                {loading ? (
                                    <div className="px-5 py-8 text-sm text-ink-500">Memuat rekomendasi...</div>
                                ) : error ? (
                                    <div className="px-5 py-8 text-sm text-saffron-700">{error}</div>
                                ) : recommendations.length === 0 ? (
                                    <div className="px-5 py-6 space-y-3">
                                        <div className="flex items-start gap-3 p-3.5 rounded-lg bg-brand-50/70 border border-brand-200/70">
                                            <span className="material-symbols-outlined text-[20px] text-brand-700 mt-0.5 shrink-0">
                                                radar
                                            </span>
                                            <div>
                                                <p className="text-[13px] font-semibold text-ink-950">Pemantauan aktif lintas 4 kelurahan</p>
                                                <p className="text-xs text-ink-600 mt-0.5 leading-relaxed">
                                                    Begitu ada laporan baru yang cocok secara teks, visual foto, atau IMEI, notifikasi otomatis dikirim ke akun Anda.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="divide-y divide-ink-200">
                                        {recommendations.slice(0, 4).map((item, idx) => (
                                            <Link
                                                key={idx}
                                                href={`/reports/${item.matched_report_id || item.id}`}
                                                className="flex items-center gap-3.5 px-5 py-3.5 hover:bg-brand-50/50 transition-colors"
                                            >
                                                <ScoreRing value={item.match_score || item.similarity || 0} />
                                                <div className="min-w-0 flex-1">
                                                    <div className="text-[13px] font-semibold text-ink-950 truncate">
                                                        {item.matched_report_name || item.name}
                                                    </div>
                                                    <div className="text-xs text-ink-500 truncate">
                                                        Cocok dengan {item.user_report_name}
                                                    </div>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </section>
                        </Reveal>

                        <Reveal delay={0.22}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <h2 className="text-[15px] font-bold text-ink-950">Pintasan layanan</h2>
                                </div>
                                <div className="divide-y divide-ink-200">
                                    {shortcuts.map((s) => (
                                        <Link
                                            key={s.href}
                                            href={s.href}
                                            className="group flex items-center gap-3 px-5 py-3 hover:bg-brand-50/50 transition-colors"
                                        >
                                            <span className="material-symbols-outlined text-[20px] text-brand-600">{s.icon}</span>
                                            <div className="min-w-0 flex-1">
                                                <div className="text-[13px] font-semibold text-ink-950">{s.label}</div>
                                                <div className="text-xs text-ink-500">{s.desc}</div>
                                            </div>
                                            <span className="text-ink-300 group-hover:text-brand-700 group-hover:translate-x-0.5 transition-all">
                                                →
                                            </span>
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        </Reveal>

                        <Reveal delay={0.28}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <h2 className="text-[15px] font-bold text-ink-950">Tips agar cepat ditemukan</h2>
                                </div>
                                <div className="divide-y divide-ink-200 text-xs">
                                    {[
                                        ['01', 'Lengkapi ciri khusus & IMEI', 'Cantumkan goresan unik, stiker, atau IMEI 15 digit untuk perangkat elektronik.'],
                                        ['02', 'Tandai koordinat lokasi', 'Titik peta yang akurat membantu verifikasi lintas kelurahan.'],
                                        ['03', 'Masa klaim 30 hari', 'Ambil barang secara gratis di kantor kelurahan dengan kartu identitas.'],
                                    ].map(([num, title, desc]) => (
                                        <div key={num} className="px-5 py-3.5 flex items-start gap-3">
                                            <span className="text-[11px] font-bold text-brand-700 tabular-nums pt-0.5">{num}</span>
                                            <div>
                                                <div className="font-semibold text-ink-950">{title}</div>
                                                <p className="mt-0.5 text-ink-500 leading-relaxed">{desc}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        </Reveal>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
