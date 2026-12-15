import { useEffect, useRef, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { motion, useScroll, useTransform } from 'framer-motion';
import Lenis from 'lenis';

const EASE_OUT = [0.22, 1, 0.36, 1];

const reveal = {
    hidden: { opacity: 0, y: 22 },
    visible: (delay = 0) => ({
        opacity: 1,
        y: 0,
        transition: { duration: 0.65, delay, ease: EASE_OUT },
    }),
};

const HERO_PILLARS = [
    {
        title: 'Pencocokan AI & IMEI',
        desc: 'Teks, foto CNN/OpenCV, dan validasi IMEI 15 digit.',
    },
    {
        title: 'Privasi foto otomatis',
        desc: 'EXIF dihapus, dokumen & NIK tersamarkan untuk publik.',
    },
    {
        title: '4 kantor kelurahan',
        desc: 'Verifikasi fisik dan serah terima resmi tanpa biaya.',
    },
];

const STEPS = [
    {
        num: '01',
        title: 'Buat laporan & tandai peta',
        desc: 'Unggah foto barang, tulis ciri-ciri utama, dan tandai titik lokasi hilang atau temuan di peta Kecamatan Sambikerep.',
    },
    {
        num: '02',
        title: 'Verifikasi & pencocokan AI',
        desc: 'Admin kelurahan memverifikasi laporan. Sistem AI mencocokkan deskripsi, visual foto, dan nomor IMEI lintas empat kelurahan.',
    },
    {
        num: '03',
        title: 'Klaim & serah terima resmi',
        desc: 'Pemilik membuktikan ciri rahasia atau IMEI perangkat, lalu mengambil barang secara gratis di kantor kelurahan dengan identitas.',
    },
];

const CAPABILITIES = [
    {
        label: 'Pencocokan Cerdas',
        title: 'Analisis teks, visual MobileNetV2 & OpenCV, serta IMEI',
        desc: 'Menggabungkan kemiripan deskripsi, ekstraksi fitur visual (AKAZE, ORB, HSV, HOG), dan verifikasi IMEI 15 digit berchecksum Luhn untuk mendeteksi kecocokan secara akurat.',
    },
    {
        label: 'Perlindungan Privasi',
        title: 'Penghapusan EXIF & deteksi PII otomatis',
        desc: 'Metadata GPS/kamera dihapus saat unggah. Foto dokumen identitas, kartu, uang, atau yang terdeteksi memuat NIK dan wajah otomatis disamarkan di tampilan publik.',
    },
    {
        label: 'Verifikasi Berjenjang',
        title: 'Titik penyimpanan resmi di kantor kelurahan',
        desc: 'Barang temuan dicatat dan disimpan di kantor kelurahan terkait, dan hanya diserahkan setelah petugas memverifikasi bukti kepemilikan pengklaim.',
    },
    {
        label: 'Transparansi Klaim',
        title: 'Masa klaim 30 hari & berita acara pelepasan',
        desc: 'Setiap barang temuan memiliki batas masa klaim 30 hari dengan pengingat otomatis. Lewat batas waktu, status tetap tercatat hingga berita acara resmi.',
    },
];

const KELURAHAN_LIST = [
    {
        name: 'Kelurahan Made',
        area: 'Wilayah Barat',
        photo: '/images/kelurahan/made.png',
        desc: 'Titik penerimaan dan verifikasi fisik barang temuan warga Kelurahan Made.',
    },
    {
        name: 'Kelurahan Bringin',
        area: 'Wilayah Utara',
        photo: '/images/kelurahan/bringin.png',
        desc: 'Titik layanan klaim dan penyimpanan sementara wilayah Kelurahan Bringin.',
    },
    {
        name: 'Kelurahan Lontar',
        area: 'Wilayah Selatan',
        photo: '/images/kelurahan/lontar.png',
        desc: 'Titik verifikasi kepemilikan dan serah terima barang wilayah Kelurahan Lontar.',
    },
    {
        name: 'Kelurahan Sambikerep',
        area: 'Pusat Kecamatan',
        photo: '/images/kelurahan/sambikerep.png',
        desc: 'Koordinasi lintas kelurahan dan layanan pengembalian barang Kecamatan Sambikerep.',
    },
];

export default function Welcome() {
    const { auth, publicStats = {}, recentFound = [] } = usePage().props;
    const isLoggedIn = !!auth?.user;
    const [scrolled, setScrolled] = useState(false);

    const lenisRef = useRef(null);
    const heroRef = useRef(null);

    const { scrollYProgress: heroScrollProgress } = useScroll({
        target: heroRef,
        offset: ['start start', 'end start'],
    });
    const heroImgY = useTransform(heroScrollProgress, [0, 1], ['0%', '14%']);
    const heroImgScale = useTransform(heroScrollProgress, [0, 1], [1.02, 1.09]);

    useEffect(() => {
        const htmlEl = document.documentElement;
        const prevScrollBehavior = htmlEl.style.scrollBehavior;
        htmlEl.style.scrollBehavior = 'auto';

        const lenis = new Lenis({
            duration: 1.25,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            orientation: 'vertical',
            gestureOrientation: 'vertical',
            smoothWheel: true,
            wheelMultiplier: 0.95,
            touchMultiplier: 1.5,
        });
        lenisRef.current = lenis;

        let rafId;
        const raf = (time) => {
            lenis.raf(time);
            rafId = requestAnimationFrame(raf);
        };
        rafId = requestAnimationFrame(raf);

        const onScroll = () => setScrolled(window.scrollY > 12);
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => {
            cancelAnimationFrame(rafId);
            window.removeEventListener('scroll', onScroll);
            lenis.destroy();
            lenisRef.current = null;
            htmlEl.style.scrollBehavior = prevScrollBehavior;
        };
    }, []);

    const scrollToSection = (e, selector) => {
        e.preventDefault();
        if (lenisRef.current) {
            lenisRef.current.scrollTo(selector, { offset: -64, duration: 1.3 });
        } else {
            document.querySelector(selector)?.scrollIntoView({ behavior: 'smooth' });
        }
    };

    const activeFoundCount = publicStats.active_found_count ?? 0;
    const resolvedCount = publicStats.resolved_count ?? 0;
    const kelurahanCount = publicStats.kelurahan_count ?? 4;

    return (
        <>
            <Head title="Beranda" />

            <div className="min-h-screen bg-white text-neutral-900 flex flex-col antialiased">
                {/* Editorial Topbar — Full Width, White, Minimal, Centered Brand */}
                <header
                    className={`sticky top-0 z-30 transition-colors duration-200 border-b ${
                        scrolled
                            ? 'bg-white/95 backdrop-blur-md border-neutral-200'
                            : 'bg-white border-neutral-200/80'
                    }`}
                >
                    <div className="w-full px-6 sm:px-10 lg:px-14 xl:px-20 h-16 grid grid-cols-2 md:grid-cols-3 items-center">
                        {/* Left Navigation (Desktop) */}
                        <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-neutral-600">
                            <a
                                href="#alur"
                                onClick={(e) => scrollToSection(e, '#alur')}
                                className="hover:text-neutral-950 transition-colors"
                            >
                                Cara Kerja
                            </a>
                            <a
                                href="#keunggulan"
                                onClick={(e) => scrollToSection(e, '#keunggulan')}
                                className="hover:text-neutral-950 transition-colors"
                            >
                                Keunggulan
                            </a>
                            <a
                                href="#wilayah"
                                onClick={(e) => scrollToSection(e, '#wilayah')}
                                className="hover:text-neutral-950 transition-colors"
                            >
                                Wilayah
                            </a>
                            <Link href="/barang-temuan" className="hover:text-neutral-950 transition-colors">
                                Papan Temuan
                            </Link>
                        </nav>

                        {/* Center Brand */}
                        <div className="flex md:justify-center">
                            <Link href="/" className="inline-flex items-center gap-2.5 group">
                                <img
                                    src="/images/logo_temubarang_bg.png"
                                    alt="Logo TemuBarang"
                                    className="w-7 h-7 object-contain"
                                />
                                <span className="text-[17px] font-bold tracking-[-0.025em] text-neutral-950">
                                    TemuBarang
                                </span>
                            </Link>
                        </div>

                        {/* Right Actions */}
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

                {/* Full-Bleed Full-Viewport Photographic Hero with Smooth Parallax */}
                <section
                    ref={heroRef}
                    className="relative overflow-hidden bg-neutral-950 min-h-[calc(100vh-4rem)] flex flex-col justify-between"
                >
                    {/* Real Photograph Background with Smooth Scroll Parallax */}
                    <motion.img
                        src="/images/titik-lokasi.jpg"
                        alt="Penandaan titik lokasi barang di peta"
                        style={{ y: heroImgY, scale: heroImgScale }}
                        initial={{ opacity: 0.7 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 1.0, ease: EASE_OUT }}
                        className="absolute inset-0 w-full h-full object-cover object-[70%_center] will-change-transform"
                    />

                    {/* Directional Editorial Dark Scrim — Left-Weighted + Bottom Anchor */}
                    <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                            background:
                                'linear-gradient(96deg, rgba(14, 15, 18, 0.92) 0%, rgba(14, 15, 18, 0.78) 40%, rgba(14, 15, 18, 0.40) 70%, rgba(14, 15, 18, 0.22) 100%)',
                        }}
                    />
                    <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-48"
                        style={{
                            background:
                                'linear-gradient(180deg, rgba(14, 15, 18, 0) 0%, rgba(14, 15, 18, 0.84) 100%)',
                        }}
                    />

                    {/* Hero Main Copy */}
                    <div className="relative z-10 w-full px-6 sm:px-10 lg:px-14 xl:px-20 my-auto pt-16 pb-12">
                        <div className="max-w-2xl">
                            <motion.p
                                initial="hidden"
                                animate="visible"
                                custom={0}
                                variants={reveal}
                                className="flex items-center gap-2 text-xs sm:text-[13px] font-medium text-white/75 tracking-wide"
                            >
                                <span className="text-white/90">✓</span>
                                <span>Layanan Resmi Kecamatan Sambikerep, Surabaya</span>
                            </motion.p>

                            <motion.h1
                                initial="hidden"
                                animate="visible"
                                custom={0.08}
                                variants={reveal}
                                className="mt-4 text-4xl sm:text-5xl lg:text-6xl xl:text-[64px] font-semibold text-white tracking-[-0.03em] leading-[1.06]"
                            >
                                Barang hilang Anda,
                                <br />
                                kembali dengan pasti.
                            </motion.h1>

                            <motion.p
                                initial="hidden"
                                animate="visible"
                                custom={0.16}
                                variants={reveal}
                                className="mt-5 text-[15px] sm:text-base lg:text-[17px] text-white/75 leading-relaxed max-w-lg"
                            >
                                TemuBarang menghubungkan pelapor, penemu barang, dan empat kantor kelurahan
                                dengan pencocokan AI serta serah terima terverifikasi.
                            </motion.p>

                            <motion.div
                                initial="hidden"
                                animate="visible"
                                custom={0.24}
                                variants={reveal}
                                className="mt-8 flex flex-wrap items-center gap-3.5"
                            >
                                <Link
                                    href={isLoggedIn ? '/reports/create' : '/register'}
                                    className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-white text-neutral-950 text-sm font-semibold hover:bg-neutral-100 transition-colors"
                                >
                                    Buat Laporan
                                </Link>
                                <Link
                                    href="/barang-temuan"
                                    className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-white/15 backdrop-blur-md text-white text-sm font-medium border border-white/20 hover:bg-white/25 transition-colors"
                                >
                                    Lihat Papan Temuan
                                </Link>
                            </motion.div>
                        </div>
                    </div>

                    {/* Unboxed 3-Column Strip Anchored Full-Width at Hero Bottom */}
                    <motion.div
                        initial="hidden"
                        animate="visible"
                        custom={0.32}
                        variants={reveal}
                        className="relative z-10 w-full px-6 sm:px-10 lg:px-14 xl:px-20 pb-10 pt-6"
                    >
                        <div className="border-t border-white/15 pt-6 grid grid-cols-1 sm:grid-cols-3 gap-6 lg:gap-12">
                            {HERO_PILLARS.map((item) => (
                                <div key={item.title}>
                                    <div className="text-sm font-semibold text-white tracking-[-0.01em]">
                                        {item.title}
                                    </div>
                                    <p className="mt-1 text-xs sm:text-[13px] text-white/65 leading-relaxed">
                                        {item.desc}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                </section>

                {/* Live Public Found Board & Real Metrics — Full-Width Editorial Split */}
                <section className="bg-[#FAF9F7] border-b border-neutral-200/80 py-24">
                    <div className="w-full px-6 sm:px-10 lg:px-14 xl:px-20 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
                        <motion.div
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true, amount: 0.15 }}
                            variants={reveal}
                            className="lg:col-span-5"
                        >
                            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500">
                                Papan Temuan Publik
                            </p>
                            <h2 className="mt-3 text-3xl sm:text-4xl font-semibold text-neutral-950 tracking-[-0.025em] leading-[1.14]">
                                Pantau barang temuan yang tersimpan di kantor kelurahan.
                            </h2>
                            <p className="mt-4 text-sm sm:text-[15px] text-neutral-600 leading-relaxed max-w-lg">
                                Seluruh laporan temuan telah diverifikasi petugas dengan masa klaim 30 hari.
                                Foto sensitif disamarkan otomatis demi melindungi data pemilik.
                            </p>

                            {/* Open Hairline Metrics — No Boxes */}
                            <div className="mt-9 pt-7 border-t border-neutral-200 grid grid-cols-3 gap-6 max-w-md">
                                <div>
                                    <div className="text-3xl sm:text-4xl font-semibold text-neutral-950 tabular-nums tracking-tight">
                                        {activeFoundCount}
                                    </div>
                                    <div className="mt-1 text-xs text-neutral-500">Temuan aktif</div>
                                </div>
                                <div>
                                    <div className="text-3xl sm:text-4xl font-semibold text-neutral-950 tabular-nums tracking-tight">
                                        {resolvedCount}
                                    </div>
                                    <div className="mt-1 text-xs text-neutral-500">Laporan selesai</div>
                                </div>
                                <div>
                                    <div className="text-3xl sm:text-4xl font-semibold text-neutral-950 tabular-nums tracking-tight">
                                        {kelurahanCount}
                                    </div>
                                    <div className="mt-1 text-xs text-neutral-500">Kelurahan</div>
                                </div>
                            </div>
                        </motion.div>

                        <motion.div
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true, amount: 0.15 }}
                            custom={0.08}
                            variants={reveal}
                            className="lg:col-span-7"
                        >
                            <div className="flex items-baseline justify-between pb-3.5 border-b border-neutral-900/15">
                                <span className="text-xs font-semibold uppercase tracking-[0.1em] text-neutral-500">
                                    Temuan Terbaru
                                </span>
                                <Link
                                    href="/barang-temuan"
                                    className="text-xs font-semibold text-neutral-900 hover:text-neutral-600 transition-colors"
                                >
                                    Lihat semua →
                                </Link>
                            </div>

                            {recentFound.length === 0 ? (
                                <div className="py-14 border-b border-neutral-200">
                                    <p className="text-base font-medium text-neutral-900">
                                        Belum ada barang temuan aktif saat ini.
                                    </p>
                                    <p className="mt-2 text-sm text-neutral-500 max-w-lg leading-relaxed">
                                        Jika Anda menemukan barang di sekitar Kecamatan Sambikerep, laporkan agar pemilik aslinya segera menerima notifikasi.
                                    </p>
                                    <Link
                                        href={isLoggedIn ? '/reports/create' : '/register'}
                                        className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-950 underline underline-offset-4 hover:text-neutral-600 transition-colors"
                                    >
                                        Laporkan barang temuan →
                                    </Link>
                                </div>
                            ) : (
                                <div className="divide-y divide-neutral-200 border-b border-neutral-200">
                                    {recentFound.map((item) => (
                                        <Link
                                            key={item.id}
                                            href={isLoggedIn ? `/reports/${item.id}` : '/barang-temuan'}
                                            className="group py-4 flex items-center gap-4 hover:bg-neutral-100/70 transition-colors px-2 -mx-2 rounded-lg"
                                        >
                                            <div className="w-14 h-14 rounded-md bg-neutral-200/70 overflow-hidden shrink-0 flex items-center justify-center">
                                                {item.photo ? (
                                                    <img
                                                        src={`/storage/${item.photo}`}
                                                        alt={item.item_name}
                                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                    />
                                                ) : (
                                                    <span className="material-symbols-outlined text-neutral-400 text-[20px]">
                                                        inventory_2
                                                    </span>
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="text-sm font-semibold text-neutral-950 truncate">
                                                    {item.item_name}
                                                </div>
                                                <div className="mt-0.5 text-xs text-neutral-500 truncate">
                                                    {item.category}
                                                    {item.region ? ` · ${item.region}` : ''}
                                                </div>
                                            </div>
                                            <span className="text-xs font-medium text-neutral-400 group-hover:text-neutral-950 group-hover:translate-x-0.5 transition-all">
                                                →
                                            </span>
                                        </Link>
                                    ))}
                                </div>
                            )}

                            <p className="mt-4 text-xs text-neutral-500">
                                Layanan ini sepenuhnya gratis tanpa pungutan biaya di seluruh kantor kelurahan Kecamatan Sambikerep.
                            </p>
                        </motion.div>
                    </div>
                </section>

                {/* Alur Layanan — Full-Width Unboxed 3-Column Hairlines */}
                <section id="alur" className="scroll-mt-16 py-24 bg-white">
                    <div className="w-full px-6 sm:px-10 lg:px-14 xl:px-20">
                        <motion.div
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true, amount: 0.15 }}
                            variants={reveal}
                            className="max-w-2xl"
                        >
                            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500">
                                Alur Layanan
                            </p>
                            <h2 className="mt-3 text-3xl sm:text-4xl font-semibold text-neutral-950 tracking-[-0.025em] leading-[1.14]">
                                Tiga langkah pengembalian barang yang tertib dan aman.
                            </h2>
                        </motion.div>

                        <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-14">
                            {STEPS.map((step, i) => (
                                <motion.div
                                    key={step.num}
                                    initial="hidden"
                                    whileInView="visible"
                                    viewport={{ once: true, amount: 0.15 }}
                                    custom={i * 0.08}
                                    variants={reveal}
                                    className="border-t border-neutral-900/15 pt-7"
                                >
                                    <div className="text-xs font-semibold text-neutral-400 tabular-nums tracking-widest">
                                        {step.num}
                                    </div>
                                    <h3 className="mt-3.5 text-lg font-semibold text-neutral-950 tracking-[-0.015em]">
                                        {step.title}
                                    </h3>
                                    <p className="mt-2.5 text-sm sm:text-[15px] text-neutral-600 leading-relaxed">
                                        {step.desc}
                                    </p>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Keamanan & Teknologi — Full-Width Editorial Ledger */}
                <section id="keunggulan" className="scroll-mt-16 py-24 bg-[#FAF9F7] border-y border-neutral-200/80">
                    <div className="w-full px-6 sm:px-10 lg:px-14 xl:px-20 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
                        <motion.div
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true, amount: 0.15 }}
                            variants={reveal}
                            className="lg:col-span-4"
                        >
                            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500">
                                Keamanan &amp; Teknologi
                            </p>
                            <h2 className="mt-3 text-3xl sm:text-4xl font-semibold text-neutral-950 tracking-[-0.025em] leading-[1.14]">
                                Dirancang untuk melindungi data warga dan mencegah klaim palsu.
                            </h2>
                        </motion.div>

                        <div className="lg:col-span-8 divide-y divide-neutral-200 border-t border-neutral-200">
                            {CAPABILITIES.map((cap, i) => (
                                <motion.div
                                    key={cap.label}
                                    initial="hidden"
                                    whileInView="visible"
                                    viewport={{ once: true, amount: 0.15 }}
                                    custom={i * 0.06}
                                    variants={reveal}
                                    className="py-7 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-8"
                                >
                                    <div className="sm:col-span-4 text-xs font-semibold uppercase tracking-[0.08em] text-neutral-500 pt-1">
                                        {cap.label}
                                    </div>
                                    <div className="sm:col-span-8">
                                        <h3 className="text-base sm:text-lg font-semibold text-neutral-950 tracking-[-0.015em]">
                                            {cap.title}
                                        </h3>
                                        <p className="mt-2 text-sm sm:text-[15px] text-neutral-600 leading-relaxed">
                                            {cap.desc}
                                        </p>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Wilayah Layanan — Full-Width Real Photography of 4 Kelurahan */}
                <section id="wilayah" className="scroll-mt-16 py-24 bg-white">
                    <div className="w-full px-6 sm:px-10 lg:px-14 xl:px-20">
                        <motion.div
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true, amount: 0.15 }}
                            variants={reveal}
                            className="flex flex-col md:flex-row md:items-end justify-between gap-6"
                        >
                            <div className="max-w-2xl">
                                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500">
                                    Cakupan Wilayah
                                </p>
                                <h2 className="mt-3 text-3xl sm:text-4xl font-semibold text-neutral-950 tracking-[-0.025em] leading-[1.14]">
                                    Terintegrasi di 4 Kelurahan Kecamatan Sambikerep.
                                </h2>
                            </div>
                            <p className="text-sm sm:text-[15px] text-neutral-500 max-w-md leading-relaxed">
                                Pencocokan AI berjalan lintas wilayah sehingga barang yang ditemukan di kelurahan lain tetap terhubung.
                            </p>
                        </motion.div>

                        <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
                            {KELURAHAN_LIST.map((kel, i) => (
                                <motion.article
                                    key={kel.name}
                                    initial="hidden"
                                    whileInView="visible"
                                    viewport={{ once: true, amount: 0.15 }}
                                    custom={i * 0.06}
                                    variants={reveal}
                                    className="group"
                                >
                                    <div className="aspect-[4/3] rounded-lg overflow-hidden bg-neutral-100">
                                        <img
                                            src={kel.photo}
                                            alt={`Kantor ${kel.name}`}
                                            loading="lazy"
                                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700 ease-out"
                                        />
                                    </div>
                                    <div className="mt-4">
                                        <div className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                                            {kel.area}
                                        </div>
                                        <h3 className="mt-1 text-base font-semibold text-neutral-950 tracking-[-0.01em]">
                                            {kel.name}
                                        </h3>
                                        <p className="mt-1.5 text-xs sm:text-[13px] text-neutral-600 leading-relaxed">
                                            {kel.desc}
                                        </p>
                                    </div>
                                </motion.article>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Closing Editorial CTA — Full-Width Deep Charcoal */}
                <section className="bg-neutral-950 text-white py-24">
                    <motion.div
                        initial="hidden"
                        whileInView="visible"
                        viewport={{ once: true, amount: 0.2 }}
                        variants={reveal}
                        className="w-full px-6 sm:px-10 lg:px-14 xl:px-20 flex flex-col md:flex-row md:items-end justify-between gap-8"
                    >
                        <div className="max-w-2xl">
                            <p className="text-xs font-medium text-white/60">
                                ✓ Gratis di seluruh kantor kelurahan Sambikerep
                            </p>
                            <h2 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[-0.03em] leading-[1.1]">
                                Kehilangan atau menemukan barang di sekitar Sambikerep?
                            </h2>
                            <p className="mt-4 text-sm sm:text-[15px] text-white/65 leading-relaxed max-w-xl">
                                Buat laporan dalam beberapa menit agar sistem AI dan admin kelurahan dapat segera membantu mempertemukan barang dengan pemiliknya.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3.5 shrink-0">
                            <Link
                                href={isLoggedIn ? '/reports/create' : '/register'}
                                className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-white text-neutral-950 text-sm font-semibold hover:bg-neutral-100 transition-colors"
                            >
                                Buat Laporan
                            </Link>
                            <Link
                                href="/barang-temuan"
                                className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-white/10 text-white text-sm font-medium border border-white/20 hover:bg-white/20 transition-colors"
                            >
                                Cek Papan Temuan
                            </Link>
                        </div>
                    </motion.div>
                </section>

                {/* Minimal Full-Width Footer */}
                <footer className="mt-auto bg-white border-t border-neutral-200">
                    <div className="w-full px-6 sm:px-10 lg:px-14 xl:px-20 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <img
                                src="/images/logo_temubarang_bg.png"
                                alt="TemuBarang"
                                className="w-6 h-6 object-contain"
                            />
                            <div className="text-xs text-neutral-500">
                                <span className="font-semibold text-neutral-900">TemuBarang</span> — Kecamatan Sambikerep, Surabaya.
                            </div>
                        </div>
                        <div className="flex items-center gap-6 text-xs font-medium text-neutral-500">
                            <Link href="/barang-temuan" className="hover:text-neutral-950 transition-colors">
                                Papan Temuan
                            </Link>
                            <Link href="/login" className="hover:text-neutral-950 transition-colors">
                                Masuk
                            </Link>
                            <Link href="/register" className="hover:text-neutral-950 transition-colors">
                                Daftar
                            </Link>
                            <span className="text-neutral-400">
                                &copy; {new Date().getFullYear()} TemuBarang
                            </span>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}
