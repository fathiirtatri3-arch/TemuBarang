import { useState, useMemo } from 'react';
import { Head, usePage, Link, router } from '@inertiajs/react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LuSearch,
    LuX,
    LuShieldCheck,
    LuMapPin,
    LuUser,
    LuUserX,
    LuArrowUpRight,
    LuUserCog,
    LuTrash2,
    LuChevronLeft,
    LuChevronRight,
    LuPencil,
} from 'react-icons/lu';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AnimatedNumber from '@/Components/ui/AnimatedNumber';
import { Reveal, EASE } from '@/Components/ui/Motion';

function RoleTag({ role }) {
    if (role === 'super_admin') {
        return (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-white border border-ink-200 border-l-[3px] border-l-brand-900 text-[10.5px] font-bold uppercase tracking-[0.06em] text-ink-900 whitespace-nowrap">
                <LuShieldCheck className="w-3 h-3 text-brand-800" />
                <span>Admin Kecamatan</span>
            </span>
        );
    }
    if (role === 'admin_kelurahan' || role === 'admin') {
        return (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-white border border-ink-200 border-l-[3px] border-l-saffron-500 text-[10.5px] font-bold uppercase tracking-[0.06em] text-ink-900 whitespace-nowrap">
                <LuMapPin className="w-3 h-3 text-saffron-600" />
                <span>Admin Kelurahan</span>
            </span>
        );
    }
    return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-canvas/80 border border-ink-200 text-[10.5px] font-semibold text-ink-700 whitespace-nowrap">
            <LuUser className="w-3 h-3 text-ink-500" />
            <span>Warga</span>
        </span>
    );
}

export default function Users() {
    const { users, regions = [] } = usePage().props;
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('all');
    const [isDeleting, setIsDeleting] = useState(false);
    const [roleModal, setRoleModal] = useState(null);
    const [selectedRegion, setSelectedRegion] = useState('');
    const [modalError, setModalError] = useState('');
    const [savingRole, setSavingRole] = useState(false);

    const userRows = users?.data || [];

    const handleDelete = (id, name) => {
        if (confirm(`Yakin ingin menghapus akun "${name}"?`)) {
            setIsDeleting(true);
            router.delete(`/admin/users/${id}`, {
                onFinish: () => setIsDeleting(false),
            });
        }
    };

    const handleDemote = (id, name) => {
        if (confirm(`Ubah "${name}" menjadi Warga? Akses admin kelurahannya akan dicabut.`)) {
            router.put(`/admin/users/${id}/role`, { role: 'user' }, { preserveScroll: true });
        }
    };

    const openRegionModal = (user) => {
        setRoleModal(user);
        setSelectedRegion(user.region_id ? String(user.region_id) : '');
        setModalError('');
    };

    const saveAdminKelurahan = () => {
        if (!selectedRegion) {
            setModalError('Pilih kelurahan terlebih dahulu.');
            return;
        }
        setSavingRole(true);
        router.put(
            `/admin/users/${roleModal.id}/role`,
            { role: 'admin_kelurahan', region_id: selectedRegion },
            {
                preserveScroll: true,
                onSuccess: () => setRoleModal(null),
                onError: (errs) => setModalError(errs.region_id || errs.role || 'Gagal menyimpan.'),
                onFinish: () => setSavingRole(false),
            }
        );
    };

    const formatDate = (date) => {
        if (!date) return '—';
        return new Date(date).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    };

    const filteredUsers = useMemo(() => {
        const q = search.trim().toLowerCase();
        return userRows.filter((user) => {
            const matchesSearch =
                !q ||
                (user.name || '').toLowerCase().includes(q) ||
                (user.email || '').toLowerCase().includes(q) ||
                (user.region_name || '').toLowerCase().includes(q);
            const matchesRole = roleFilter === 'all' || user.role === roleFilter;
            return matchesSearch && matchesRole;
        });
    }, [userRows, search, roleFilter]);

    const stats = {
        total: users?.total || userRows.length,
        superAdmin: userRows.filter((u) => u.role === 'super_admin').length,
        adminKelurahan: userRows.filter((u) => u.role === 'admin_kelurahan').length,
        warga: userRows.filter((u) => u.role === 'user').length,
    };

    return (
        <AuthenticatedLayout>
            <Head title="Kelola Pengguna" />

            {/* Modal: Assign / Update Admin Kelurahan */}
            <AnimatePresence>
                {roleModal && (
                    <div className="fixed inset-0 z-50 bg-ink-950/55 backdrop-blur-sm flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.97, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.97, y: 8 }}
                            transition={{ duration: 0.2, ease: EASE }}
                            className="bg-white border border-ink-200 rounded-xl max-w-md w-full overflow-hidden shadow-xl"
                        >
                            <div className="h-[3px] bg-brand-800" />
                            <div className="p-6 space-y-4">
                                <div>
                                    <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-brand-700">
                                        Penugasan Wilayah Admin
                                    </p>
                                    <h3 className="mt-1 text-lg font-extrabold text-ink-950">
                                        {roleModal.role === 'admin_kelurahan'
                                            ? 'Ubah Wilayah Admin'
                                            : 'Tunjuk Admin Kelurahan'}
                                    </h3>
                                    <p className="text-xs text-ink-500 mt-0.5 truncate">
                                        {roleModal.name} · {roleModal.email}
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600 mb-1.5">
                                        Kelurahan yang diampu <span className="text-rose-600">*</span>
                                    </label>
                                    <select
                                        value={selectedRegion}
                                        onChange={(e) => {
                                            setSelectedRegion(e.target.value);
                                            setModalError('');
                                        }}
                                        className="w-full border border-ink-200 rounded-lg px-3.5 py-2.5 text-sm bg-canvas/40 focus:bg-white focus:ring-1 focus:ring-brand-700 focus:border-brand-700"
                                    >
                                        <option value="">Pilih kelurahan</option>
                                        {regions.map((r) => (
                                            <option key={r.id} value={r.id}>{r.name}</option>
                                        ))}
                                    </select>
                                    {modalError && <p className="text-xs text-rose-600 mt-1.5">{modalError}</p>}
                                    <p className="text-[11px] text-ink-400 mt-2 leading-relaxed">
                                        Admin kelurahan hanya dapat memverifikasi laporan dan klaim pada wilayah kelurahan yang ditetapkan.
                                    </p>
                                </div>

                                <div className="flex items-center justify-end gap-2.5 pt-1">
                                    <button
                                        type="button"
                                        onClick={() => setRoleModal(null)}
                                        className="px-4 py-2 border border-ink-200 rounded-lg text-ink-700 hover:bg-canvas transition text-xs font-semibold"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="button"
                                        onClick={saveAdminKelurahan}
                                        disabled={savingRole}
                                        className="px-4 py-2 bg-brand-800 text-white rounded-lg hover:bg-brand-900 transition text-xs font-semibold disabled:opacity-50"
                                    >
                                        {savingRole ? 'Menyimpan...' : 'Simpan Penugasan'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <div className="w-full px-5 sm:px-8 py-7 space-y-6">
                {/* Editorial Header */}
                <Reveal>
                    <header className="pb-6 border-b border-ink-200">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">
                            Administrasi Kecamatan · Sambikerep
                        </p>
                        <h1 className="mt-1.5 text-2xl sm:text-[30px] font-extrabold text-ink-950 tracking-[-0.025em] leading-tight">
                            Kelola Pengguna
                        </h1>
                        <p className="text-[13.5px] text-ink-500 mt-1 max-w-2xl">
                            Kelola akun warga dan penugasan Admin Kelurahan di wilayah Kecamatan Sambikerep.
                        </p>
                    </header>
                </Reveal>

                {/* Interactive 4-Cell KPI Ledger */}
                <Reveal delay={0.04}>
                    <div className="panel grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 sm:divide-x divide-ink-200 overflow-hidden">
                        {[
                            { key: 'all', label: 'Total Pengguna', val: stats.total, bar: 'bg-ink-900' },
                            { key: 'super_admin', label: 'Admin Kecamatan', val: stats.superAdmin, bar: 'bg-brand-900' },
                            { key: 'admin_kelurahan', label: 'Admin Kelurahan', val: stats.adminKelurahan, bar: 'bg-saffron-500' },
                            { key: 'user', label: 'Warga', val: stats.warga, bar: 'bg-brand-600' },
                        ].map((k) => (
                            <button
                                key={k.key}
                                type="button"
                                onClick={() => setRoleFilter(k.key)}
                                className={`p-5 text-left transition-colors ${
                                    roleFilter === k.key ? 'bg-canvas/80' : 'hover:bg-canvas/45'
                                }`}
                            >
                                <span className={`block w-5 h-[2px] mb-2.5 ${k.bar}`} />
                                <p className="text-[11px] font-semibold text-ink-500">{k.label}</p>
                                <div className="mt-1 text-2xl sm:text-[28px] font-extrabold text-ink-950 tabular-nums leading-none">
                                    <AnimatedNumber value={k.val} />
                                </div>
                            </button>
                        ))}
                    </div>
                </Reveal>

                {/* Unified Command Bar + Table */}
                <Reveal delay={0.08}>
                    <div className="panel overflow-hidden">
                        <div className="px-4 sm:px-5 py-3.5 border-b border-ink-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                            <div className="inline-flex items-center p-1 rounded-lg bg-canvas border border-ink-200 self-start flex-wrap">
                                {[
                                    { key: 'all', label: 'Semua' },
                                    { key: 'super_admin', label: 'Admin Kecamatan' },
                                    { key: 'admin_kelurahan', label: 'Admin Kelurahan' },
                                    { key: 'user', label: 'Warga' },
                                ].map((t) => (
                                    <button
                                        key={t.key}
                                        type="button"
                                        onClick={() => setRoleFilter(t.key)}
                                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                                            roleFilter === t.key
                                                ? 'bg-brand-800 text-white'
                                                : 'text-ink-600 hover:text-ink-950'
                                        }`}
                                    >
                                        {t.label}
                                    </button>
                                ))}
                            </div>

                            <div className="relative flex-1 max-w-md">
                                <LuSearch className="w-4 h-4 text-ink-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    type="text"
                                    placeholder="Cari nama, email, atau kelurahan..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="w-full pl-10 pr-9 py-2 bg-canvas/50 focus:bg-white rounded-lg border border-ink-200 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                                />
                                {search && (
                                    <button
                                        type="button"
                                        onClick={() => setSearch('')}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-400 hover:text-ink-700"
                                    >
                                        <LuX className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-canvas/80 border-b border-ink-200 text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-500">
                                        <th className="px-5 py-3">Pengguna</th>
                                        <th className="px-5 py-3">Email</th>
                                        <th className="px-5 py-3">Peran &amp; Wilayah</th>
                                        <th className="px-5 py-3">Bergabung</th>
                                        <th className="px-5 py-3 text-right">Tindakan</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-ink-200/70">
                                    {filteredUsers.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="px-5 py-14 text-center text-ink-500">
                                                <div className="w-11 h-11 rounded-lg bg-canvas border border-ink-200 mx-auto mb-3 flex items-center justify-center text-ink-400">
                                                    <LuUserX className="w-5 h-5" />
                                                </div>
                                                <p className="text-sm font-semibold text-ink-900">Tidak ada pengguna ditemukan</p>
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredUsers.map((user) => (
                                            <tr key={user.id} className="hover:bg-canvas/50 transition-colors">
                                                <td className="px-5 py-3.5">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-9 h-9 rounded-md bg-brand-900 text-white flex items-center justify-center font-extrabold text-xs shrink-0">
                                                            {user.name?.charAt(0)?.toUpperCase() || '?'}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <Link
                                                                href={`/admin/users/${user.id}`}
                                                                className="text-[13.5px] font-bold text-ink-950 hover:text-brand-800 transition-colors block truncate"
                                                            >
                                                                {user.name}
                                                            </Link>
                                                            <span className="text-[11px] font-mono text-ink-400">ID #{user.id}</span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-5 py-3.5 text-xs text-ink-700">{user.email}</td>
                                                <td className="px-5 py-3.5">
                                                    <div className="flex items-center gap-1.5">
                                                        <RoleTag role={user.role} />
                                                        {user.role === 'admin_kelurahan' && (
                                                            <button
                                                                type="button"
                                                                onClick={() => openRegionModal(user)}
                                                                className="p-1 rounded border border-ink-200 bg-white text-ink-500 hover:text-brand-800 hover:border-brand-600 transition-colors"
                                                                title="Ubah Wilayah"
                                                            >
                                                                <LuPencil className="w-3 h-3" />
                                                            </button>
                                                        )}
                                                    </div>
                                                    {user.role === 'admin_kelurahan' && (
                                                        <p className="text-[11px] text-ink-500 mt-1">
                                                            {user.region_name || 'Wilayah belum diatur'}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="px-5 py-3.5 text-xs text-ink-600 tabular-nums whitespace-nowrap">
                                                    {formatDate(user.created_at)}
                                                </td>
                                                <td className="px-5 py-3.5 text-right">
                                                    <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                                                        {user.role === 'user' && (
                                                            <button
                                                                type="button"
                                                                onClick={() => openRegionModal(user)}
                                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-ink-200 bg-white text-xs font-semibold text-brand-800 hover:bg-brand-50 hover:border-brand-600 transition-colors"
                                                            >
                                                                <LuUserCog className="w-3.5 h-3.5" />
                                                                <span>Jadikan Admin</span>
                                                            </button>
                                                        )}
                                                        {user.role === 'admin_kelurahan' && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDemote(user.id, user.name)}
                                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-ink-200 bg-white text-xs font-semibold text-ink-700 hover:bg-canvas transition-colors"
                                                            >
                                                                <span>Cabut Admin</span>
                                                            </button>
                                                        )}
                                                        <Link
                                                            href={`/admin/users/${user.id}`}
                                                            className="p-1.5 rounded-md border border-ink-200 bg-white text-ink-500 hover:text-brand-800 hover:border-brand-600 transition-colors"
                                                            title="Lihat Detail"
                                                        >
                                                            <LuArrowUpRight className="w-4 h-4" />
                                                        </Link>
                                                        {user.role !== 'super_admin' && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDelete(user.id, user.name)}
                                                                disabled={isDeleting}
                                                                className="p-1.5 rounded-md border border-ink-200 bg-white text-ink-400 hover:text-rose-600 hover:border-rose-300 transition-colors disabled:opacity-40"
                                                                title="Hapus Akun"
                                                            >
                                                                <LuTrash2 className="w-4 h-4" />
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {(users?.prev_page_url || users?.next_page_url) && (
                            <div className="px-5 py-3.5 flex items-center justify-between border-t border-ink-200 bg-canvas/40">
                                <button
                                    type="button"
                                    disabled={!users.prev_page_url}
                                    onClick={() => users.prev_page_url && router.visit(users.prev_page_url)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-ink-200 bg-white text-xs font-semibold text-ink-700 hover:bg-canvas disabled:opacity-40"
                                >
                                    <LuChevronLeft className="w-3.5 h-3.5" />
                                    <span>Sebelumnya</span>
                                </button>
                                <span className="text-xs text-ink-500 tabular-nums">
                                    Halaman {users.current_page} dari {users.last_page}
                                </span>
                                <button
                                    type="button"
                                    disabled={!users.next_page_url}
                                    onClick={() => users.next_page_url && router.visit(users.next_page_url)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-ink-200 bg-white text-xs font-semibold text-ink-700 hover:bg-canvas disabled:opacity-40"
                                >
                                    <span>Berikutnya</span>
                                    <LuChevronRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        )}
                    </div>
                </Reveal>
            </div>
        </AuthenticatedLayout>
    );
}
