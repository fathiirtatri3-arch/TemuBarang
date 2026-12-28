import { useState, useEffect, useRef } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LuLayoutGrid,
    LuCirclePlus,
    LuFileText,
    LuSearch,
    LuPackage,
    LuGitCompareArrows,
    LuShieldCheck,
    LuClipboardCheck,
    LuUsers,
    LuBell,
    LuUser,
    LuLogOut,
    LuMenu,
    LuX,
    LuMapPin,
    LuChevronRight,
    LuCircleCheck,
    LuTriangleAlert,
    LuCircleAlert,
} from 'react-icons/lu';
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
const SPRING_SNAPPY = { type: 'spring', stiffness: 420, damping: 34, mass: 0.85 };
const EASE_OUT = [0.22, 1, 0.36, 1];

// Durasi & kurva identik antara lebar sidebar dan padding halaman agar bergerak menyatu tanpa patah
const RAIL_TRANSITION = 'duration-[380ms] ease-[cubic-bezier(0.16,1,0.3,1)]';

function isActivePath(currentPath, path) {
    if (EXACT_ONLY.includes(path)) return currentPath === path;
    return currentPath === path || currentPath.startsWith(path + '/');
}

function NavItem({
    href,
    Icon,
    label,
    badge,
    active,
    collapsed,
    hoveredHref,
    onHoverStart,
    onHoverEnd,
    idPrefix,
}) {
    const isHovered = hoveredHref === href;

    return (
        <div
            className="relative"
            onMouseEnter={() => onHoverStart(href)}
            onMouseLeave={onHoverEnd}
        >
            <Link
                href={href}
                className={`group relative flex items-center h-10 rounded-lg text-[13px] overflow-hidden transition-colors ${
                    active
                        ? 'text-white font-semibold'
                        : 'text-brand-100/70 font-medium hover:text-white'
                }`}
            >
                {/* Gliding magnetic hover surface */}
                {isHovered && !active && (
                    <motion.span
                        layoutId={`${idPrefix}-hover`}
                        className="absolute inset-0 rounded-lg bg-white/[0.06]"
                        transition={SPRING_SNAPPY}
                    />
                )}

                {/* Active architectural surface */}
                {active && (
                    <motion.span
                        layoutId={`${idPrefix}-pill`}
                        className="absolute inset-0 rounded-lg bg-white/[0.11] ring-1 ring-inset ring-white/15"
                        transition={SPRING_SNAPPY}
                    />
                )}

                {/* Active saffron bookmark bar */}
                {active && (
                    <motion.span
                        layoutId={`${idPrefix}-bar`}
                        className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-saffron-500"
                        transition={SPRING_SNAPPY}
                    />
                )}

                {/* Fixed-width icon slot (w-[52px] di dalam px-3 = tepat di tengah 76px, tidak pernah lompat!) */}
                <span className="relative w-[52px] h-10 shrink-0 flex items-center justify-center">
                    <motion.span
                        className="flex items-center justify-center"
                        animate={{
                            scale: active ? 1.06 : isHovered ? 1.08 : 1,
                        }}
                        transition={{ type: 'spring', stiffness: 480, damping: 28 }}
                    >
                        <Icon
                            className={`w-[18px] h-[18px] transition-colors ${
                                active
                                    ? 'text-saffron-500'
                                    : 'text-brand-200/80 group-hover:text-white'
                            }`}
                            strokeWidth={active ? 2.2 : 1.85}
                        />
                    </motion.span>

                    {/* Dot notifikasi saat sidebar terlipat */}
                    {badge > 0 && (
                        <span
                            className={`absolute top-2 right-3 w-2 h-2 rounded-full bg-saffron-500 ring-2 ring-brand-900 transition-opacity duration-200 ${
                                collapsed ? 'opacity-100' : 'opacity-0 pointer-events-none'
                            }`}
                        />
                    )}
                </span>

                {/* Label selalu ter-mount dan fade/glide halus (zero unmount pop!) */}
                <span
                    className={`relative flex-1 flex items-center gap-2 pr-3 min-w-0 whitespace-nowrap transition-all ${RAIL_TRANSITION} ${
                        collapsed
                            ? 'opacity-0 -translate-x-2 pointer-events-none'
                            : 'opacity-100 translate-x-0'
                    }`}
                >
                    <span className="flex-1 truncate">{label}</span>

                    {badge > 0 && (
                        <span className="px-1.5 min-w-[20px] text-center py-0.5 text-[10px] font-extrabold rounded-[4px] bg-saffron-500 text-ink-950 tabular-nums shrink-0">
                            {badge > 99 ? '99+' : badge}
                        </span>
                    )}

                    {active && !(badge > 0) && (
                        <LuChevronRight className="w-3.5 h-3.5 text-brand-200/60 shrink-0" />
                    )}
                </span>
            </Link>
        </div>
    );
}

function NavGroup({ title, collapsed, children }) {
    return (
        <div>
            {/* Header grup dengan tinggi tetap agar posisi vertikal item tidak pernah bergeser */}
            <div className="relative h-5 mb-1.5 flex items-center px-3 overflow-hidden">
                <div
                    className={`flex items-center gap-2 w-full whitespace-nowrap transition-all ${RAIL_TRANSITION} ${
                        collapsed ? 'opacity-0 -translate-x-2' : 'opacity-100 translate-x-0'
                    }`}
                >
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-300/60">
                        {title}
                    </p>
                    <span className="flex-1 h-px bg-white/[0.06]" aria-hidden="true" />
                </div>
                <span
                    aria-hidden="true"
                    className={`absolute left-4 right-4 h-px bg-white/10 transition-opacity duration-300 ${
                        collapsed ? 'opacity-100' : 'opacity-0'
                    }`}
                />
            </div>
            <div className="space-y-0.5">{children}</div>
        </div>
    );
}

function Sidebar({
    user,
    roleLabel,
    isAdmin,
    isSuperAdmin,
    unreadCount,
    currentPath,
    collapsed = false,
    onClose,
    idPrefix,
}) {
    const [hoveredHref, setHoveredHref] = useState(null);

    const item = (props) => (
        <NavItem
            {...props}
            idPrefix={idPrefix}
            collapsed={collapsed}
            hoveredHref={hoveredHref}
            onHoverStart={setHoveredHref}
            onHoverEnd={() => setHoveredHref(null)}
            active={isActivePath(currentPath, props.href)}
        />
    );

    return (
        <div className="relative flex flex-col h-full bg-brand-900 text-white border-r border-white/[0.08] overflow-hidden select-none">
            {/* Subtle architectural coordinate-grid watermark */}
            <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.045]"
                xmlns="http://www.w3.org/2000/svg"
            >
                <defs>
                    <pattern id={`${idPrefix}-grid`} width="28" height="28" patternUnits="userSpaceOnUse">
                        <path d="M 28 0 L 0 0 0 28" fill="none" stroke="white" strokeWidth="0.7" />
                    </pattern>
                </defs>
                <rect width="100%" height="100%" fill={`url(#${idPrefix}-grid)`} />
            </svg>

            {/* Top hairline saffron accent */}
            <div className="relative h-[2px] w-full bg-gradient-to-r from-saffron-500 via-saffron-500/40 to-transparent shrink-0" />

            {/* Brand Header — logo selalu terkunci di koordinat X yang sama (px-3 + w-[52px] slot) */}
            <div className="relative flex items-center h-16 px-3 border-b border-white/10 shrink-0 overflow-hidden">
                <Link href="/dashboard" className="flex items-center min-w-0 flex-1">
                    <span className="w-[52px] shrink-0 flex items-center justify-center">
                        <motion.span
                            whileHover={{ rotate: -5, scale: 1.05 }}
                            transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                            className="w-9 h-9 rounded-lg bg-white flex items-center justify-center shrink-0 shadow-sm ring-1 ring-white/20"
                        >
                            <img
                                src="/images/logo_temubarang_bg.png"
                                alt="Logo TemuBarang"
                                className="w-6 h-6 object-contain"
                            />
                        </motion.span>
                    </span>

                    <span
                        className={`min-w-0 leading-tight whitespace-nowrap transition-all ${RAIL_TRANSITION} ${
                            collapsed
                                ? 'opacity-0 -translate-x-2 pointer-events-none'
                                : 'opacity-100 translate-x-0'
                        }`}
                    >
                        <span className="block text-[15px] font-extrabold tracking-tight truncate">
                            TemuBarang
                        </span>
                        <span className="flex items-center gap-1.5 text-[10.5px] font-medium text-brand-200/70 truncate mt-0.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-saffron-500 shrink-0" />
                            <span className="truncate">Kec. Sambikerep</span>
                        </span>
                    </span>
                </Link>

                {/* Mobile Close Button */}
                {onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                        className="lg:hidden p-1.5 rounded-lg text-brand-100/70 hover:bg-white/10 shrink-0"
                        aria-label="Tutup menu"
                    >
                        <LuX className="w-5 h-5" />
                    </button>
                )}
            </div>

            {/* Navigation */}
            <nav
                className="relative flex-1 overflow-y-auto overflow-x-hidden scroll-thin px-3 py-5 space-y-5"
                onMouseLeave={() => setHoveredHref(null)}
            >
                <NavGroup title="Layanan" collapsed={collapsed}>
                    {item({ href: '/dashboard', Icon: LuLayoutGrid, label: 'Dashboard' })}
                    {item({ href: '/reports/create', Icon: LuCirclePlus, label: 'Buat Laporan' })}
                    {item({ href: '/reports', Icon: LuFileText, label: 'Semua Laporan' })}
                    {item({ href: '/search', Icon: LuSearch, label: 'Cari Barang' })}
                    {item({ href: '/barang-temuan', Icon: LuPackage, label: 'Papan Temuan' })}
                    {item({ href: '/matches', Icon: LuGitCompareArrows, label: 'Pencocokan AI' })}
                </NavGroup>

                {isAdmin && (
                    <NavGroup title="Administrasi" collapsed={collapsed}>
                        {item({ href: '/admin', Icon: LuShieldCheck, label: 'Verifikasi Laporan' })}
                        {item({ href: '/admin/claims', Icon: LuClipboardCheck, label: 'Manajemen Klaim' })}
                        {isSuperAdmin && item({ href: '/admin/users', Icon: LuUsers, label: 'Kelola Pengguna' })}
                    </NavGroup>
                )}

                <NavGroup title="Akun" collapsed={collapsed}>
                    {item({ href: '/notifications', Icon: LuBell, label: 'Notifikasi', badge: unreadCount })}
                    {item({ href: '/profile', Icon: LuUser, label: 'Profil Saya' })}
                </NavGroup>
            </nav>

            {/* Footer Identitas — avatar selalu terkunci di koordinat X yang sama, tanpa layout jump */}
            <div className="relative p-3 border-t border-white/10 shrink-0 overflow-hidden">
                <div
                    className={`rounded-xl flex items-center h-[52px] transition-colors duration-300 ${
                        collapsed
                            ? 'bg-transparent border border-transparent'
                            : 'bg-white/[0.05] border border-white/10'
                    }`}
                >
                    <Link
                        href="/profile"
                        className="flex items-center min-w-0 flex-1 h-full rounded-lg hover:bg-white/[0.04] transition-colors"
                        title={`${user?.name || 'Pengguna'} · ${roleLabel}`}
                    >
                        <span className="w-[52px] shrink-0 flex items-center justify-center">
                            <span className="w-9 h-9 rounded-lg bg-saffron-500 text-ink-950 flex items-center justify-center text-sm font-extrabold">
                                {user?.name?.charAt(0)?.toUpperCase() || '?'}
                            </span>
                        </span>

                        <span
                            className={`min-w-0 flex-1 pr-2 whitespace-nowrap transition-all ${RAIL_TRANSITION} ${
                                collapsed
                                    ? 'opacity-0 -translate-x-2 pointer-events-none'
                                    : 'opacity-100 translate-x-0'
                            }`}
                        >
                            <span className="block text-[13px] font-semibold text-white truncate">
                                {user?.name || 'Pengguna'}
                            </span>
                            <span className="block text-[11px] text-brand-200/70 truncate">
                                {roleLabel}
                            </span>
                        </span>
                    </Link>

                    <Link
                        method="post"
                        href="/logout"
                        as="button"
                        title="Keluar dari akun"
                        aria-label="Keluar dari akun"
                        className={`group p-2 mr-1.5 rounded-lg text-brand-200/70 hover:text-white hover:bg-white/10 shrink-0 transition-all ${RAIL_TRANSITION} ${
                            collapsed
                                ? 'opacity-0 -translate-x-2 pointer-events-none'
                                : 'opacity-100 translate-x-0'
                        }`}
                    >
                        <LuLogOut className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                </div>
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
    const [sidebarHovered, setSidebarHovered] = useState(false);
    const leaveTimerRef = useRef(null);

    const collapsed = !sidebarHovered;

    const handleSidebarEnter = () => {
        if (leaveTimerRef.current) {
            clearTimeout(leaveTimerRef.current);
            leaveTimerRef.current = null;
        }
        setSidebarHovered(true);
    };

    const handleSidebarLeave = () => {
        if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
        leaveTimerRef.current = setTimeout(() => {
            setSidebarHovered(false);
        }, 85);
    };

    useEffect(() => {
        return () => {
            if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
        };
    }, []);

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
        window.addEventListener('notifications:updated', fetchUnreadCount);
        return () => {
            active = false;
            clearInterval(interval);
            window.removeEventListener('notifications:updated', fetchUnreadCount);
        };
    }, [currentUrl]);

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
            {/* Desktop Sidebar — auto-expand saat kursor masuk, zero layout jump */}
            <aside
                onMouseEnter={handleSidebarEnter}
                onMouseLeave={handleSidebarLeave}
                className={`hidden lg:block fixed inset-y-0 left-0 z-30 will-change-[width] transition-[width] ${RAIL_TRANSITION} ${
                    collapsed ? 'w-[76px]' : 'w-[256px]'
                }`}
            >
                <Sidebar
                    {...sidebarProps}
                    collapsed={collapsed}
                    idPrefix="d"
                />
            </aside>

            {/* Mobile Sidebar Drawer */}
            <AnimatePresence>
                {mobileMenuOpen && (
                    <>
                        <motion.div
                            key="backdrop"
                            className="lg:hidden fixed inset-0 z-40 bg-ink-950/50 backdrop-blur-[1px]"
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
                            transition={{ type: 'tween', duration: 0.25, ease: EASE_OUT }}
                        >
                            <Sidebar
                                {...sidebarProps}
                                collapsed={false}
                                idPrefix="m"
                                onClose={() => setMobileMenuOpen(false)}
                            />
                        </motion.aside>
                    </>
                )}
            </AnimatePresence>

            {/* Main Content Shell — bergerak serempak frame-per-frame dengan sidebar */}
            <div
                className={`min-h-screen flex flex-col will-change-[padding-left] transition-[padding-left] ${RAIL_TRANSITION} ${
                    collapsed ? 'lg:pl-[76px]' : 'lg:pl-[256px]'
                }`}
            >
                {/* Topbar */}
                <header className="sticky top-0 z-20 h-16 bg-white/85 backdrop-blur-md border-b border-ink-200 px-4 sm:px-8 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(true)}
                            className="lg:hidden p-2 -ml-2 rounded-lg text-ink-700 hover:bg-ink-100"
                            aria-label="Buka menu navigasi"
                        >
                            <LuMenu className="w-5 h-5" />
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

                {/* Flash Messages */}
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
                                <div className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-white border border-ink-200 border-l-[3px] border-l-emerald-600 text-ink-900 text-sm">
                                    <LuCircleCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                                    <span>{flash.success}</span>
                                </div>
                            )}
                            {flash?.warning && (
                                <div className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-white border border-ink-200 border-l-[3px] border-l-saffron-500 text-ink-900 text-sm">
                                    <LuTriangleAlert className="w-4 h-4 text-saffron-600 shrink-0" />
                                    <span>{flash.warning}</span>
                                </div>
                            )}
                            {flash?.error && (
                                <div className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-white border border-ink-200 border-l-[3px] border-l-rose-600 text-ink-900 text-sm">
                                    <LuCircleAlert className="w-4 h-4 text-rose-600 shrink-0" />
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
                    transition={{ duration: 0.35, ease: EASE_OUT }}
                >
                    {children}
                </motion.main>
            </div>
        </div>
    );
}
