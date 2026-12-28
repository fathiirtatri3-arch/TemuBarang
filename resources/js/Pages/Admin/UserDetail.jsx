import { Head, usePage, Link } from '@inertiajs/react';
import {
    LuArrowLeft,
    LuMapPin,
    LuCalendar,
    LuTag,
    LuArrowUpRight,
    LuShieldCheck,
    LuUser,
    LuMail,
    LuFileText,
} from 'react-icons/lu';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AnimatedNumber from '@/Components/ui/AnimatedNumber';
import { StatusBadge, TypeBadge } from '@/Components/ui/StatusBadge';
import { Reveal } from '@/Components/ui/Motion';
import useSmartBack from '@/hooks/useSmartBack';

export default function UserDetail() {
    const { user, stats = {}, recentReports = [] } = usePage().props;
    const { backUrl, backLabel } = useSmartBack('/admin/users', 'Kelola Pengguna');

    const formatDate = (date) => {
        if (!date) return '—';
        return new Date(date).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        });
    };

    const roleLabel =
        user.role === 'super_admin'
            ? 'Admin Kecamatan'
            : user.role === 'admin_kelurahan' || user.role === 'admin'
                ? 'Admin Kelurahan'
                : 'Warga Sambikerep';

    const totalReports = stats.total_reports || 0;
    const verifiedReports = stats.verified_reports || 0;
    const resolvedReports = stats.resolved_reports || 0;
    const lostReports = stats.lost_reports || 0;
    const foundReports = stats.found_reports || 0;

    return (
        <AuthenticatedLayout>
            <Head title={user?.name ? `Detail Pengguna — ${user.name}` : 'Detail Pengguna'} />

            <div className="w-full px-5 sm:px-8 py-7 space-y-6">
                {/* Editorial Profile Dossier Header */}
                <Reveal>
                    <header className="pb-6 border-b border-ink-200 space-y-4">
                        <Link
                            href={backUrl}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 hover:text-brand-800 transition-colors"
                        >
                            <LuArrowLeft className="w-3.5 h-3.5" />
                            <span>Kembali ke {backLabel}</span>
                        </Link>

                        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                            <div className="w-16 h-16 rounded-lg bg-brand-900 text-white overflow-hidden shrink-0 flex items-center justify-center">
                                {user.avatar ? (
                                    <img
                                        src={`/storage/${user.avatar}`}
                                        alt={user.name}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <span className="text-2xl font-extrabold">
                                        {user.name?.charAt(0)?.toUpperCase() || '?'}
                                    </span>
                                )}
                            </div>

                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <h1 className="text-2xl sm:text-[28px] font-extrabold text-ink-950 tracking-[-0.025em] leading-tight">
                                        {user.name}
                                    </h1>
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[4px] bg-white border border-ink-200 border-l-[3px] border-l-brand-700 text-[10.5px] font-bold uppercase tracking-[0.06em] text-ink-900">
                                        {user.role === 'user' ? (
                                            <LuUser className="w-3 h-3 text-brand-700" />
                                        ) : (
                                            <LuShieldCheck className="w-3 h-3 text-brand-700" />
                                        )}
                                        <span>{roleLabel}</span>
                                    </span>
                                </div>
                                <p className="text-xs sm:text-sm text-ink-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                                    <span className="inline-flex items-center gap-1.5">
                                        <LuMail className="w-3.5 h-3.5 text-ink-400" />
                                        {user.email}
                                    </span>
                                    <span>·</span>
                                    <span>Bergabung {formatDate(user.created_at)}</span>
                                    <span>·</span>
                                    <span className="font-mono text-ink-400">ID #{user.id}</span>
                                </p>
                            </div>
                        </div>
                    </header>
                </Reveal>

                {/* 5-Cell Activity Metric Strip */}
                <Reveal delay={0.04}>
                    <div className="panel grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-ink-200 overflow-hidden">
                        {[
                            { label: 'Total Laporan', val: totalReports, bar: 'bg-ink-900' },
                            { label: 'Terverifikasi', val: verifiedReports, bar: 'bg-brand-700' },
                            { label: 'Selesai', val: resolvedReports, bar: 'bg-emerald-600' },
                            { label: 'Barang Hilang', val: lostReports, bar: 'bg-rose-600' },
                            { label: 'Barang Temuan', val: foundReports, bar: 'bg-saffron-500' },
                        ].map((m) => (
                            <div key={m.label} className="p-4 sm:p-5">
                                <span className={`block w-5 h-[2px] mb-2 ${m.bar}`} />
                                <p className="text-[11px] font-semibold text-ink-500">{m.label}</p>
                                <div className="mt-1 text-2xl font-extrabold text-ink-950 tabular-nums leading-none">
                                    <AnimatedNumber value={m.val} />
                                </div>
                            </div>
                        ))}
                    </div>
                </Reveal>

                {/* 8 / 4 Split: Recent Reports Ledger + Account Summary */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <Reveal delay={0.08} className="lg:col-span-8">
                        <section className="panel overflow-hidden">
                            <div className="panel-head">
                                <div className="flex items-center gap-2">
                                    <LuFileText className="w-4 h-4 text-brand-700" />
                                    <h2 className="text-sm font-bold text-ink-950">Riwayat Laporan Pengguna</h2>
                                </div>
                                <span className="text-xs text-ink-400 tabular-nums">{recentReports.length} berkas</span>
                            </div>

                            {recentReports.length === 0 ? (
                                <div className="px-6 py-12 text-center text-xs text-ink-500">
                                    Pengguna ini belum pernah membuat laporan barang hilang maupun temuan.
                                </div>
                            ) : (
                                <div className="divide-y divide-ink-200/70">
                                    {recentReports.map((report) => (
                                        <Link
                                            key={report.id}
                                            href={`/reports/${report.id}`}
                                            className="group px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-canvas/50 transition-colors"
                                        >
                                            <div className="min-w-0 space-y-1.5">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-[11px] font-mono text-ink-400">#{report.id}</span>
                                                    <h3 className="text-sm font-bold text-ink-950 group-hover:text-brand-800 transition-colors">
                                                        {report.item_name}
                                                    </h3>
                                                    <TypeBadge type={report.type} />
                                                    <StatusBadge status={report.status} />
                                                </div>
                                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">
                                                    <span className="inline-flex items-center gap-1">
                                                        <LuMapPin className="w-3.5 h-3.5 text-ink-400" />
                                                        {report.location}
                                                    </span>
                                                    <span className="inline-flex items-center gap-1 tabular-nums">
                                                        <LuCalendar className="w-3.5 h-3.5 text-ink-400" />
                                                        {formatDate(report.date)}
                                                    </span>
                                                    {report.category && (
                                                        <span className="inline-flex items-center gap-1">
                                                            <LuTag className="w-3.5 h-3.5 text-ink-400" />
                                                            {report.category}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <LuArrowUpRight className="w-4 h-4 text-ink-300 group-hover:text-brand-700 shrink-0 transition-colors" />
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </section>
                    </Reveal>

                    <Reveal delay={0.12} className="lg:col-span-4">
                        <section className="panel overflow-hidden">
                            <div className="panel-head">
                                <h2 className="text-xs font-bold uppercase tracking-[0.1em] text-ink-900">
                                    Informasi Akun
                                </h2>
                            </div>
                            <dl className="divide-y divide-ink-200/70 text-xs">
                                <div className="px-5 py-3 flex justify-between gap-3">
                                    <dt className="text-ink-500">Status Email</dt>
                                    <dd className="font-semibold text-ink-900">
                                        {user.email_verified_at ? 'Terverifikasi' : 'Belum terverifikasi'}
                                    </dd>
                                </div>
                                <div className="px-5 py-3 flex justify-between gap-3">
                                    <dt className="text-ink-500">Peran Sistem</dt>
                                    <dd className="font-semibold text-ink-900">{roleLabel}</dd>
                                </div>
                                <div className="px-5 py-3 flex justify-between gap-3">
                                    <dt className="text-ink-500">Tingkat Verifikasi</dt>
                                    <dd className="font-semibold text-brand-800 tabular-nums">
                                        {totalReports > 0 ? Math.round((verifiedReports / totalReports) * 100) : 0}%
                                    </dd>
                                </div>
                                <div className="px-5 py-3 flex justify-between gap-3">
                                    <dt className="text-ink-500">Tingkat Penyelesaian</dt>
                                    <dd className="font-semibold text-emerald-700 tabular-nums">
                                        {totalReports > 0 ? Math.round((resolvedReports / totalReports) * 100) : 0}%
                                    </dd>
                                </div>
                            </dl>
                        </section>
                    </Reveal>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
