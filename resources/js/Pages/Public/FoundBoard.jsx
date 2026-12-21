import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { motion } from 'framer-motion';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AnimatedNumber from '@/Components/ui/AnimatedNumber';
import { Reveal, Stagger, StaggerItem, EASE } from '@/Components/ui/Motion';

const CLAIM_STEPS = [
    ['01', 'Buat Laporan Hilang', 'Lengkapi foto dan ciri barang Anda di sistem TemuBarang.'],
    ['02', 'Verifikasi Kelurahan', 'Petugas kelurahan memverifikasi laporan dan mencocokkan data.'],
    ['03', 'Ajukan Klaim', 'Klik barang yang cocok pada papan ini untuk mengajukan klaim.'],
    ['04', 'Buktikan Kepemilikan', 'Sampaikan ciri khusus rahasia atau nomor IMEI 15 digit perangkat.'],
    ['05', 'Serah Terima Gratis', 'Ambil barang di kantor kelurahan dengan menunjukkan identitas.'],
];

export default function FoundBoard() {
    const { reports = [], regions = [], categories = [], filters = {}, auth } = usePage().props;
    const isLoggedIn = !!auth?.user;

    const [category, setCategory] = useState(filters.category || '');
    const [regionId, setRegionId] = useState(filters.region_id ? String(filters.region_id) : '');
    const [remaining, setRemaining] = useState(filters.remaining || '');

    const applyFilter = (overrides = {}) => {
        const next = {
            category: overrides.category !== undefined ? overrides.category : category,
            region_id: overrides.region_id !== undefined ? overrides.region_id : regionId,
            remaining: overrides.remaining !== undefined ? overrides.remaining : remaining,
        };
        router.get('/barang-temuan', next, { preserveState: true, replace: true });
    };

    const resetFilter = () => {
        setCategory('');
        setRegionId('');
        setRemaining('');
        router.get('/barang-temuan', {}, { preserveState: true, replace: true });
    };

    const hasFilter = Boolean(category || regionId || remaining);

    const activeCount = reports.filter((r) => !r.expired).length;
    const expiredCount = reports.filter((r) => r.expired).length;

    const boardContent = (
        <div className="w-full px-5 sm:px-8 py-6 space-y-6">
            {/* Banner Papan Pengumuman Temuan (Selaras dengan Dashboard) */}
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
                                'linear-gradient(95deg, rgba(14, 52, 51, 1) 0%, rgba(14, 52, 51, 0.95) 52%, rgba(14, 52, 51, 0.52) 82%, rgba(14, 52, 51, 0.32) 100%)',
                        }}
                    />

                    <div className="relative z-10 px-6 py-6 sm:px-7 sm:py-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                        <div className="max-w-2xl">
                            <div className="inline-flex items-center gap-2 text-xs font-medium text-brand-100/85">
                                <span className="w-1.5 h-1.5 rounded-full bg-saffron-500" />
                                <span>Papan Pengumuman Publik · Kecamatan Sambikerep, Surabaya</span>
                            </div>
                            <h1 className="mt-2 text-2xl sm:text-[28px] font-bold tracking-[-0.02em]">
                                Papan Barang Temuan
                            </h1>
                            <p className="mt-1.5 text-[13px] text-brand-100/80 leading-relaxed max-w-xl">
                                Daftar resmi barang temuan warga yang tersimpan aman di kantor kelurahan. Jika mengenali barang milik Anda, ajukan klaim gratis sebelum masa simpan 30 hari berakhir.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 shrink-0">
                            <div className="flex items-center divide-x divide-white/15 rounded-lg bg-white/10 border border-white/15 backdrop-blur-sm">
                                <div className="px-4 py-2">
                                    <div className="text-lg font-extrabold leading-none tabular-nums">
                                        <AnimatedNumber value={reports.length} />
                                    </div>
                                    <div className="mt-1 text-[10.5px] text-brand-100/75">Terdaftar</div>
                                </div>
                                <div className="px-4 py-2">
                                    <div className="text-lg font-extrabold leading-none tabular-nums text-emerald-300">
                                        <AnimatedNumber value={activeCount} />
                                    </div>
                                    <div className="mt-1 text-[10.5px] text-brand-100/75">Masa Klaim</div>
                                </div>
                                {expiredCount > 0 && (
                                    <div className="px-4 py-2">
                                        <div className="text-lg font-extrabold leading-none tabular-nums text-saffron-500">
                                            <AnimatedNumber value={expiredCount} />
                                        </div>
                                        <div className="mt-1 text-[10.5px] text-brand-100/75">Lewat 30H</div>
                                    </div>
                                )}
                            </div>

                            <Link
                                href={isLoggedIn ? '/reports/create' : '/register'}
                                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-saffron-500 text-ink-950 text-[13px] font-bold hover:bg-saffron-500/90 transition-colors"
                            >
                                <span className="material-symbols-outlined text-[18px]">add</span>
                                Laporkan Temuan
                            </Link>
                        </div>
                    </div>
                </section>
            </Reveal>

            {/* Filter Papan: Tab Kelurahan + Kategori & Sisa Waktu */}
            <Reveal delay={0.06}>
                <section className="panel p-4 space-y-4">
                    {/* Quick Filter Kelurahan */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-ink-200">
                        <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                                type="button"
                                onClick={() => {
                                    setRegionId('');
                                    applyFilter({ region_id: '' });
                                }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                    regionId === ''
                                        ? 'bg-brand-700 text-white'
                                        : 'bg-ink-50 text-ink-700 hover:bg-ink-100'
                                }`}
                            >
                                Semua Wilayah
                            </button>
                            {regions.map((r) => {
                                const active = regionId === String(r.id);
                                return (
                                    <button
                                        key={r.id}
                                        type="button"
                                        onClick={() => {
                                            setRegionId(String(r.id));
                                            applyFilter({ region_id: String(r.id) });
                                        }}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                            active
                                                ? 'bg-brand-700 text-white'
                                                : 'bg-ink-50 text-ink-700 hover:bg-ink-100'
                                        }`}
                                    >
                                        {r.name}
                                    </button>
                                );
                            })}
                        </div>

                        <span className="text-xs font-medium text-ink-500 tabular-nums">
                            Menampilkan <strong className="text-ink-900">{reports.length}</strong> barang temuan
                        </span>
                    </div>

                    {/* Filter Lanjutan */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-500 mb-1.5">
                                Kategori Barang
                            </label>
                            <select
                                value={category}
                                onChange={(e) => {
                                    setCategory(e.target.value);
                                    applyFilter({ category: e.target.value });
                                }}
                                className="w-full px-3 py-2 border border-ink-200 rounded-lg text-[13px] bg-white text-ink-900 focus:border-brand-600 focus:ring-1 focus:ring-brand-600"
                            >
                                <option value="">Semua kategori</option>
                                {categories.map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-500 mb-1.5">
                                Sisa Masa Klaim
                            </label>
                            <select
                                value={remaining}
                                onChange={(e) => {
                                    setRemaining(e.target.value);
                                    applyFilter({ remaining: e.target.value });
                                }}
                                className="w-full px-3 py-2 border border-ink-200 rounded-lg text-[13px] bg-white text-ink-900 focus:border-brand-600 focus:ring-1 focus:ring-brand-600"
                            >
                                <option value="">Semua masa klaim</option>
                                <option value="7">Minimal 7 hari tersisa</option>
                                <option value="14">Minimal 14 hari tersisa</option>
                                <option value="30">Minimal 30 hari tersisa</option>
                            </select>
                        </div>

                        <button
                            type="button"
                            onClick={resetFilter}
                            disabled={!hasFilter}
                            className="w-full px-4 py-2 rounded-lg border border-ink-200 bg-ink-50 text-ink-700 text-[13px] font-semibold hover:bg-ink-100 transition disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            Reset Filter
                        </button>
                    </div>
                </section>
            </Reveal>

            {/* Daftar Kartu Papan Temuan */}
            {reports.length === 0 ? (
                <Reveal delay={0.1}>
                    <div className="panel py-14 px-6 text-center">
                        <div className="w-12 h-12 mx-auto rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
                            <span className="material-symbols-outlined text-[24px]">inventory_2</span>
                        </div>
                        <h2 className="mt-3 text-base font-bold text-ink-950">
                            {hasFilter ? 'Tidak ada barang temuan yang cocok dengan filter' : 'Belum ada barang temuan aktif saat ini'}
                        </h2>
                        <p className="mt-1 text-xs text-ink-500 max-w-md mx-auto leading-relaxed">
                            {hasFilter
                                ? 'Coba pilih wilayah lain atau reset filter pencarian untuk melihat seluruh barang yang tersimpan.'
                                : 'Menemukan barang di wilayah Kecamatan Sambikerep? Laporkan agar pemilik aslinya segera menerima notifikasi.'}
                        </p>
                        <div className="mt-5 flex items-center justify-center gap-3">
                            {hasFilter ? (
                                <button
                                    type="button"
                                    onClick={resetFilter}
                                    className="px-4 py-2 rounded-lg border border-ink-200 bg-white text-[13px] font-semibold text-ink-800 hover:bg-ink-50"
                                >
                                    Reset Filter
                                </button>
                            ) : (
                                <Link
                                    href={isLoggedIn ? '/reports/create' : '/login'}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-700 text-white text-[13px] font-semibold hover:bg-brand-800 transition-colors"
                                >
                                    <span className="material-symbols-outlined text-[18px]">add</span>
                                    Laporkan Barang Temuan
                                </Link>
                            )}
                        </div>
                    </div>
                </Reveal>
            ) : (
                <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5" step={0.05} delay={0.1}>
                    {reports.map((r) => {
                        const daysLeft = r.days_remaining ?? 0;
                        const pctLeft = r.expired ? 0 : Math.min(100, Math.max(6, Math.round((daysLeft / 30) * 100)));
                        const barColor = r.expired
                            ? 'bg-amber-500'
                            : daysLeft <= 7
                                ? 'bg-saffron-500'
                                : 'bg-brand-600';

                        return (
                            <StaggerItem key={r.id}>
                                <article className="panel lift overflow-hidden flex flex-col h-full hover:border-brand-500">
                                    {/* Foto Barang */}
                                    <div className="relative aspect-[4/3] bg-ink-100 overflow-hidden border-b border-ink-200">
                                        {r.photo ? (
                                            <img
                                                src={`/storage/${r.photo}`}
                                                alt={r.item_name}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-ink-400">
                                                <span className="material-symbols-outlined text-4xl">inventory_2</span>
                                            </div>
                                        )}

                                        {/* Badge Privasi */}
                                        {r.photo_blurred && (
                                            <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-ink-950/80 backdrop-blur-sm text-white text-[11px] font-semibold">
                                                <span className="material-symbols-outlined text-[13px]">visibility_off</span>
                                                Disamarkan
                                            </span>
                                        )}

                                        {/* Badge Sisa Masa Simpan */}
                                        {r.expired ? (
                                            <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-md bg-amber-600 text-white text-[11px] font-semibold">
                                                Lewat 30 Hari
                                            </span>
                                        ) : (
                                            r.days_remaining !== null && (
                                                <span
                                                    className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-md text-[11px] font-semibold tabular-nums ${
                                                        daysLeft <= 7
                                                            ? 'bg-saffron-500 text-ink-950'
                                                            : 'bg-brand-900/90 text-white backdrop-blur-sm'
                                                    }`}
                                                >
                                                    {daysLeft} hari lagi
                                                </span>
                                            )
                                        )}
                                    </div>

                                    {/* Bar Masa Simpan 30 Hari */}
                                    <div className="h-1 w-full bg-ink-100 overflow-hidden">
                                        <motion.div
                                            className={`h-full ${barColor}`}
                                            initial={{ width: 0 }}
                                            animate={{ width: `${pctLeft}%` }}
                                            transition={{ duration: 0.85, ease: EASE }}
                                        />
                                    </div>

                                    {/* Detail Barang */}
                                    <div className="p-4 flex-1 flex flex-col">
                                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-brand-700">
                                            <span className="truncate">
                                                {r.category}{r.color ? ` · ${r.color}` : ''}
                                            </span>
                                            <span className="text-ink-400 tabular-nums shrink-0">#{r.id}</span>
                                        </div>

                                        <h2 className="mt-1 font-bold text-ink-950 text-[15px] leading-snug">
                                            {r.item_name}
                                        </h2>

                                        <div className="mt-3 space-y-1.5 text-xs text-ink-600">
                                            <div className="flex items-start gap-1.5">
                                                <span className="material-symbols-outlined text-[15px] text-brand-600 shrink-0 mt-0.5">
                                                    location_on
                                                </span>
                                                <span className="leading-snug">
                                                    {r.location}{r.region ? `, ${r.region}` : ''}
                                                </span>
                                            </div>
                                            {r.date && (
                                                <div className="flex items-center gap-1.5 text-ink-500">
                                                    <span className="material-symbols-outlined text-[15px] text-ink-400 shrink-0">
                                                        calendar_today
                                                    </span>
                                                    <span className="tabular-nums">Ditemukan {r.date}</span>
                                                </div>
                                            )}
                                        </div>

                                        <div className="mt-auto pt-4">
                                            {r.can_claim ? (
                                                <Link
                                                    href={isLoggedIn ? `/reports/${r.id}` : '/login'}
                                                    className="flex items-center justify-center gap-1.5 w-full py-2.5 rounded-lg bg-brand-700 text-white font-semibold text-xs hover:bg-brand-800 transition-colors"
                                                >
                                                    <span>Klaim Barang Ini</span>
                                                    <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                                                </Link>
                                            ) : r.can_redeem ? (
                                                <Link
                                                    href={isLoggedIn ? `/reports/${r.id}` : '/login'}
                                                    className="flex items-center justify-center gap-1.5 w-full py-2.5 rounded-lg bg-saffron-500 text-ink-950 font-bold text-xs hover:bg-saffron-500/90 transition-colors"
                                                >
                                                    <span>Tebus Barang Ini</span>
                                                    <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                                                </Link>
                                            ) : (
                                                <div className="w-full py-2 rounded-lg border border-saffron-500/40 bg-saffron-50 text-saffron-700 font-semibold text-xs text-center">
                                                    Hubungi kantor kelurahan
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            </StaggerItem>
                        );
                    })}
                </Stagger>
            )}

            {/* Prosedur Klaim & Ketentuan Masa Simpan */}
            <Reveal delay={0.18}>
                <section className="panel overflow-hidden">
                    <div className="panel-head">
                        <div>
                            <h2 className="text-[15px] font-bold text-ink-950">Prosedur Klaim Barang Temuan</h2>
                            <p className="text-xs text-ink-500 mt-0.5">Alur resmi verifikasi dan pengambilan barang di kantor kelurahan</p>
                        </div>
                        <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-brand-50 text-brand-700 text-xs font-semibold">
                            <span className="material-symbols-outlined text-[15px]">verified</span>
                            Gratis tanpa pungutan biaya
                        </span>
                    </div>

                    <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                        {CLAIM_STEPS.map(([num, title, desc]) => (
                            <div key={num} className="p-3.5 rounded-lg bg-ink-50/70 border border-ink-200/80">
                                <span className="text-xs font-extrabold text-brand-700 tabular-nums">{num}</span>
                                <h3 className="mt-1.5 text-[13px] font-bold text-ink-950">{title}</h3>
                                <p className="mt-1 text-xs text-ink-600 leading-relaxed">{desc}</p>
                            </div>
                        ))}
                    </div>

                    <div className="px-5 py-3.5 bg-brand-50/60 border-t border-ink-200 flex items-start gap-2.5 text-xs text-ink-700">
                        <span className="material-symbols-outlined text-[17px] text-brand-700 shrink-0 mt-0.5">info</span>
                        <p className="leading-relaxed">
                            Barang yang masa klaim 30 harinya berakhir <strong>tidak dianggap hilang</strong> dan <strong>bukan milik negara</strong>.
                            Barang tetap tersimpan di kantor kelurahan dan masih dapat ditebus oleh pemilik aslinya hingga dilepas melalui berita acara resmi.
                        </p>
                    </div>
                </section>
            </Reveal>
        </div>
    );

    if (isLoggedIn) {
        return (
            <AuthenticatedLayout>
                <Head title="Papan Barang Temuan" />
                {boardContent}
            </AuthenticatedLayout>
        );
    }

    // Tampilan tamu (belum login): tetap selaras dengan palet teal + krem
    return (
        <>
            <Head title="Papan Barang Temuan" />
            <div className="min-h-screen bg-canvas text-ink-950 flex flex-col antialiased">
                <header className="sticky top-0 z-30 h-16 bg-brand-900 text-white border-b border-white/10 px-5 sm:px-8 flex items-center justify-between gap-4">
                    <Link href="/" className="inline-flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-white flex items-center justify-center">
                            <img src="/images/logo_temubarang_bg.png" alt="Logo TemuBarang" className="w-5 h-5 object-contain" />
                        </span>
                        <span className="leading-tight">
                            <span className="block text-[15px] font-extrabold tracking-tight">TemuBarang</span>
                            <span className="block text-[10.5px] text-brand-200/75">Kec. Sambikerep · Surabaya</span>
                        </span>
                    </Link>

                    <div className="flex items-center gap-3">
                        <Link href="/" className="hidden sm:inline text-[13px] font-medium text-brand-100/80 hover:text-white transition-colors">
                            Beranda
                        </Link>
                        <Link href="/login" className="px-3.5 py-2 rounded-lg text-[13px] font-semibold text-white hover:bg-white/10 transition-colors">
                            Masuk
                        </Link>
                        <Link href="/register" className="px-4 py-2 rounded-lg bg-saffron-500 text-ink-950 text-[13px] font-bold hover:bg-saffron-500/90 transition-colors">
                            Daftar Akun
                        </Link>
                    </div>
                </header>

                <main className="flex-1">{boardContent}</main>

                <footer className="border-t border-ink-200 bg-white">
                    <div className="w-full px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ink-500">
                        <span><strong className="text-ink-900">TemuBarang</strong> — Kecamatan Sambikerep, Surabaya</span>
                        <span>&copy; {new Date().getFullYear()} TemuBarang</span>
                    </div>
                </footer>
            </div>
        </>
    );
}
