const STATUS = {
    pending: { label: 'Menunggu', cls: 'bg-saffron-50 text-saffron-700 ring-saffron-500/30', dot: 'bg-saffron-500' },
    verified: { label: 'Terverifikasi', cls: 'bg-brand-50 text-brand-700 ring-brand-500/25', dot: 'bg-brand-500' },
    matched: { label: 'Serah Terima', cls: 'bg-sky-50 text-sky-800 ring-sky-500/25', dot: 'bg-sky-500' },
    resolved: { label: 'Selesai', cls: 'bg-emerald-50 text-emerald-800 ring-emerald-600/25', dot: 'bg-emerald-600' },
    expired: { label: 'Kedaluwarsa', cls: 'bg-ink-100 text-ink-700 ring-ink-400/30', dot: 'bg-ink-400' },
    rejected: { label: 'Ditolak', cls: 'bg-rose-50 text-rose-800 ring-rose-500/25', dot: 'bg-rose-500' },
};

export function StatusBadge({ status }) {
    const s = STATUS[status] || { label: status, cls: 'bg-ink-100 text-ink-700 ring-ink-400/30', dot: 'bg-ink-400' };
    return (
        <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold ring-1 ring-inset ${s.cls}`}
        >
            <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
            {s.label}
        </span>
    );
}

export function TypeBadge({ type }) {
    const lost = type === 'lost';
    return (
        <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                lost ? 'bg-rose-50 text-rose-700' : 'bg-brand-50 text-brand-700'
            }`}
        >
            {lost ? 'Hilang' : 'Temuan'}
        </span>
    );
}

export default StatusBadge;
