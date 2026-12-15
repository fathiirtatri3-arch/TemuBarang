import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Lenis from 'lenis';

const EASE_OUT = [0.22, 1, 0.36, 1];

export default function FoundBoard() {
    const { reports = [], regions = [], categories = [], filters = {}, auth } = usePage().props;
    const isLoggedIn = !!auth?.user;

    const [category, setCategory] = useState(filters.category || '');
    const [regionId, setRegionId] = useState(filters.region_id || '');
    const [remaining, setRemaining] = useState(filters.remaining || '');

    useEffect(() => {
        const htmlEl = document.documentElement;
        const prev = htmlEl.style.scrollBehavior;
        htmlEl.style.scrollBehavior = 'auto';

        const lenis = new Lenis({
            duration: 1.15,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smoothWheel: true,
            wheelMultiplier: 0.95,
        });
        let rafId;
        const raf = (time) => {
            lenis.raf(time);
            rafId = requestAnimationFrame(raf);
        };
        rafId = requestAnimationFrame(raf);

        return () => {
            cancelAnimationFrame(rafId);
            lenis.destroy();
            htmlEl.style.scrollBehavior = prev;
        };
    }, []);

    const applyFilter = (overrides = {}) => {
        const next = {
            category: overrides.category ?? category,
            region_id: overrides.region_id ?? regionId,
            remaining: overrides.remaining ?? remaining,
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

    return (
        <>
            <Head title="Papan Barang Temuan" />

            <div className="min-h-screen bg-[#FAF9F7] text-neutral-950 flex flex-col antialiased">
                {/* Editorial Topbar — Identik dengan Welcome */}
                <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-neutral-200">
                    <div className="w-full px-6 sm:px-10 lg:px-14 xl:px-20 h-16 grid grid-cols-2 md:grid-cols-3 items-center">
                        <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-neutral-600">
                            <Link href="/" className="hover:text-neutral-950 transition-colors">
                                Beranda
                            </Link>
                            <span className="text-neutral-950 font-semibold">Papan Temuan</span>
                            {isLoggedIn && (
                                <Link href="/reports/create" className="hover:text-neutral-950 transition-colors">
                                    Buat Laporan
                                </Link>
                            )}
                        </nav>

                        <div className="flex md:justify-center">
                            <Link href="/" className="inline-flex items-center gap-2.5">
                                <img src="/images/logo_temubarang_bg.png" alt="Logo TemuBarang" className="w-7 h-7 object-contain" />
                                <span className="text-[17px] font-bold tracking-[-0.025em] text-neutral-950">
                                    TemuBarang
                                </span>
                            </Link>
                        </div>

                        <div className="flex items-center justify-end gap-4">
                            {isLoggedIn ? (
                                <Link
                                    href="/dashboard"
                                    className="inline-flex items-center justify-center px-5 py-2 rounded-full bg-neutral-950 text-white text-[13px] font-medium hover:bg-neutral-800 transition-colors"
                                >
                                    Dashboard
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href="/login"
                                        className="text-[13px] font-medium text-neutral-700 hover:text-neutral-950 transition-colors"
                                    >
                                        Masuk
                                    </Link>
                                    <Link
                                        href="/register"
                                        className="inline-flex items-center justify-center px-5 py-2 rounded-full bg-neutral-950 text-white text-[13px] font-medium hover:bg-neutral-800 transition-colors"
                                    >
                                        Buat Laporan
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                {/* Photographic Editorial Header */}
                <section className="relative overflow-hidden bg-neutral-950 text-white">
                    <img
                        src="/images/kelurahan/sambikerep.png"
                        alt="Kantor Kecamatan Sambikerep Surabaya"
                        className="absolute inset-0 w-full h-full object-cover object-center opacity-35"
                    />
                    <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                            background:
                                'linear-gradient(95deg, rgba(14, 15, 18, 0.94) 0%, rgba(14, 15, 18, 0.78) 55%, rgba(14, 15, 18, 0.55) 100%)',
                        }}
                    />

                    <div className="relative z-10 w-full px-6 sm:px-10 lg:px-14 xl:px-20 py-14 sm:py-16">
                        <p className="text-xs font-medium text-white/70">
                            ✓ Kecamatan Sambikerep · Surabaya
                        </p>
                        <h1 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[-0.03em] leading-tight">
                            Papan Barang Temuan
                        </h1>
                        <p className="mt-3 text-sm sm:text-[15px] text-white/70 max-w-2xl leading-relaxed">
                            Daftar publik barang temuan yang tersimpan resmi di kantor kelurahan. Jika barang Anda tercantum di sini,
                            buat laporan kehilangan lalu ajukan klaim sebelum masa klaim 30 hari berakhir.
                        </p>

                        <div className="mt-8 pt-6 border-t border-white/15 flex flex-wrap gap-x-10 gap-y-3 text-xs text-white/75">
                            <div>
                                <span className="font-semibold text-white tabular-nums">{reports.length}</span> barang terdaftar
                            </div>
                            <div>
                                <span className="font-semibold text-white">30 hari</span> masa klaim resmi
                            </div>
                            <div>
                                <span className="font-semibold text-white">Gratis</span> di seluruh kantor kelurahan
                            </div>
                        </div>
                    </div>
                </section>

                {/* Hairline Filter Bar */}
                <div className="w-full bg-white border-b border-neutral-200">
                    <div className="w-full px-6 sm:px-10 lg:px-14 xl:px-20 py-5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                            <div>
                                <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500 mb-1.5">
                                    Kategori
                                </label>
                                <select
                                    value={category}
                                    onChange={(e) => {
                                        setCategory(e.target.value);
                                        applyFilter({ category: e.target.value });
                                    }}
                                    className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-lg text-sm bg-white focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                                >
                                    <option value="">Semua kategori</option>
                                    {categories.map((c) => (
                                        <option key={c} value={c}>{c}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500 mb-1.5">
                                    Kelurahan
                                </label>
                                <select
                                    value={regionId}
                                    onChange={(e) => {
                                        setRegionId(e.target.value);
                                        applyFilter({ region_id: e.target.value });
                                    }}
                                    className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-lg text-sm bg-white focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                                >
                                    <option value="">Semua kelurahan</option>
                                    {regions.map((r) => (
                                        <option key={r.id} value={r.id}>{r.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500 mb-1.5">
                                    Sisa Masa Klaim
                                </label>
                                <select
                                    value={remaining}
                                    onChange={(e) => {
                                        setRemaining(e.target.value);
                                        applyFilter({ remaining: e.target.value });
                                    }}
                                    className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-lg text-sm bg-white focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                                >
                                    <option value="">Semua</option>
                                    <option value="7">Minimal 7 hari tersisa</option>
                                    <option value="14">Minimal 14 hari tersisa</option>
                                    <option value="30">Minimal 30 hari tersisa</option>
                                </select>
                            </div>

                            <div>
                                <button
                                    type="button"
                                    onClick={resetFilter}
                                    disabled={!hasFilter}
                                    className="w-full px-4 py-2.5 rounded-full border border-neutral-300 text-neutral-700 text-sm font-medium hover:bg-neutral-50 transition disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                    Reset Filter
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Full-Width Listing */}
                <main className="w-full px-6 sm:px-10 lg:px-14 xl:px-20 py-12 flex-1">
                    {reports.length === 0 ? (
                        <div className="border-y border-neutral-200 py-16 text-center max-w-xl mx-auto">
                            <p className="text-lg font-semibold text-neutral-950">
                                {hasFilter ? 'Tidak ada barang yang cocok dengan filter' : 'Belum ada barang temuan yang terdaftar'}
                            </p>
                            <p className="text-sm text-neutral-500 mt-2 leading-relaxed">
                                {hasFilter
                                    ? 'Coba ubah atau reset filter pencarian Anda untuk melihat seluruh barang temuan.'
                                    : 'Saat ini belum ada laporan barang temuan terverifikasi. Menemukan barang di wilayah Sambikerep?'}
                            </p>
                            <div className="mt-6 flex items-center justify-center gap-3">
                                {hasFilter ? (
                                    <button
                                        type="button"
                                        onClick={resetFilter}
                                        className="px-5 py-2.5 rounded-full border border-neutral-300 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
                                    >
                                        Reset Filter
                                    </button>
                                ) : (
                                    <Link
                                        href={isLoggedIn ? '/reports/create' : '/login'}
                                        className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors"
                                    >
                                        Laporkan Barang Temuan
                                    </Link>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                            {reports.map((r, i) => (
                                <motion.article
                                    key={r.id}
                                    initial={{ opacity: 0, y: 16 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.45, delay: Math.min(i * 0.04, 0.3), ease: EASE_OUT }}
                                    className="group flex flex-col"
                                >
                                    <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-neutral-200/70">
                                        {r.photo ? (
                                            <img
                                                src={`/storage/${r.photo}`}
                                                alt={r.item_name}
                                                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-neutral-400">
                                                <span className="material-symbols-outlined text-4xl">inventory_2</span>
                                            </div>
                                        )}
                                        {r.photo_blurred && (
                                            <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-neutral-950/80 text-white text-[11px] font-medium">
                                                Disamarkan
                                            </span>
                                        )}
                                        {r.expired ? (
                                            <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-amber-600 text-white text-[11px] font-medium">
                                                Lewat 30 Hari
                                            </span>
                                        ) : (
                                            r.days_remaining !== null && (
                                                <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-neutral-950/85 text-white text-[11px] font-medium tabular-nums">
                                                    {r.days_remaining} hari lagi
                                                </span>
                                            )
                                        )}
                                    </div>

                                    <div className="pt-4 flex-1 flex flex-col">
                                        <div className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                                            {r.category}{r.color ? ` · ${r.color}` : ''}
                                        </div>
                                        <h2 className="mt-1 font-semibold text-neutral-950 text-base tracking-[-0.01em]">
                                            {r.item_name}
                                        </h2>
                                        <p className="text-xs text-neutral-600 mt-1.5 leading-relaxed">
                                            {r.location}{r.region ? `, ${r.region}` : ''}
                                        </p>
                                        {r.date && (
                                            <p className="text-xs text-neutral-400 mt-1 tabular-nums">
                                                Ditemukan {r.date}
                                            </p>
                                        )}

                                        <div className="mt-auto pt-4">
                                            {r.can_claim ? (
                                                <Link
                                                    href={isLoggedIn ? `/reports/${r.id}` : '/login'}
                                                    className="block w-full py-2.5 rounded-full bg-neutral-950 text-white font-semibold text-xs text-center hover:bg-neutral-800 transition-colors"
                                                >
                                                    Klaim Barang Ini
                                                </Link>
                                            ) : r.can_redeem ? (
                                                <Link
                                                    href={isLoggedIn ? `/reports/${r.id}` : '/login'}
                                                    className="block w-full py-2.5 rounded-full bg-amber-600 text-white font-semibold text-xs text-center hover:bg-amber-700 transition-colors"
                                                >
                                                    Tebus Barang Ini
                                                </Link>
                                            ) : (
                                                <p className="w-full py-2 rounded-full border border-amber-300 bg-amber-50 text-amber-900 font-medium text-xs text-center">
                                                    Hubungi kantor kelurahan
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </motion.article>
                            ))}
                        </div>
                    )}

                    {/* Prosedur Klaim — Editorial Hairline Split */}
                    <section className="mt-16 pt-12 border-t border-neutral-200 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
                        <div className="lg:col-span-4">
                            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500">
                                Panduan Warga
                            </p>
                            <h2 className="mt-2 text-2xl font-semibold text-neutral-950 tracking-[-0.02em]">
                                Prosedur Klaim Barang Temuan
                            </h2>
                            <p className="mt-3 text-xs text-neutral-600 leading-relaxed">
                                Barang yang masa klaim 30 harinya berakhir <strong>tidak dianggap hilang</strong> dan <strong>bukan milik negara</strong>.
                                Barang tetap tersimpan di kantor kelurahan dan masih dapat ditebus oleh pemilik aslinya hingga dilepas melalui berita acara resmi.
                            </p>
                        </div>
                        <ol className="lg:col-span-8 divide-y divide-neutral-200 border-t border-neutral-200">
                            {[
                                'Buat laporan barang hilang terlebih dahulu di aplikasi lengkap dengan foto dan keterangan barang.',
                                'Admin kelurahan memverifikasi laporan Anda, lalu sistem mencocokkannya dengan barang di papan ini.',
                                'Jika cocok, Anda menerima notifikasi dan dapat mengajukan klaim langsung dari halaman detail.',
                                'Sampaikan ciri khusus rahasia atau nomor seri/IMEI sebagai bukti kepemilikan.',
                                'Ambil barang secara gratis di kantor kelurahan dengan menunjukkan kartu identitas.',
                            ].map((text, idx) => (
                                <li key={idx} className="py-4 flex items-baseline gap-4 text-sm text-neutral-700">
                                    <span className="text-xs font-semibold text-neutral-400 tabular-nums shrink-0">
                                        0{idx + 1}
                                    </span>
                                    <span>{text}</span>
                                </li>
                            ))}
                        </ol>
                    </section>
                </main>

                <footer className="border-t border-neutral-200 bg-white">
                    <div className="w-full px-6 sm:px-10 lg:px-14 xl:px-20 py-7 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <p className="text-xs text-neutral-500">
                            <span className="font-semibold text-neutral-900">TemuBarang</span> — Kecamatan Sambikerep, Surabaya
                        </p>
                        <p className="text-xs text-neutral-400">
                            &copy; {new Date().getFullYear()} TemuBarang
                        </p>
                    </div>
                </footer>
            </div>
        </>
    );
}
