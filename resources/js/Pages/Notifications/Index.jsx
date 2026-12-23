import { useState } from 'react';
import { Head, usePage, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AnimatedNumber from '@/Components/ui/AnimatedNumber';
import { Reveal, Stagger, StaggerItem } from '@/Components/ui/Motion';

function detectCategory(notification) {
    const text = `${notification.title || ''} ${notification.message || ''}`.toLowerCase();
    if (text.includes('kecocokan') || text.includes('match') || text.includes('nomor seri') || text.includes('imei')) {
        return 'match';
    }
    if (text.includes('klaim') || text.includes('tebus') || text.includes('serah')) {
        return 'claim';
    }
    if (text.includes('verifikasi') || text.includes('ditolak') || text.includes('diterima')) {
        return 'verification';
    }
    return 'general';
}

function getCategoryMeta(cat) {
    switch (cat) {
        case 'verification':
            return { icon: 'fact_check', label: 'Verifikasi', tone: 'bg-brand-50 text-brand-700 border-brand-200' };
        case 'match':
            return { icon: 'compare_arrows', label: 'Kecocokan AI', tone: 'bg-saffron-50 text-saffron-700 border-saffron-500/35' };
        case 'claim':
            return { icon: 'assignment_turned_in', label: 'Klaim', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
        default:
            return { icon: 'notifications', label: 'Sistem', tone: 'bg-ink-100 text-ink-600 border-ink-200' };
    }
}

// Hapus emoji dekoratif di awal judul lama dari database agar tipografi tetap rapi
function cleanTitle(title = '') {
    return title.replace(/^[\p{Extended_Pictographic}\u2600-\u27BF\uFE0F\s]+/u, '').trim() || 'Pembaruan Sistem';
}

export default function NotificationsIndex() {
    const { notifications = [], stats = {} } = usePage().props;
    const [statusFilter, setStatusFilter] = useState('all');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [openingId, setOpeningId] = useState(null);

    const enriched = notifications.map((n) => ({
        ...n,
        _cat: detectCategory(n),
    }));

    const unreadCount = enriched.filter((n) => !n.is_read).length;
    const readCount = enriched.length - unreadCount;

    const categoryCounts = {
        all: enriched.length,
        verification: enriched.filter((n) => n._cat === 'verification').length,
        match: enriched.filter((n) => n._cat === 'match').length,
        claim: enriched.filter((n) => n._cat === 'claim').length,
    };

    const filteredNotifications = enriched.filter((n) => {
        const matchesStatus =
            statusFilter === 'all' || (statusFilter === 'unread' ? !n.is_read : n.is_read);
        const matchesCat = categoryFilter === 'all' || n._cat === categoryFilter;
        return matchesStatus && matchesCat;
    });

    // Klik seluruh kotak notifikasi -> otomatis tandai dibaca + buka halaman tujuan
    const handleOpenNotification = async (notification) => {
        if (openingId === notification.id) return;

        if (!notification.link) {
            if (!notification.is_read) {
                router.put(`/notifications/${notification.id}/read`, {}, { preserveScroll: true });
            }
            return;
        }

        setOpeningId(notification.id);
        if (!notification.is_read) {
            try {
                await fetch(`/notifications/${notification.id}/read`, {
                    method: 'PUT',
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                        'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content || '',
                    },
                    credentials: 'include',
                });
            } catch {
                // tetap lanjutkan navigasi meski jaringan lambat
            }
        }
        router.visit(notification.link);
    };

    const markAsRead = (e, id) => {
        e.stopPropagation();
        router.put(`/notifications/${id}/read`, {}, { preserveScroll: true });
    };

    const markAllAsRead = () => {
        if (confirm('Tandai semua notifikasi sebagai sudah dibaca?')) {
            router.put('/notifications/read-all', {}, { preserveScroll: true });
        }
    };

    const deleteNotification = (e, id) => {
        e.stopPropagation();
        if (confirm('Hapus notifikasi ini?')) {
            router.delete(`/notifications/${id}`, { preserveScroll: true });
        }
    };

    const formatDate = (date) => {
        const now = new Date();
        const notifDate = new Date(date);
        const diff = now - notifDate;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (minutes < 1) return 'Baru saja';
        if (minutes < 60) return `${minutes} menit lalu`;
        if (hours < 24) return `${hours} jam lalu`;
        if (days < 7) return `${days} hari lalu`;
        return notifDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const groupedNotifications = filteredNotifications.reduce((groups, notif) => {
        const notifDate = new Date(notif.created_at);
        const today = new Date();
        const yesterday = new Date();
        yesterday.setDate(today.getDate() - 1);

        let key;
        if (notifDate.toDateString() === today.toDateString()) key = 'Hari Ini';
        else if (notifDate.toDateString() === yesterday.toDateString()) key = 'Kemarin';
        else key = notifDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

        if (!groups[key]) groups[key] = [];
        groups[key].push(notif);
        return groups;
    }, {});

    return (
        <AuthenticatedLayout>
            <Head title="Notifikasi" />

            <div className="w-full px-5 sm:px-8 py-6 space-y-6">
                {/* Header Bersih */}
                <Reveal>
                    <header className="pb-5 border-b border-ink-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand-700">
                                Kotak Masuk
                            </p>
                            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-ink-950 tracking-[-0.025em]">
                                Notifikasi
                            </h1>
                            <p className="text-xs sm:text-sm text-ink-500 mt-1">
                                Klik langsung pada notifikasi mana saja untuk membuka detail sekaligus menandainya telah dibaca.
                            </p>
                        </div>

                        {unreadCount > 0 && (
                            <button
                                type="button"
                                onClick={markAllAsRead}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-700 text-white text-xs font-semibold hover:bg-brand-800 transition-colors shrink-0 self-start sm:self-auto"
                            >
                                <span className="material-symbols-outlined text-[16px]">done_all</span>
                                Tandai Semua Dibaca
                            </button>
                        )}
                    </header>
                </Reveal>

                {/* Split Layout: Daftar Notifikasi (8 Kolom) + Ringkasan & Filter (4 Kolom) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Feed Notifikasi */}
                    <div className="lg:col-span-8 space-y-5">
                        {/* Tab Status */}
                        <div className="flex items-center justify-between gap-4 border-b border-ink-200">
                            <div className="flex items-center gap-6">
                                {[
                                    { id: 'all', label: `Semua (${enriched.length})` },
                                    { id: 'unread', label: `Belum Dibaca (${unreadCount})` },
                                    { id: 'read', label: `Sudah Dibaca (${readCount})` },
                                ].map((tab) => (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setStatusFilter(tab.id)}
                                        className={`pb-3 text-xs sm:text-[13px] font-semibold border-b-2 transition-colors tabular-nums ${
                                            statusFilter === tab.id
                                                ? 'border-brand-700 text-brand-800'
                                                : 'border-transparent text-ink-500 hover:text-ink-900'
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {filteredNotifications.length === 0 ? (
                            <Reveal>
                                <div className="panel py-14 px-6 text-center">
                                    <div className="w-11 h-11 mx-auto rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
                                        <span className="material-symbols-outlined text-[22px]">notifications_none</span>
                                    </div>
                                    <h2 className="mt-3 text-sm font-bold text-ink-950">Tidak ada notifikasi</h2>
                                    <p className="mt-1 text-xs text-ink-500 max-w-sm mx-auto">
                                        {statusFilter === 'unread'
                                            ? 'Seluruh notifikasi Anda sudah dibaca.'
                                            : 'Pembaruan verifikasi, kecocokan AI, dan klaim akan muncul di sini.'}
                                    </p>
                                </div>
                            </Reveal>
                        ) : (
                            <div className="space-y-5">
                                {Object.keys(groupedNotifications).map((groupKey) => (
                                    <section key={groupKey} className="panel overflow-hidden">
                                        <div className="px-5 py-2.5 bg-ink-50 border-b border-ink-200 flex items-center justify-between">
                                            <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-500">
                                                {groupKey}
                                            </h2>
                                            <span className="text-[11px] text-ink-400 tabular-nums">
                                                {groupedNotifications[groupKey].length} pesan
                                            </span>
                                        </div>

                                        <Stagger className="divide-y divide-ink-200" step={0.04}>
                                            {groupedNotifications[groupKey].map((notification) => {
                                                const meta = getCategoryMeta(notification._cat);
                                                const isUnread = !notification.is_read;
                                                const isOpening = openingId === notification.id;

                                                return (
                                                    <StaggerItem key={notification.id}>
                                                        <div
                                                            role="button"
                                                            tabIndex={0}
                                                            onClick={() => handleOpenNotification(notification)}
                                                            onKeyDown={(e) => {
                                                                if (e.key === 'Enter' || e.key === ' ') {
                                                                    e.preventDefault();
                                                                    handleOpenNotification(notification);
                                                                }
                                                            }}
                                                            className={`group relative px-5 py-4 flex items-start gap-3.5 cursor-pointer transition-colors border-l-[3px] ${
                                                                isUnread
                                                                    ? 'border-l-brand-600 bg-brand-50/35 hover:bg-brand-50/70'
                                                                    : 'border-l-transparent bg-white hover:bg-ink-50/70'
                                                            } ${isOpening ? 'opacity-70' : ''}`}
                                                        >
                                                            {/* Ikon Kategori */}
                                                            <div
                                                                className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${meta.tone}`}
                                                            >
                                                                <span className="material-symbols-outlined text-[18px]">
                                                                    {meta.icon}
                                                                </span>
                                                            </div>

                                                            {/* Isi Notifikasi */}
                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex items-center gap-2 flex-wrap">
                                                                    <h3
                                                                        className={`text-sm leading-snug ${
                                                                            isUnread
                                                                                ? 'font-bold text-ink-950'
                                                                                : 'font-semibold text-ink-700'
                                                                        }`}
                                                                    >
                                                                        {cleanTitle(notification.title)}
                                                                    </h3>
                                                                    {isUnread && (
                                                                        <span className="px-1.5 py-0.5 rounded bg-saffron-500 text-ink-950 text-[10px] font-extrabold uppercase tracking-wider">
                                                                            Baru
                                                                        </span>
                                                                    )}
                                                                    <span className="text-[11px] text-ink-400">
                                                                        · {meta.label}
                                                                    </span>
                                                                </div>

                                                                <p className="text-xs sm:text-[13px] text-ink-600 mt-1 leading-relaxed">
                                                                    {notification.message}
                                                                </p>

                                                                <div className="mt-2.5 flex flex-wrap items-center gap-4 text-[11px]">
                                                                    <span className="text-ink-400 tabular-nums">
                                                                        {formatDate(notification.created_at)}
                                                                    </span>
                                                                    {notification.link && (
                                                                        <span className="font-semibold text-brand-700 group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-0.5">
                                                                            {isOpening ? 'Membuka...' : 'Klik untuk melihat detail →'}
                                                                        </span>
                                                                    )}
                                                                    {isUnread && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={(e) => markAsRead(e, notification.id)}
                                                                            className="font-medium text-ink-500 hover:text-ink-950 underline underline-offset-2"
                                                                        >
                                                                            Tandai dibaca saja
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {/* Tombol Hapus */}
                                                            <button
                                                                type="button"
                                                                onClick={(e) => deleteNotification(e, notification.id)}
                                                                className="p-1.5 rounded-lg text-ink-400 hover:text-rose-700 hover:bg-rose-50 transition-colors shrink-0"
                                                                aria-label="Hapus notifikasi"
                                                                title="Hapus notifikasi"
                                                            >
                                                                <span className="material-symbols-outlined text-[18px]">close</span>
                                                            </button>
                                                        </div>
                                                    </StaggerItem>
                                                );
                                            })}
                                        </Stagger>
                                    </section>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Kolom Kanan: Ringkasan & Filter Kategori */}
                    <aside className="lg:col-span-4 space-y-5">
                        <Reveal delay={0.08}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <span className="text-xs font-bold uppercase tracking-wider text-ink-500">
                                        Ringkasan
                                    </span>
                                </div>
                                <div className="grid grid-cols-2 divide-x divide-ink-200">
                                    <div className="p-4">
                                        <div className="text-[11px] font-semibold text-ink-500">Belum Dibaca</div>
                                        <div className="mt-1 text-2xl font-extrabold text-brand-700 tabular-nums">
                                            <AnimatedNumber value={unreadCount} />
                                        </div>
                                    </div>
                                    <div className="p-4">
                                        <div className="text-[11px] font-semibold text-ink-500">Total Pesan</div>
                                        <div className="mt-1 text-2xl font-extrabold text-ink-950 tabular-nums">
                                            <AnimatedNumber value={stats.total ?? enriched.length} />
                                        </div>
                                    </div>
                                </div>
                            </section>
                        </Reveal>

                        <Reveal delay={0.12}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <span className="text-xs font-bold uppercase tracking-wider text-ink-500">
                                        Filter Kategori
                                    </span>
                                </div>
                                <div className="p-2 space-y-1">
                                    {[
                                        { id: 'all', icon: 'apps', label: 'Semua Kategori' },
                                        { id: 'verification', icon: 'fact_check', label: 'Verifikasi Laporan' },
                                        { id: 'match', icon: 'compare_arrows', label: 'Kecocokan AI' },
                                        { id: 'claim', icon: 'assignment_turned_in', label: 'Klaim & Serah Terima' },
                                    ].map((cat) => {
                                        const active = categoryFilter === cat.id;
                                        return (
                                            <button
                                                key={cat.id}
                                                type="button"
                                                onClick={() => setCategoryFilter(cat.id)}
                                                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                                                    active
                                                        ? 'bg-brand-50 text-brand-800 border border-brand-200'
                                                        : 'text-ink-600 hover:bg-ink-50 border border-transparent'
                                                }`}
                                            >
                                                <span className="flex items-center gap-2.5">
                                                    <span className="material-symbols-outlined text-[18px]">{cat.icon}</span>
                                                    <span>{cat.label}</span>
                                                </span>
                                                <span className="text-[11px] font-bold tabular-nums text-ink-400">
                                                    {categoryCounts[cat.id]}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </section>
                        </Reveal>
                    </aside>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
