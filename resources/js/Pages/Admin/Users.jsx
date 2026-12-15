import { useState } from 'react';
import { Head, usePage, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function Users() {
    const { users, regions = [], flash } = usePage().props;
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [isDeleting, setIsDeleting] = useState(false);
    const [roleModal, setRoleModal] = useState(null);
    const [selectedRegion, setSelectedRegion] = useState('');
    const [modalError, setModalError] = useState('');
    const [savingRole, setSavingRole] = useState(false);
    
    const handleDelete = (id, name) => {
        if (confirm(`Yakin ingin menghapus user "${name}"?`)) {
            setIsDeleting(true);
            router.delete(`/admin/users/${id}`, {
                onSuccess: () => {
                    setIsDeleting(false);
                },
                onError: () => {
                    alert('Gagal menghapus user');
                    setIsDeleting(false);
                },
            });
        }
    };
    
    const handleDemote = (id, name) => {
        if (confirm(`Ubah "${name}" menjadi Warga? Akses adminnya akan dicabut.`)) {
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
        router.put(`/admin/users/${roleModal.id}/role`, {
            role: 'admin_kelurahan',
            region_id: selectedRegion,
        }, {
            preserveScroll: true,
            onSuccess: () => setRoleModal(null),
            onError: (errs) => setModalError(errs.region_id || errs.role || 'Gagal menyimpan.'),
            onFinish: () => setSavingRole(false),
        });
    };
    
    const getRoleLabel = (role) => {
        switch(role) {
            case 'super_admin': return 'Super Admin';
            case 'admin_kelurahan': return 'Admin Kelurahan';
            case 'admin': return 'Admin';
            default: return 'Warga';
        }
    };

    const getRoleBadge = (role) => {
        switch(role) {
            case 'super_admin': 
                return { bg: 'bg-purple-100 text-purple-700', label: 'Super Admin' };
            case 'admin_kelurahan': 
                return { bg: 'bg-[#185FA5]/10 text-[#185FA5]', label: 'Admin Kelurahan' };
            case 'admin': 
                return { bg: 'bg-[#185FA5]/10 text-[#185FA5]', label: 'Admin' };
            default: 
                return { bg: 'bg-gray-100 text-gray-700', label: 'Warga' };
        }
    };
    
    const getStatusBadge = (user) => {
        // Asumsi: user aktif jika bukan admin atau ada logika lain
        const isActive = user.is_active !== false;
        if (isActive) {
            return { bg: 'text-[#107569]', dot: 'bg-[#107569]', label: 'Aktif' };
        }
        return { bg: 'text-error', dot: 'bg-error', label: 'Non-aktif' };
    };
    
    const formatDate = (date) => {
        if (!date) return '-';
        const d = new Date(date);
        return d.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    };
    
    // Filter users
    const filteredUsers = users.data.filter(user => {
        const matchesSearch = search === '' || 
            user.name.toLowerCase().includes(search.toLowerCase()) ||
            user.email.toLowerCase().includes(search.toLowerCase());
        const matchesRole = roleFilter === 'all' || user.role === roleFilter;
        return matchesSearch && matchesRole;
    });
    
    // Stat cards
    const stats = {
        total: users.total || users.data.length,
        superAdmin: users.data.filter(u => u.role === 'super_admin').length,
        adminKelurahan: users.data.filter(u => u.role === 'admin_kelurahan').length,
        warga: users.data.filter(u => u.role === 'user').length,
    };
    
    return (
        <AuthenticatedLayout>
            <Head title="Kelola Pengguna" />
            {/* Modal: tunjuk / ubah wilayah Admin Kelurahan */}
            {roleModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 bg-[#D4E3FF] rounded-xl flex items-center justify-center">
                                <span className="material-symbols-outlined text-[#185FA5]">location_city</span>
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-lg font-bold text-gray-900">
                                    {roleModal.role === 'admin_kelurahan' ? 'Ubah Wilayah Admin' : 'Jadikan Admin Kelurahan'}
                                </h3>
                                <p className="text-xs text-gray-500 truncate">{roleModal.name} • {roleModal.email}</p>
                            </div>
                        </div>

                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                            Kelurahan yang diampu <span className="text-red-500">*</span>
                        </label>
                        <select
                            value={selectedRegion}
                            onChange={(e) => { setSelectedRegion(e.target.value); setModalError(''); }}
                            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-[#185FA5] bg-white"
                        >
                            <option value="">-- Pilih kelurahan --</option>
                            {regions.map((r) => (
                                <option key={r.id} value={r.id}>{r.name}</option>
                            ))}
                        </select>
                        {modalError && <p className="text-xs text-red-600 mt-1.5">{modalError}</p>}
                        <p className="text-xs text-gray-400 mt-3">
                            Admin kelurahan hanya dapat melihat dan memproses laporan serta klaim di kelurahan ini.
                        </p>

                        <div className="flex gap-3 justify-end mt-5">
                            <button
                                onClick={() => setRoleModal(null)}
                                className="px-4 py-2 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition text-sm font-semibold"
                            >
                                Batal
                            </button>
                            <button
                                onClick={saveAdminKelurahan}
                                disabled={savingRole}
                                className="px-4 py-2 bg-[#185FA5] text-white rounded-xl hover:bg-[#0C447C] transition text-sm font-semibold disabled:opacity-50"
                            >
                                {savingRole ? 'Menyimpan...' : 'Simpan'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            <div className="min-h-screen bg-[#FAF9F7]">
                <div className="w-full px-6 sm:px-10 lg:px-12 py-8 sm:py-10">
                    
                    {/* Editorial Header */}
                    <div className="pb-6 border-b border-neutral-200 mb-8">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                            Administrasi Kecamatan
                        </p>
                        <h1 className="mt-1.5 text-2xl sm:text-3xl font-semibold text-neutral-950 tracking-[-0.025em]">
                            Kelola Pengguna
                        </h1>
                        <p className="text-neutral-500 text-sm mt-1 max-w-2xl">
                            Kelola akun pengguna TemuBarang, tunjuk admin kelurahan beserta wilayahnya, dan jaga keamanan data warga.
                        </p>
                    </div>
                    
                    {/* Pesan sukses / error */}
                    {(flash?.success || flash?.error) && (
                        <div className={`mb-6 px-4 py-3 rounded-lg text-sm font-medium border ${
                            flash.success ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'
                        }`}>
                            {flash.success || flash.error}
                        </div>
                    )}

                    {/* Segmented Hairline KPI Bar */}
                    <div className="bg-white border border-neutral-200 rounded-xl grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 sm:divide-x divide-neutral-200 overflow-hidden mb-8">
                        <div className="p-5 sm:p-6">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">Pengguna Terdaftar</p>
                            <h3 className="mt-1.5 text-3xl sm:text-4xl font-semibold text-neutral-950 tabular-nums tracking-tight">{stats.total}</h3>
                        </div>
                        <div className="p-5 sm:p-6">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">Super Admin</p>
                            <h3 className="mt-1.5 text-3xl sm:text-4xl font-semibold text-neutral-950 tabular-nums tracking-tight">{stats.superAdmin}</h3>
                        </div>
                        <div className="p-5 sm:p-6">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">Admin Kelurahan</p>
                            <h3 className="mt-1.5 text-3xl sm:text-4xl font-semibold text-neutral-950 tabular-nums tracking-tight">{stats.adminKelurahan}</h3>
                        </div>
                        <div className="p-5 sm:p-6">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500">Warga</p>
                            <h3 className="mt-1.5 text-3xl sm:text-4xl font-semibold text-neutral-950 tabular-nums tracking-tight">{stats.warga}</h3>
                        </div>
                    </div>
                    
                    {/* Table Section */}
                    <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
                        {/* Filters Bar */}
                        <div className="p-4 flex flex-wrap items-center justify-between gap-3 bg-white border-b border-neutral-200">
                            <div className="flex items-center gap-3 flex-wrap">
                                <span className="text-xs font-semibold text-gray-500">Filter berdasarkan:</span>
                                <select
                                    value={roleFilter}
                                    onChange={(e) => setRoleFilter(e.target.value)}
                                    className="bg-white border border-slate-300 rounded-lg text-sm font-medium px-3.5 py-2 pr-9 focus:ring-1 focus:ring-blue-700 focus:border-blue-700"
                                >
                                    <option value="all">Semua Peran</option>
                                    <option value="super_admin">Super Admin</option>
                                    <option value="admin_kelurahan">Admin Kelurahan</option>
                                    <option value="user">Warga</option>
                                </select>
                            </div>
                            <div className="text-xs text-gray-500">
                                Menampilkan <span className="font-bold text-gray-900">{filteredUsers.length}</span> dari <span className="font-bold text-gray-900">{stats.total}</span> pengguna
                            </div>
                        </div>
                        
                        {/* Search Bar */}
                        <div className="p-4 border-b border-gray-200">
                            <div className="relative max-w-md">
                                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">search</span>
                                <input
                                    type="text"
                                    placeholder="Cari user, email, atau role..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-lg py-2.5 pl-10 pr-4 focus:ring-2 focus:ring-[#185FA5] text-sm"
                                />
                            </div>
                        </div>
                        
                        {/* Main Table */}
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-50">
                                        <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Nama</th>
                                        <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Email</th>
                                        <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Peran</th>
                                        <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Tanggal Bergabung</th>
                                        <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                                        <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {filteredUsers.length === 0 ? (
                                        <tr>
                                            <td colSpan="6" className="px-4 py-12 text-center text-slate-500">
                                                <span className="material-symbols-outlined text-4xl text-slate-300">person_off</span>
                                                <p className="mt-2 text-sm">Tidak ada pengguna ditemukan</p>
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredUsers.map((user) => {
                                            const badge = getRoleBadge(user.role);
                                            const status = getStatusBadge(user);
                                            return (
                                                <tr key={user.id} className="hover:bg-gray-50 transition-all group">
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#185FA5] to-[#0C447C] flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                                                                {user.name?.charAt(0)?.toUpperCase() || '?'}
                                                            </div>
                                                            <div>
                                                                <p className="font-semibold text-gray-900 text-sm">{user.name}</p>
                                                                <p className="text-[11px] text-gray-400">ID: {user.id}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 text-sm text-gray-600">{user.email}</td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap ${badge.bg}`}>
                                                                {getRoleLabel(user.role)}
                                                            </span>
                                                            {user.role === 'admin_kelurahan' && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openRegionModal(user)}
                                                                    className="p-1.5 text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                                                                    title="Ubah Wilayah"
                                                                >
                                                                    <span className="material-symbols-outlined text-[16px]">edit_location_alt</span>
                                                                </button>
                                                            )}
                                                        </div>
                                                        {user.role === 'admin_kelurahan' && (
                                                            <p className="text-xs text-slate-500 mt-1 whitespace-nowrap">
                                                                {user.region_name
                                                                    ? (user.region_name.toLowerCase().startsWith('kelurahan') ? user.region_name : `Kel. ${user.region_name}`)
                                                                    : 'Wilayah belum diatur'}
                                                            </p>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-sm text-slate-600 whitespace-nowrap">{formatDate(user.created_at)}</td>
                                                    <td className="px-4 py-3">
                                                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${status.bg}`}>
                                                            <span className={`w-2 h-2 rounded-full ${status.dot}`}></span>
                                                            {status.label}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        <div className="flex justify-end gap-1">
                                                            <Link
                                                                href={`/admin/users/${user.id}`}
                                                                className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
                                                                title="Detail"
                                                            >
                                                                <span className="material-symbols-outlined text-sm">visibility</span>
                                                            </Link>
                                                            {/* Tombol ubah role — hanya untuk user dan admin_kelurahan */}
                                                            {user.role === 'user' && (
                                                                <button
                                                                    onClick={() => openRegionModal(user)}
                                                                    className="p-2 text-[#185FA5] hover:bg-[#D4E3FF] rounded-lg transition-colors"
                                                                    title="Jadikan Admin Kelurahan"
                                                                >
                                                                    <span className="material-symbols-outlined text-sm">switch_account</span>
                                                                </button>
                                                            )}
                                                            {user.role === 'admin_kelurahan' && (
                                                                <button
                                                                    onClick={() => handleDemote(user.id, user.name)}
                                                                    className="p-2 text-[#6F3800] hover:bg-[#FFDCC4] rounded-lg transition-colors"
                                                                    title="Jadikan Warga"
                                                                >
                                                                    <span className="material-symbols-outlined text-sm">switch_account</span>
                                                                </button>
                                                            )}

                                                            {/* Tombol hapus — tidak bisa hapus Super Admin */}
                                                            {user.role !== 'super_admin' && (
                                                                <button
                                                                    onClick={() => handleDelete(user.id, user.name)}
                                                                    disabled={isDeleting}
                                                                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                                                                    title="Hapus Akun"
                                                                >
                                                                    <span className="material-symbols-outlined text-sm">person_remove</span>
                                                                </button>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                        
                        {/* Pagination */}
                        <div className="p-4 flex items-center justify-between border-t border-gray-200 bg-gray-50/50">
                            <button 
                                className="px-4 py-2 text-gray-600 text-sm font-medium hover:bg-gray-100 rounded-lg flex items-center gap-1 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                disabled={!users.prev_page_url}
                                onClick={() => users.prev_page_url && router.visit(users.prev_page_url)}
                            >
                                <span className="material-symbols-outlined text-sm">chevron_left</span>
                                Sebelumnya
                            </button>
                            
                            <div className="flex items-center gap-1">
                                {users.links?.map((link, index) => {
                                    // Skip link yang tidak perlu (biasanya yang mengandung "Previous" atau "Next")
                                    const label = link.label;
                                    const isPrev = label.includes('Previous') || label.includes('‹');
                                    const isNext = label.includes('Next') || label.includes('›');
                                    const isDots = label.includes('...');
                                    
                                    // Skip tombol Previous dan Next karena sudah kita buat manual
                                    if (isPrev || isNext) return null;
                                    
                                    return (
                                        <button
                                            key={index}
                                            onClick={() => link.url && router.visit(link.url)}
                                            className={`w-10 h-10 flex items-center justify-center rounded-lg text-sm font-medium transition ${
                                                link.active
                                                    ? 'bg-[#185FA5] text-white'
                                                    : link.url && !isDots
                                                        ? 'hover:bg-gray-100 text-gray-600'
                                                        : 'text-gray-400 cursor-default'
                                            }`}
                                            disabled={!link.url || isDots}
                                            dangerouslySetInnerHTML={{ __html: isDots ? '...' : label }}
                                        />
                                    );
                                })}
                            </div>
                            
                            <button 
                                className={`px-4 py-2 text-sm font-medium rounded-lg flex items-center gap-1 transition-colors ${
                                    users.next_page_url
                                        ? 'text-blue-800 hover:bg-blue-50'
                                        : 'text-slate-400 cursor-not-allowed'
                                }`}
                                disabled={!users.next_page_url}
                                onClick={() => users.next_page_url && router.visit(users.next_page_url)}
                            >
                                Selanjutnya
                                <span className="material-symbols-outlined text-sm">chevron_right</span>
                            </button>
                        </div>
                    </div>
                    
                </div>
            </div>
        </AuthenticatedLayout>
    );
}