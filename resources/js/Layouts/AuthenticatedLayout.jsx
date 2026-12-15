import { useState, useEffect } from 'react';
import { Link, usePage } from '@inertiajs/react';

export default function AuthenticatedLayout({ children }) {
    const { auth, user: globalUser, flash } = usePage().props;
    const { url: currentUrl } = usePage();
    const user = auth?.user || globalUser;
    const isAdmin = user?.role === 'super_admin' || user?.role === 'admin_kelurahan';
    const isSuperAdmin = user?.role === 'super_admin';
    const [unreadCount, setUnreadCount] = useState(0);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        let active = true;
        const fetchUnreadCount = async () => {
            try {
                const response = await fetch('/api/notifications/unread-count', {
                    headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                });
                if (!response.ok) return;
                const data = await response.json();
                if (active) setUnreadCount(data.count || 0);
            } catch {
                // abaikan error jaringan sementara
            }
        };
        fetchUnreadCount();
        const interval = setInterval(fetchUnreadCount, 30000);
        return () => {
            active = false;
            clearInterval(interval);
        };
    }, []);

    useEffect(() => {
        setMobileMenuOpen(false);
    }, [currentUrl]);

    const isActive = (path) => {
        const currentPath = currentUrl.split('?')[0];
        if (path === '/admin' || path === '/reports' || path === '/notifications') {
            return currentPath === path;
        }
        return currentPath === path || currentPath.startsWith(path + '/');
    };

    const roleLabel = isSuperAdmin
        ? 'Admin Kecamatan'
        : isAdmin
            ? (user?.region_name ? `Admin ${user.region_name}` : 'Admin Kelurahan')
            : 'Warga Sambikerep';

    const NavItem = ({ href, icon, label, badge }) => {
        const active = isActive(href);
        return (
            <Link
                href={href}
                className={`flex items-center gap-3 px-3.5 py-2 rounded-full text-[13px] transition-colors ${
                    active
                        ? 'bg-neutral-950 text-white font-semibold'
                        : 'text-neutral-600 font-medium hover:bg-neutral-100 hover:text-neutral-950'
                }`}
            >
                <span className={`material-symbols-outlined text-[18px] shrink-0 ${active ? 'text-white' : 'text-neutral-400'}`}>
                    {icon}
                </span>
                <span className="flex-1 truncate">{label}</span>
                {badge > 0 && (
                    <span
                        className={`px-2 py-0.5 text-[11px] font-semibold rounded-full tabular-nums ${
                            active ? 'bg-white text-neutral-950' : 'bg-neutral-900 text-white'
                        }`}
                    >
                        {badge > 99 ? '99+' : badge}
                    </span>
                )}
            </Link>
        );
    };

    const SidebarContent = () => (
        <div className="flex flex-col h-full bg-white">
            {/* Brand Header */}
            <div className="flex items-center justify-between px-5 h-16 border-b border-neutral-200">
                <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
                    <img
                        src="/images/logo_temubarang_bg.png"
                        alt="Logo TemuBarang"
                        className="w-7 h-7 object-contain shrink-0"
                    />
                    <div className="min-w-0">
                        <div className="text-[15px] font-bold text-neutral-950 leading-tight tracking-[-0.02em] truncate">
                            TemuBarang
                        </div>
                        <div className="text-[11px] font-medium text-neutral-500 truncate">
                            Sambikerep · Surabaya
                        </div>
                    </div>
                </Link>
                <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="lg:hidden p-1.5 rounded-full text-neutral-500 hover:bg-neutral-100"
                    aria-label="Tutup menu"
                >
                    <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
                <div>
                    <p className="px-3.5 mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
                        Menu Utama
                    </p>
                    <div className="space-y-1">
                        <NavItem href="/dashboard" icon="grid_view" label="Dashboard" />
                        <NavItem href="/reports/create" icon="add_circle" label="Buat Laporan" />
                        <NavItem href="/reports" icon="description" label="Semua Laporan" />
                        <NavItem href="/search" icon="search" label="Cari Barang" />
                        <NavItem href="/barang-temuan" icon="inventory_2" label="Papan Temuan" />
                        <NavItem href="/matches" icon="compare_arrows" label="Pencocokan AI" />
                    </div>
                </div>

                {isAdmin && (
                    <div>
                        <p className="px-3.5 mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
                            Administrasi
                        </p>
                        <div className="space-y-1">
                            <NavItem href="/admin" icon="fact_check" label="Verifikasi Laporan" />
                            <NavItem href="/admin/claims" icon="assignment_turned_in" label="Manajemen Klaim" />
                            {isSuperAdmin && (
                                <NavItem href="/admin/users" icon="manage_accounts" label="Kelola Pengguna" />
                            )}
                        </div>
                    </div>
                )}

                <div>
                    <p className="px-3.5 mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
                        Akun
                    </p>
                    <div className="space-y-1">
                        <NavItem href="/notifications" icon="notifications" label="Notifikasi" badge={unreadCount} />
                        <NavItem href="/profile" icon="person" label="Profil Saya" />
                    </div>
                </div>
            </nav>

            {/* User Footer */}
            <div className="p-3.5 border-t border-neutral-200 bg-[#FAF9F7]">
                <Link
                    href="/profile"
                    className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-neutral-200/50 transition-colors"
                >
                    <div className="w-8 h-8 rounded-full bg-neutral-950 text-white flex items-center justify-center text-xs font-semibold shrink-0">
                        {user?.name?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-semibold text-neutral-950 truncate">
                            {user?.name || 'Pengguna'}
                        </div>
                        <div className="text-[11px] text-neutral-500 truncate">{roleLabel}</div>
                    </div>
                </Link>

                <Link
                    method="post"
                    href="/logout"
                    as="button"
                    className="mt-1 w-full flex items-center gap-2.5 px-3 py-2 rounded-full text-xs font-medium text-neutral-600 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                >
                    <span className="material-symbols-outlined text-[17px]">logout</span>
                    <span>Keluar</span>
                </Link>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#FAF9F7] text-neutral-950 flex flex-col lg:flex-row antialiased">
            {/* Mobile / Tablet Topbar */}
            <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 h-14 bg-white border-b border-neutral-200">
                <div className="flex items-center gap-2.5">
                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen(true)}
                        className="p-2 -ml-2 rounded-full text-neutral-700 hover:bg-neutral-100"
                        aria-label="Buka menu navigasi"
                    >
                        <span className="material-symbols-outlined text-[21px]">menu</span>
                    </button>
                    <Link href="/dashboard" className="flex items-center gap-2">
                        <img src="/images/logo_temubarang_bg.png" alt="TemuBarang" className="w-6 h-6 object-contain" />
                        <span className="font-bold text-neutral-950 text-sm tracking-[-0.02em]">TemuBarang</span>
                    </Link>
                </div>
                <Link
                    href="/notifications"
                    className="relative p-2 rounded-full text-neutral-600 hover:bg-neutral-100"
                    aria-label="Notifikasi"
                >
                    <span className="material-symbols-outlined text-[21px]">notifications</span>
                    {unreadCount > 0 && (
                        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-neutral-950" />
                    )}
                </Link>
            </header>

            {/* Mobile Drawer Backdrop */}
            {mobileMenuOpen && (
                <div
                    className="lg:hidden fixed inset-0 z-40 bg-neutral-950/40 backdrop-blur-[1px]"
                    onClick={() => setMobileMenuOpen(false)}
                />
            )}

            {/* Mobile Slide-Over Sidebar */}
            <aside
                className={`lg:hidden fixed inset-y-0 left-0 z-50 w-64 border-r border-neutral-200 transform transition-transform duration-200 ease-out ${
                    mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <SidebarContent />
            </aside>

            {/* Desktop Fixed Sidebar */}
            <aside className="hidden lg:block fixed inset-y-0 left-0 z-20 w-60 border-r border-neutral-200 bg-white">
                <SidebarContent />
            </aside>

            {/* Full-Width Main Content */}
            <main className="flex-1 min-w-0 lg:pl-60">
                {(flash?.success || flash?.error || flash?.warning) && (
                    <div className="w-full px-6 sm:px-10 lg:px-12 pt-5">
                        {flash?.success && (
                            <div className="mb-3 flex items-center gap-2.5 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-950 text-sm">
                                <span className="material-symbols-outlined text-[18px] text-emerald-700">check_circle</span>
                                <span>{flash.success}</span>
                            </div>
                        )}
                        {flash?.warning && (
                            <div className="mb-3 flex items-center gap-2.5 px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 text-sm">
                                <span className="material-symbols-outlined text-[18px] text-amber-700">warning</span>
                                <span>{flash.warning}</span>
                            </div>
                        )}
                        {flash?.error && (
                            <div className="mb-3 flex items-center gap-2.5 px-4 py-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-950 text-sm">
                                <span className="material-symbols-outlined text-[18px] text-rose-700">error</span>
                                <span>{flash.error}</span>
                            </div>
                        )}
                    </div>
                )}

                <div key={currentUrl} className="min-h-screen">
                    {children}
                </div>
            </main>
        </div>
    );
}
