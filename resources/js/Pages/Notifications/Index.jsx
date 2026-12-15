import { useState } from 'react';
import { Head, Link, usePage, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function NotificationsIndex() {
    const { notifications = [], stats = {} } = usePage().props;
    const [filter, setFilter] = useState('all');
    const [categoryFilter, setCategoryFilter] = useState('all');

    const filteredNotifications = notifications.filter((notification) => {
        const matchesStatus =
            filter === 'all' || (filter === 'unread' ? !notification.is_read : notification.is_read);

        let matchesCategory = true;
        const text = `${notification.title || ''} ${notification.message || ''}`.toLowerCase();
        if (categoryFilter === 'verification') {
            matchesCategory = text.includes('verifikasi') || text.includes('ditolak') || text.includes('diterima');
        } else if (categoryFilter === 'match') {
            matchesCategory = text.includes('kecocokan') || text.includes('match') || text.includes('nomor seri');
        } else if (categoryFilter === 'claim') {
            matchesCategory = text.includes('klaim') || text.includes('tebus') || text.includes('serah');
        }
        return matchesStatus && matchesCategory;
    });

    const markAsRead = (id) => {
        router.put(`/notifications/${id}/read`, {}, { preserveScroll: true });
    };

    const markAllAsRead = () => {
        if (confirm('Tandai semua notifikasi sebagai sudah dibaca?')) {
            router.put('/notifications/read-all', {}, { preserveScroll: true });
        }
    };

    const deleteNotification = (id) => {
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

    const unreadCount = notifications.filter((n) => !n.is_read).length;

    return (
        <AuthenticatedLayout>
            <Head title="Notifikasi" />

            <div className="w-full px-6 sm:px-10 lg:px-12 py-8 sm:py-10 space-y-8">
                {/* Editorial Header */}
                <div className="pb-6 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                            Kotak Masuk
                        </p>
                        <h1 className="mt-1.5 text-2xl sm:text-3xl font-semibold text-neutral-950 tracking-[-0.025em]">
                            Notifikasi
                        </h1>
                        <p className="text-sm text-neutral-500 mt-1 tabular-nums">
                            {unreadCount} belum dibaca dari {stats.total ?? notifications.length} total notifikasi.
                        </p>
                    </div>

                    {unreadCount > 0 && (
                        <button
                            type="button"
                            onClick={markAllAsRead}
                            className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors shrink-0"
                        >
                            Tandai Semua Dibaca
                        </button>
                    )}
                </div>

                {/* Status Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200">
                    <div className="flex items-center gap-6">
                        <button
                            type="button"
                            onClick={() => setFilter('all')}
                            className={`pb-3 text-sm font-semibold border-b-2 transition-colors tabular-nums ${
                                filter === 'all'
                                    ? 'border-neutral-950 text-neutral-950'
                                    : 'border-transparent text-neutral-500 hover:text-neutral-900'
                            }`}
                        >
                            Semua ({notifications.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setFilter('unread')}
                            className={`pb-3 text-sm font-semibold border-b-2 transition-colors tabular-nums ${
                                filter === 'unread'
                                    ? 'border-neutral-950 text-neutral-950'
                                    : 'border-transparent text-neutral-500 hover:text-neutral-900'
                            }`}
                        >
                            Belum Dibaca ({unreadCount})
                        </button>
                    </div>

                    <div className="flex items-center gap-1.5 pb-2.5 overflow-x-auto">
                        {[
                            { id: 'all', label: 'Semua' },
                            { id: 'verification', label: 'Verifikasi' },
                            { id: 'match', label: 'Kecocokan AI' },
                            { id: 'claim', label: 'Klaim' },
                        ].map((cat) => (
                            <button
                                key={cat.id}
                                type="button"
                                onClick={() => setCategoryFilter(cat.id)}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                                    categoryFilter === cat.id
                                        ? 'bg-neutral-950 text-white'
                                        : 'bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-950'
                                }`}
                            >
                                {cat.label}
                            </button>
                        ))}
                    </div>
                </div>

                {filteredNotifications.length === 0 ? (
                    <div className="bg-white border border-neutral-200 rounded-xl py-16 px-6 text-center">
                        <h2 className="text-base font-semibold text-neutral-950">Tidak ada notifikasi</h2>
                        <p className="text-sm text-neutral-500 mt-1">
                            {filter === 'unread'
                                ? 'Seluruh notifikasi Anda sudah dibaca.'
                                : 'Pembaruan verifikasi, kecocokan AI, dan klaim akan muncul di sini.'}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {Object.keys(groupedNotifications).map((groupKey) => (
                            <section key={groupKey} className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                                <h2 className="px-5 py-3 bg-[#FAF9F7] text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500 border-b border-neutral-200">
                                    {groupKey}
                                </h2>
                                <div className="divide-y divide-neutral-200">
                                    {groupedNotifications[groupKey].map((notification) => (
                                        <div
                                            key={notification.id}
                                            className={`px-5 py-4 flex items-start justify-between gap-4 transition-colors ${
                                                notification.is_read ? 'bg-white' : 'bg-neutral-50/80'
                                            }`}
                                        >
                                            <div className="flex items-start gap-3 min-w-0 flex-1">
                                                <span
                                                    className={`w-2 h-2 rounded-full mt-2 shrink-0 ${
                                                        notification.is_read ? 'bg-neutral-300' : 'bg-neutral-950'
                                                    }`}
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center gap-2.5 flex-wrap">
                                                        <h3 className={`text-sm font-semibold ${notification.is_read ? 'text-neutral-700' : 'text-neutral-950'}`}>
                                                            {notification.title}
                                                        </h3>
                                                        {!notification.is_read && (
                                                            <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-950 bg-neutral-200/80 px-2 py-0.5 rounded-full">
                                                                Baru
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-sm text-neutral-600 mt-1 leading-relaxed">
                                                        {notification.message}
                                                    </p>
                                                    <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs">
                                                        <span className="text-neutral-400 tabular-nums">
                                                            {formatDate(notification.created_at)}
                                                        </span>
                                                        {notification.link && (
                                                            <Link
                                                                href={notification.link}
                                                                className="font-semibold text-neutral-950 hover:underline underline-offset-4"
                                                            >
                                                                Buka tautan →
                                                            </Link>
                                                        )}
                                                        {!notification.is_read && (
                                                            <button
                                                                type="button"
                                                                onClick={() => markAsRead(notification.id)}
                                                                className="font-medium text-neutral-500 hover:text-neutral-950"
                                                            >
                                                                Tandai dibaca
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => deleteNotification(notification.id)}
                                                className="p-1.5 text-neutral-400 hover:text-rose-700 rounded-full transition-colors shrink-0"
                                                aria-label="Hapus notifikasi"
                                            >
                                                <span className="material-symbols-outlined text-[18px]">close</span>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        ))}
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
