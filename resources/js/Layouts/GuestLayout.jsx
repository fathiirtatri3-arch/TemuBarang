import { Link } from '@inertiajs/react';

export default function GuestLayout({ children }) {
    return (
        <div className="min-h-screen bg-white text-neutral-950 flex flex-col lg:flex-row antialiased">
            {/* Left Editorial Photographic Panel (Desktop) */}
            <div className="hidden lg:flex lg:w-[46%] xl:w-1/2 relative overflow-hidden bg-neutral-950 flex-col justify-between p-12 xl:p-16">
                <img
                    src="/images/titik-lokasi.jpg"
                    alt="Penandaan lokasi barang Kecamatan Sambikerep"
                    className="absolute inset-0 w-full h-full object-cover object-[70%_center]"
                />
                <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                        background:
                            'linear-gradient(160deg, rgba(14, 15, 18, 0.72) 0%, rgba(14, 15, 18, 0.55) 45%, rgba(14, 15, 18, 0.90) 100%)',
                    }}
                />

                {/* Top Brand */}
                <div className="relative z-10">
                    <Link href="/" className="inline-flex items-center gap-2.5">
                        <img
                            src="/images/logo_temubarang_bg.png"
                            alt="Logo TemuBarang"
                            className="w-8 h-8 object-contain brightness-0 invert"
                        />
                        <span className="text-lg font-bold tracking-[-0.025em] text-white">
                            TemuBarang
                        </span>
                    </Link>
                </div>

                {/* Bottom Editorial Statement */}
                <div className="relative z-10 max-w-md">
                    <p className="text-xs font-medium text-white/70">
                        ✓ Layanan Resmi Kecamatan Sambikerep, Surabaya
                    </p>
                    <h2 className="mt-3 text-3xl xl:text-4xl font-semibold text-white tracking-[-0.03em] leading-[1.12]">
                        Barang hilang Anda, kembali dengan pasti.
                    </h2>
                    <p className="mt-4 text-sm text-white/70 leading-relaxed">
                        Terhubung langsung dengan empat kantor kelurahan — Made, Bringin, Lontar, dan Sambikerep — dengan pencocokan AI dan serah terima resmi tanpa biaya.
                    </p>

                    <div className="mt-8 pt-6 border-t border-white/15 grid grid-cols-2 gap-6 text-xs">
                        <div>
                            <div className="font-semibold text-white">Privasi otomatis</div>
                            <p className="mt-0.5 text-white/60">EXIF dihapus &amp; dokumen disamarkan.</p>
                        </div>
                        <div>
                            <div className="font-semibold text-white">Masa klaim 30 hari</div>
                            <p className="mt-0.5 text-white/60">Verifikasi fisik di kantor kelurahan.</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right Clean Form Surface */}
            <div className="flex-1 flex flex-col justify-between bg-[#FAF9F7] lg:bg-white">
                {/* Top Minimal Bar */}
                <div className="w-full px-6 sm:px-10 py-5 flex items-center justify-between border-b border-neutral-200/80 lg:border-b-0">
                    <Link href="/" className="inline-flex items-center gap-2 lg:hidden">
                        <img
                            src="/images/logo_temubarang_bg.png"
                            alt="Logo TemuBarang"
                            className="w-7 h-7 object-contain"
                        />
                        <span className="text-base font-bold tracking-[-0.025em] text-neutral-950">
                            TemuBarang
                        </span>
                    </Link>

                    <div className="flex items-center gap-5 text-xs font-medium text-neutral-500 ml-auto">
                        <Link href="/" className="hover:text-neutral-950 transition-colors">
                            Beranda
                        </Link>
                        <Link href="/barang-temuan" className="hover:text-neutral-950 transition-colors">
                            Papan Temuan
                        </Link>
                    </div>
                </div>

                {/* Centered Form Container */}
                <div className="w-full max-w-md mx-auto px-6 sm:px-8 py-10">
                    {children}
                </div>

                {/* Minimal Footer */}
                <div className="w-full px-6 sm:px-10 py-5 text-center lg:text-left">
                    <p className="text-xs text-neutral-400">
                        &copy; {new Date().getFullYear()} TemuBarang · Kecamatan Sambikerep, Surabaya
                    </p>
                </div>
            </div>
        </div>
    );
}
