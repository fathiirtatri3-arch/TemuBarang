import { useState, useEffect } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { motion, AnimatePresence } from 'framer-motion';
import { LuBell, LuMapPin, LuShieldCheck } from 'react-icons/lu';
import { recordNavigation } from '@/hooks/useSmartBack';

const ROUTE_TITLES = [
    { match: '/dashboard', label: 'Dashboard' },
    { match: '/reports/create', label: 'Buat Laporan' },
    { match: '/reports', label: 'Laporan' },
    { match: '/search', label: 'Cari Barang' },
    { match: '/barang-temuan', label: 'Papan Temuan' },
    { match: '/matches', label: 'Pencocokan AI' },
    { match: '/notifications', label: 'Notifikasi' },
    { match: '/profile', label: 'Profil Saya' },
    { match: '/admin/claims', label: 'Manajemen Klaim' },
    { match: '/admin/users', label: 'Kelola Pengguna' },
    { match: '/admin/reports', label: 'Tindak Lanjut' },
    { match: '/admin', label: 'Verifikasi Laporan' },
];

const EXACT_ONLY = ['/admin', '/reports', '/notifications'];

function isActivePath(currentPath, path) {
    if (EXACT_ONLY.includes(path)) return currentPath === path;
    return currentPath === path || currentPath.startsWith(path + '/');
}

function NavItem({ href, icon, label, badge, active, idPrefix }) {
    return (
        <Link
            href={href}
            className={`relative flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition-colors ${
                active ? 'text-white font-semibold' : 'text-brand-100/70 font-medium hover:text-white hover:bg-white/5'
            }`}
        >
            {active && (
                <motion.span
                    layoutId={`${idPrefix}-pill`}
                    className="absolute inset-0 rounded-lg bg-white/10 ring-1 ring-inset ring-white/10"
                    transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                />
            )}
            {active && (
                <motion.span
                    layoutId={`${idPrefix}-bar`}
                    className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-saffron-500"
                    transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                />
            )}
            <span className="relative material-symbols-outlined text-[19px] shrink-0">{icon}</span>
            <span className="relative flex-1 truncate">{label}</span>
            {badge > 0 && (
                <span className="relative px-1.5 min-w-[20px] text-center py-0.5 text-[10px] font-bold rounded-full bg-saffron-500 text-ink-950 tabular-nums">
                    {badge > 99 ? '99+' : badge}
                </span>
            )}
        </Link>
    );
}

function NavGroup({ title, children }) {
    return (
        <div>
            <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-300/60">{title}</p>
            <div className="space-y-0.5">{children}</div>
        </div>
    );
}

function Sidebar({ user, roleLabel, isAdmin, isSuperAdmin, unreadCount, currentPath, onClose, idPrefix }) {
    const item = (props) => <NavItem {...props} idPrefix={idPrefix} active={isActivePath(currentPath, props.href)} />;

    return (
        <div className="flex flex-col h-full bg-brand-900 text-white">
            {/* Brand */}
            <div className="flex items-center justify-between px-4 h-16 border-b border-white/10">
                <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-lg bg-white flex items-center justify-center shrink-0">
                        <img src="/images/logo_temubarang_bg.png" alt="Logo TemuBarang" className="w-6 h-6 object-contain" />
                    </span>
                    <span className="min-w-0 leading-tight">
                        <span className="block text-[15px] font-extrabold tracking-tight truncate">TemuBarang</span>
                        <span className="block text-[10.5px] font-medium text-brand-200/70 truncate">Kec. Sambikerep</span>
                    </span>
                </Link>
                {onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                        className="lg:hidden p-1.5 rounded-lg text-brand-100/70 hover:bg-white/10"
                        aria-label="Tutup menu"
                    >
                        <span className="material-symbols-outlined text-[20px]">close</span>
                    </button>
                )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto scroll-thin px-3 py-5 space-y-6">
                <NavGroup title="Layanan">
                    {item({ href: '/dashboard', icon: 'space_dashboard', label: 'Dashboard' })}
                    {item({ href: '/reports/create', icon: 'add_circle', label: 'Buat Laporan' })}
                    {item({ href: '/reports', icon: 'description', label: 'Semua Laporan' })}
                    {item({ href: '/search', icon: 'search', label: 'Cari Barang' })}
                    {item({ href: '/barang-temuan', icon: 'inventory_2', label: 'Papan Temuan' })}
                    {item({ href: '/matches', icon: 'compare_arrows', label: 'Pencocokan AI' })}
                </NavGroup>

                {isAdmin && (
                    <NavGroup title="Administrasi">
                        {item({ href: '/admin', icon: 'fact_check', label: 'Verifikasi Laporan' })}
                        {item({ href: '/admin/claims', icon: 'assignment_turned_in', label: 'Manajemen Klaim' })}
                        {isSuperAdmin && item({ href: '/admin/users', icon: 'manage_accounts', label: 'Kelola Pengguna' })}
                    </NavGroup>
                )}

                <NavGroup title="Akun">
                    {item({ href: '/notifications', icon: 'notifications', label: 'Notifikasi', badge: unreadCount })}
                    {item({ href: '/profile', icon: 'person', label: 'Profil Saya' })}
                </NavGroup>
            </nav>

            {/* User */}
            <div className="p-3 border-t border-white/10">
                <Link
                    href="/profile"
                    className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-white/5 transition-colors"
                >
                    <div className="w-9 h-9 rounded-full bg-saffron-500 text-ink-950 flex items-center justify-center text-sm font-extrabold shrink-0">
                        {user?.name?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-semibold truncate">{user?.name || 'Pengguna'}</div>
                        <div className="text-[11px] text-brand-200/70 truncate">{roleLabel}</div>
                    </div>
                </Link>
                <Link
                    method="post"
                    href="/logout"
                    as="button"
                    className="mt-1 w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-brand-100/70 hover:bg-white/5 hover:text-white transition-colors"
                >
                    <span className="material-symbols-outlined text-[18px]">logout</span>
                    <span>Keluar</span>
                </Link>
            </div>
        </div>
    );
}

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
        recordNavigation(currentUrl);
    }, [currentUrl]);

    const currentPath = currentUrl.split('?')[0];
    const currentSection =
        ROUTE_TITLES.find((r) => currentPath === r.match || currentPath.startsWith(r.match + '/'))?.label || 'Beranda';

    const roleLabel = isSuperAdmin
        ? 'Admin Kecamatan'
        : isAdmin
            ? (user?.region_name ? `Admin ${user.region_name}` : 'Admin Kelurahan')
            : 'Warga Sambikerep';

    const sidebarProps = { user, roleLabel, isAdmin, isSuperAdmin, unreadCount, currentPath };
    const hasFlash = flash?.success || flash?.error || flash?.warning;

    return (
        <div className="min-h-screen bg-canvas text-ink-950 antialiased">
            {/* Sidebar desktop */}
            <aside className="hidden lg:block fixed inset-y-0 left-0 z-30 w-64">
                <Sidebar {...sidebarProps} idPrefix="d" />
            </aside>

            {/* Sidebar mobile */}
            <AnimatePresence>
                {mobileMenuOpen && (
                    <>
                        <motion.div
                            key="backdrop"
                            className="lg:hidden fixed inset-0 z-40 bg-ink-950/50"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setMobileMenuOpen(false)}
                        />
                        <motion.aside
                            key="drawer"
                            className="lg:hidden fixed inset-y-0 left-0 z-50 w-72"
                            initial={{ x: '-100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '-100%' }}
                            transition={{ type: 'tween', duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                        >
                            <Sidebar {...sidebarProps} idPrefix="m" onClose={() => setMobileMenuOpen(false)} />
                        </motion.aside>
                    </>
                )}
            </AnimatePresence>

            <div className="lg:pl-64 min-h-screen flex flex-col">
                {/* Topbar */}
                <header className="sticky top-0 z-20 h-16 bg-white/85 backdrop-blur-md border-b border-ink-200 px-4 sm:px-8 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(true)}
                            className="lg:hidden p-2 -ml-2 rounded-lg text-ink-700 hover:bg-ink-100"
                            aria-label="Buka menu navigasi"
                        >
                            <span className="material-symbols-outlined text-[22px]">menu</span>
                        </button>
                        <nav className="flex items-center gap-2 text-sm min-w-0" aria-label="Breadcrumb">
                            <span className="hidden sm:inline text-ink-500">Sambikerep</span>
                            <span className="hidden sm:inline text-ink-300">/</span>
                            <span className="font-semibold text-ink-950 truncate">{currentSection}</span>
                        </nav>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                        <div className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-ink-500">
                            {isAdmin ? (
                                <LuShieldCheck className="w-3.5 h-3.5 text-brand-700" strokeWidth={2.1} />
                            ) : (
                                <LuMapPin className="w-3.5 h-3.5 text-brand-700" strokeWidth={2.1} />
                            )}
                            <span>{roleLabel}</span>
                        </div>
                        <span className="hidden sm:block h-4 w-px bg-ink-200" aria-hidden="true" />
                        <Link
                            href="/notifications"
                            className="relative inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-ink-600 hover:text-ink-950 hover:bg-ink-100/80 transition-colors"
                            aria-label="Notifikasi"
                        >
                            <LuBell className="w-[18px] h-[18px]" strokeWidth={2} />
                            {unreadCount > 0 && (
                                <span className="text-[11px] font-bold text-ink-900 tabular-nums">
                                    {unreadCount > 99 ? '99+' : unreadCount}
                                </span>
                            )}
                            {unreadCount > 0 && (
                                <span className="w-1.5 h-1.5 rounded-full bg-saffron-500" />
                            )}
                        </Link>
                    </div>
                </header>

                {/* Flash */}
                <AnimatePresence>
                    {hasFlash && (
                        <motion.div
                            key={`${flash?.success}${flash?.warning}${flash?.error}`}
                            className="px-4 sm:px-8 pt-5 space-y-2"
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                        >
                            {flash?.success && (
                                <div className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
                                    <span className="material-symbols-outlined text-[19px] text-emerald-700">check_circle</span>
                                    <span>{flash.success}</span>
                                </div>
                            )}
                            {flash?.warning && (
                                <div className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-saffron-50 border border-saffron-500/30 text-saffron-700 text-sm">
                                    <span className="material-symbols-outlined text-[19px]">warning</span>
                                    <span>{flash.warning}</span>
                                </div>
                            )}
                            {flash?.error && (
                                <div className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-sm">
                                    <span className="material-symbols-outlined text-[19px] text-rose-700">error</span>
                                    <span>{flash.error}</span>
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Konten dengan transisi halus antarhalaman */}
                <motion.main
                    key={currentUrl}
                    className="flex-1"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                >
                    {children}
                </motion.main>
            </div>
        </div>
    );
}
