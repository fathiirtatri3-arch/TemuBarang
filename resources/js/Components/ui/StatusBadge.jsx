import {
    LuClock3,
    LuShieldCheck,
    LuArrowLeftRight,
    LuCircleCheck,
    LuHistory,
    LuCircleX,
    LuCircleDot,
} from 'react-icons/lu';

const STATUS = {
    pending: { label: 'Menunggu', Icon: LuClock3, iconCls: 'text-saffron-600' },
    verified: { label: 'Terverifikasi', Icon: LuShieldCheck, iconCls: 'text-brand-700' },
    matched: { label: 'Serah Terima', Icon: LuArrowLeftRight, iconCls: 'text-sky-700' },
    resolved: { label: 'Selesai', Icon: LuCircleCheck, iconCls: 'text-emerald-700' },
    expired: { label: 'Kedaluwarsa', Icon: LuHistory, iconCls: 'text-ink-500' },
    rejected: { label: 'Ditolak', Icon: LuCircleX, iconCls: 'text-rose-600' },
};

export function StatusBadge({ status }) {
    const s = STATUS[status] || { label: status, Icon: LuCircleDot, iconCls: 'text-ink-500' };
    const Icon = s.Icon;
    return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-canvas/80 border border-ink-200/90 text-[11px] font-semibold text-ink-800 tracking-tight whitespace-nowrap">
            <Icon className={`w-3.5 h-3.5 shrink-0 ${s.iconCls}`} strokeWidth={2.2} />
            <span>{s.label}</span>
        </span>
    );
}

export function TypeBadge({ type }) {
    const lost = type === 'lost';
    return (
        <span
            className={`inline-flex items-center px-2 py-0.5 rounded-[4px] bg-white border border-ink-200/90 border-l-[3px] text-[10.5px] font-bold uppercase tracking-[0.07em] text-ink-900 whitespace-nowrap ${
                lost ? 'border-l-rose-600' : 'border-l-brand-700'
            }`}
        >
            {lost ? 'Hilang' : 'Temuan'}
        </span>
    );
}

export default StatusBadge;
