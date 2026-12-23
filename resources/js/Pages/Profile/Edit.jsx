import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';
import { Reveal, EASE } from '@/Components/ui/Motion';

const TABS = [
    {
        id: 'profile',
        num: '01',
        icon: 'badge',
        label: 'Informasi Profil',
        desc: 'Nama lengkap dan alamat email terdaftar',
    },
    {
        id: 'password',
        num: '02',
        icon: 'lock',
        label: 'Keamanan & Kata Sandi',
        desc: 'Perbarui kata sandi akun secara berkala',
    },
    {
        id: 'danger',
        num: '03',
        icon: 'delete_forever',
        label: 'Hapus Akun',
        desc: 'Penghapusan akun secara permanen',
        danger: true,
    },
];

export default function Edit({ mustVerifyEmail, status }) {
    const { auth } = usePage().props;
    const user = auth?.user;
    const [activeTab, setActiveTab] = useState('profile');

    const isSuperAdmin = user?.role === 'super_admin';
    const isAdminKelurahan = user?.role === 'admin_kelurahan';
    const isVerified = Boolean(user?.email_verified_at);

    const roleLabel = isSuperAdmin
        ? 'Admin Kecamatan'
        : isAdminKelurahan
            ? (user?.region_name ? `Admin ${user.region_name}` : 'Admin Kelurahan')
            : 'Warga Sambikerep';

    const joinedDate = user?.created_at
        ? new Date(user.created_at).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
          })
        : '—';

    return (
        <AuthenticatedLayout>
            <Head title="Profil Saya" />

            <div className="w-full px-5 sm:px-8 py-6 space-y-6">
                {/* Clean Header */}
                <Reveal>
                    <header className="pb-5 border-b border-ink-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand-700">
                                Pengaturan Akun
                            </p>
                            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-ink-950 tracking-[-0.025em]">
                                Profil Saya
                            </h1>
                            <p className="text-xs sm:text-sm text-ink-500 mt-1">
                                Kelola identitas akun warga, keamanan kata sandi, dan preferensi verifikasi Anda.
                            </p>
                        </div>

                        <Link
                            href="/dashboard"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-ink-200 bg-white text-ink-700 text-xs font-semibold hover:border-brand-500 hover:text-brand-700 transition-colors self-start sm:self-auto"
                        >
                            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                            Kembali ke Dashboard
                        </Link>
                    </header>
                </Reveal>

                {/* Main 12-Column Split: Kartu Identitas Digital (4 Kolom) + Workspace Pengaturan (8 Kolom) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Kolom Kiri: Kartu Identitas Digital Warga + Menu Tab */}
                    <div className="lg:col-span-4 space-y-5">
                        <Reveal delay={0.05}>
                            <section className="panel overflow-hidden">
                                {/* Header Kartu Identitas */}
                                <div className="relative bg-brand-900 text-white p-5 overflow-hidden">
                                    <div
                                        className="pointer-events-none absolute inset-0 opacity-20"
                                        style={{
                                            backgroundImage:
                                                'radial-gradient(circle at 85% 20%, rgba(227, 162, 26, 0.55), transparent 55%)',
                                        }}
                                    />
                                    <div className="relative flex items-center justify-between gap-2 pb-4 border-b border-white/15">
                                        <div className="flex items-center gap-2">
                                            <img
                                                src="/images/logo-surabaya.png"
                                                alt="Lambang Surabaya"
                                                className="h-6 w-auto object-contain"
                                            />
                                            <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-brand-100">
                                                Kartu Akun Warga
                                            </span>
                                        </div>
                                        <span className="text-[11px] font-mono text-brand-200/80 tabular-nums">
                                            #{user?.id}
                                        </span>
                                    </div>

                                    <div className="relative mt-4 flex items-center gap-3.5">
                                        <div className="w-14 h-14 rounded-xl bg-saffron-500 text-ink-950 flex items-center justify-center text-2xl font-extrabold shrink-0 shadow-sm">
                                            {user?.name?.charAt(0)?.toUpperCase() || '?'}
                                        </div>
                                        <div className="min-w-0">
                                            <h2 className="text-lg font-bold tracking-tight truncate">
                                                {user?.name || 'Pengguna'}
                                            </h2>
                                            <p className="text-xs text-brand-100/80 truncate mt-0.5">
                                                {user?.email}
                                            </p>
                                            <span
                                                className={`mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-semibold ${
                                                    isVerified
                                                        ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                                                        : 'bg-saffron-500/20 text-saffron-100 border border-saffron-500/40'
                                                }`}
                                            >
                                                <span className="material-symbols-outlined text-[12px]">
                                                    {isVerified ? 'verified' : 'schedule'}
                                                </span>
                                                {isVerified ? 'Email Terverifikasi' : 'Belum Verifikasi'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Meta Ledger */}
                                <dl className="divide-y divide-ink-200 text-xs">
                                    <div className="px-5 py-3 flex items-center justify-between gap-3">
                                        <dt className="text-ink-500">Peran Akun</dt>
                                        <dd className="font-semibold text-ink-950 text-right">{roleLabel}</dd>
                                    </div>
                                    <div className="px-5 py-3 flex items-center justify-between gap-3">
                                        <dt className="text-ink-500">Wilayah Layanan</dt>
                                        <dd className="font-semibold text-ink-950 text-right">Kec. Sambikerep</dd>
                                    </div>
                                    <div className="px-5 py-3 flex items-center justify-between gap-3">
                                        <dt className="text-ink-500">Terdaftar Sejak</dt>
                                        <dd className="font-semibold text-ink-950 text-right tabular-nums">{joinedDate}</dd>
                                    </div>
                                </dl>
                            </section>
                        </Reveal>

                        {/* Navigasi Tab Pengaturan */}
                        <Reveal delay={0.1}>
                            <nav className="panel p-2 space-y-1" aria-label="Menu pengaturan akun">
                                {TABS.map((tab) => {
                                    const active = activeTab === tab.id;
                                    return (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => setActiveTab(tab.id)}
                                            className={`w-full text-left px-3.5 py-3 rounded-lg flex items-center gap-3 transition-colors ${
                                                active
                                                    ? tab.danger
                                                        ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                                        : 'bg-brand-50 text-brand-900 border border-brand-200'
                                                    : 'text-ink-700 hover:bg-ink-50 border border-transparent'
                                            }`}
                                        >
                                            <span
                                                className={`material-symbols-outlined text-[20px] shrink-0 ${
                                                    active
                                                        ? tab.danger
                                                            ? 'text-rose-700'
                                                            : 'text-brand-700'
                                                        : 'text-ink-400'
                                                }`}
                                            >
                                                {tab.icon}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <div className="text-[13px] font-bold truncate">{tab.label}</div>
                                                <div className="text-[11px] text-ink-500 truncate">{tab.desc}</div>
                                            </div>
                                            <span className="text-[11px] font-bold text-ink-400 tabular-nums">{tab.num}</span>
                                        </button>
                                    );
                                })}
                            </nav>
                        </Reveal>
                    </div>

                    {/* Kolom Kanan: Panel Formulir Aktif */}
                    <div className="lg:col-span-8">
                        <AnimatePresence mode="wait">
                            {activeTab === 'profile' && (
                                <motion.section
                                    key="tab-profile"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    transition={{ duration: 0.28, ease: EASE }}
                                    className="panel overflow-hidden"
                                >
                                    <div className="panel-head">
                                        <div>
                                            <h2 className="text-[15px] font-bold text-ink-950">Informasi Profil</h2>
                                            <p className="text-xs text-ink-500 mt-0.5">
                                                Nama dan email ini digunakan pada laporan kehilangan, temuan, serta notifikasi klaim.
                                            </p>
                                        </div>
                                        <span className="text-xs font-extrabold text-brand-700 tabular-nums">01</span>
                                    </div>
                                    <div className="p-6">
                                        <UpdateProfileInformationForm
                                            mustVerifyEmail={mustVerifyEmail}
                                            status={status}
                                        />
                                    </div>
                                </motion.section>
                            )}

                            {activeTab === 'password' && (
                                <motion.section
                                    key="tab-password"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    transition={{ duration: 0.28, ease: EASE }}
                                    className="panel overflow-hidden"
                                >
                                    <div className="panel-head">
                                        <div>
                                            <h2 className="text-[15px] font-bold text-ink-950">Keamanan &amp; Kata Sandi</h2>
                                            <p className="text-xs text-ink-500 mt-0.5">
                                                Gunakan kombinasi huruf besar, huruf kecil, dan angka minimal 8 karakter.
                                            </p>
                                        </div>
                                        <span className="text-xs font-extrabold text-brand-700 tabular-nums">02</span>
                                    </div>
                                    <div className="p-6">
                                        <UpdatePasswordForm />
                                    </div>
                                </motion.section>
                            )}

                            {activeTab === 'danger' && (
                                <motion.section
                                    key="tab-danger"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    transition={{ duration: 0.28, ease: EASE }}
                                    className="panel border-rose-200 overflow-hidden"
                                >
                                    <div className="panel-head bg-rose-50/60 border-rose-200">
                                        <div>
                                            <h2 className="text-[15px] font-bold text-rose-800">Hapus Akun Permanen</h2>
                                            <p className="text-xs text-rose-700/80 mt-0.5">
                                                Seluruh data akun Anda akan dihapus secara permanen dan tidak dapat dipulihkan.
                                            </p>
                                        </div>
                                        <span className="text-xs font-extrabold text-rose-700 tabular-nums">03</span>
                                    </div>
                                    <div className="p-6">
                                        <DeleteUserForm />
                                    </div>
                                </motion.section>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
