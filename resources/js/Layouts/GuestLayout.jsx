import { useEffect, useState } from 'react';
import { Link } from '@inertiajs/react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

const EASE = [0.22, 1, 0.36, 1];

const AUTH_SLIDES = [
    {
        src: '/images/kelurahan/sambikerep.png',
        label: 'Kelurahan Sambikerep',
    },
    {
        src: '/images/kelurahan/made.png',
        label: 'Kelurahan Made',
    },
    {
        src: '/images/kelurahan/bringin.png',
        label: 'Kelurahan Bringin',
    },
    {
        src: '/images/kelurahan/lontar.png',
        label: 'Kelurahan Lontar',
    },
];

export default function GuestLayout({ children }) {
    const [activeSlide, setActiveSlide] = useState(0);
    const reduceMotion = useReducedMotion();

    useEffect(() => {
        // Preload seluruh foto agar transisi pertama tetap halus tanpa jeda
        AUTH_SLIDES.forEach((slide) => {
            const img = new Image();
            img.src = slide.src;
        });
    }, []);

    useEffect(() => {
        if (reduceMotion) return undefined;
        const timer = setInterval(() => {
            setActiveSlide((prev) => (prev + 1) % AUTH_SLIDES.length);
        }, 5500);
        return () => clearInterval(timer);
    }, [reduceMotion]);

    const current = AUTH_SLIDES[activeSlide];

    return (
        <div className="min-h-screen bg-canvas text-ink-950 flex antialiased">
            {/* Panel identitas fotografis dengan crossfade halus (desktop) */}
            <aside className="hidden lg:flex lg:w-[44%] xl:w-[46%] relative overflow-hidden bg-brand-950 text-white flex-col justify-between p-12 xl:p-14">
                {/* Slideshow foto kelurahan yang jelas terlihat + transisi crossfade & zoom lembut */}
                <div className="absolute inset-0">
                    <AnimatePresence mode="sync">
                        <motion.img
                            key={current.src}
                            src={current.src}
                            alt={`Kantor ${current.label}`}
                            initial={{ opacity: 0, scale: reduceMotion ? 1 : 1.06 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{
                                opacity: { duration: 1.35, ease: EASE },
                                scale: { duration: 6, ease: 'easeOut' },
                            }}
                            className="absolute inset-0 w-full h-full object-cover"
                        />
                    </AnimatePresence>
                </div>

                {/* Nuansa hijau-teal transparan agar foto tetap jelas sekaligus kontras teks terjaga */}
                <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                        background:
                            'linear-gradient(180deg, rgba(13, 62, 56, 0.42) 0%, rgba(16, 74, 65, 0.24) 36%, rgba(11, 52, 48, 0.72) 66%, rgba(8, 34, 33, 0.94) 100%)',
                    }}
                />
                <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                        background:
                            'radial-gradient(circle at 20% 25%, rgba(42, 128, 120, 0.28) 0%, transparent 55%)',
                    }}
                />

                {/* Baris atas: Brand + indikator foto kelurahan */}
                <motion.div
                    className="relative z-10 flex items-center justify-between gap-4"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: EASE }}
                >
                    <Link href="/" className="inline-flex items-center gap-3">
                        <span className="w-10 h-10 rounded-lg bg-white flex items-center justify-center shadow-sm">
                            <img src="/images/logo_temubarang_bg.png" alt="Logo TemuBarang" className="w-7 h-7 object-contain" />
                        </span>
                        <span className="text-lg font-extrabold tracking-tight drop-shadow-sm">TemuBarang</span>
                    </Link>

                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-950/50 backdrop-blur-md border border-white/15 text-[11px] font-medium text-brand-50">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        <AnimatePresence mode="wait">
                            <motion.span
                                key={current.label}
                                initial={{ opacity: 0, y: 4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.35, ease: EASE }}
                            >
                                {current.label}
                            </motion.span>
                        </AnimatePresence>
                    </div>
                </motion.div>

                {/* Baris bawah: Identitas resmi + indikator slide */}
                <motion.div
                    className="relative z-10 max-w-md"
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.1, ease: EASE }}
                >
                    <div className="flex items-center gap-3 mb-5">
                        <img src="/images/logo-surabaya.png" alt="Lambang Kota Surabaya" className="h-10 w-auto object-contain drop-shadow" />
                        <div className="text-[11px] leading-snug text-brand-50/90 font-medium">
                            Pemerintah Kota Surabaya
                            <br />
                            Kecamatan Sambikerep
                        </div>
                    </div>
                    <h2 className="text-3xl xl:text-[34px] font-bold leading-[1.15] tracking-[-0.02em]">
                        Barang hilang dikembalikan lewat jalur resmi kelurahan.
                    </h2>
                    <p className="mt-3.5 text-sm text-brand-50/85 leading-relaxed">
                        Laporkan kehilangan atau temuan, biarkan pencocokan AI bekerja, lalu ambil barang di kantor kelurahan tanpa biaya.
                    </p>
                    <ul className="mt-6 space-y-2 text-[13px] text-brand-50/95">
                        {['Empat kelurahan terhubung dalam satu sistem', 'Foto sensitif disamarkan otomatis', 'Masa klaim 30 hari dengan pengingat'].map(
                            (t) => (
                                <li key={t} className="flex items-center gap-2.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-saffron-500" />
                                    {t}
                                </li>
                            ),
                        )}
                    </ul>

                    {/* Indikator slide interaktif */}
                    <div className="mt-7 flex items-center gap-2" role="tablist" aria-label="Pilih foto kelurahan">
                        {AUTH_SLIDES.map((slide, idx) => (
                            <button
                                key={slide.src}
                                type="button"
                                onClick={() => setActiveSlide(idx)}
                                aria-label={slide.label}
                                className={`h-1.5 rounded-full transition-all duration-500 ${
                                    idx === activeSlide
                                        ? 'w-7 bg-emerald-300'
                                        : 'w-2 bg-white/35 hover:bg-white/60'
                                }`}
                            />
                        ))}
                    </div>
                </motion.div>
            </aside>

            {/* Area formulir */}
            <div className="flex-1 flex flex-col">
                <div className="flex items-center justify-between px-6 sm:px-10 h-16">
                    <Link href="/" className="lg:hidden inline-flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-brand-700 flex items-center justify-center">
                            <img src="/images/logo_temubarang_bg.png" alt="Logo TemuBarang" className="w-5 h-5 object-contain" />
                        </span>
                        <span className="font-extrabold tracking-tight">TemuBarang</span>
                    </Link>
                    <div className="ml-auto flex items-center gap-5 text-[13px] font-medium text-ink-600">
                        <Link href="/" className="hover:text-ink-950 transition-colors">Beranda</Link>
                        <Link href="/barang-temuan" className="hover:text-ink-950 transition-colors">Papan Temuan</Link>
                    </div>
                </div>

                <main className="flex-1 flex items-center justify-center px-5 sm:px-8 py-8">
                    <motion.div
                        className="w-full max-w-[420px]"
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.55, delay: 0.05, ease: EASE }}
                    >
                        <div className="panel p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,26,25,0.04),0_12px_32px_-12px_rgba(15,26,25,0.12)]">
                            {children}
                        </div>
                        <p className="mt-5 text-center text-xs text-ink-500">
                            &copy; {new Date().getFullYear()} TemuBarang · Kecamatan Sambikerep, Surabaya
                        </p>
                    </motion.div>
                </main>
            </div>
        </div>
    );
}
