import { useState } from 'react';
import { Head, Link, usePage, router, useForm } from '@inertiajs/react';
import {
    LuArrowLeft,
    LuClock3,
    LuShieldAlert,
    LuFileCheck2,
    LuUpload,
    LuInfo,
    LuSave,
} from 'react-icons/lu';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Reveal } from '@/Components/ui/Motion';
import useSmartBack from '@/hooks/useSmartBack';

export default function ReportFollowup() {
    const {
        report,
        followups = [],
        actionOptions = [],
        recommendedAction = null,
        daysRemaining = null,
        isExpired = false,
        minimumWitnesses = 1,
        activeClaims = 0,
    } = usePage().props;
    const { backUrl, backLabel } = useSmartBack(`/reports/${report.id}`, 'Detail Laporan');

    const form = useForm({
        action: recommendedAction || 'donated',
        document_no: '',
        recipient_name: '',
        recipient_org: '',
        recipient_contact: '',
        recipient_id_number: '',
        witness_name: '',
        witness_name_2: '',
        witness_phone: '',
        note: '',
        photo: null,
    });
    const { post, processing, errors } = form;
    const [preview, setPreview] = useState(null);

    const selectedAction = actionOptions.find((a) => a.value === form.data.action);
    const needsRecipient = selectedAction ? selectedAction.needs_recipient : true;

    const formatDate = (date) =>
        new Date(date).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });

    const handleSubmit = (e) => {
        e.preventDefault();
        post(`/admin/reports/${report.id}/followup`, {
            preserveScroll: true,
            onSuccess: (page) => {
                const f = page.props.flash || {};
                if (f.error) return;
                setPreview(null);
                router.reload({ only: ['followups'] });
            },
        });
    };

    const onFileChange = (e) => {
        const file = e.target.files?.[0] || null;
        setPreview(file ? URL.createObjectURL(file) : null);
        form.setData('photo', file);
    };

    return (
        <AuthenticatedLayout>
            <Head title="Berita Acara Tindak Lanjut" />

            <div className="w-full px-5 sm:px-8 py-7 space-y-6">
                {/* Editorial Header */}
                <Reveal>
                    <header className="pb-6 border-b border-ink-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                        <div>
                            <Link
                                href={backUrl}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 hover:text-brand-800 mb-2"
                            >
                                <LuArrowLeft className="w-3.5 h-3.5" />
                                <span>Kembali ke {backLabel}</span>
                            </Link>
                            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">
                                Administrasi Pelepasan · REG #{report.id}
                            </p>
                            <h1 className="mt-1 text-2xl sm:text-[30px] font-extrabold text-ink-950 tracking-[-0.025em] leading-tight">
                                Berita Acara Tindak Lanjut
                            </h1>
                            <p className="text-[13.5px] text-ink-500 mt-1">
                                {report.item_name} · {report.category} · {report.region?.name || 'Kec. Sambikerep'}
                            </p>
                        </div>
                    </header>
                </Reveal>

                {/* Active Claims Blocker */}
                {activeClaims > 0 && (
                    <Reveal delay={0.04}>
                        <div className="panel border-l-[3px] border-l-rose-600 px-5 py-4 flex items-start gap-3">
                            <LuShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                            <div className="text-xs">
                                <p className="font-bold text-ink-950">
                                    Ada {activeClaims} klaim aktif pada barang ini
                                </p>
                                <p className="text-ink-600 mt-0.5 leading-relaxed">
                                    Selesaikan seluruh klaim yang masih berjalan terlebih dahulu sebelum melepas barang.
                                </p>
                            </div>
                        </div>
                    </Reveal>
                )}

                {/* 8 / 4 Split: Formal Followup Form + Status & History Sidebar */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                    <form onSubmit={handleSubmit} className="xl:col-span-8 space-y-6">
                        {/* 01 Jenis Tindak Lanjut */}
                        <Reveal delay={0.06}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <div className="flex items-center gap-2.5">
                                        <span className="text-xs font-mono font-bold text-brand-700">01</span>
                                        <h2 className="text-sm font-bold text-ink-950">Jenis Tindak Lanjut</h2>
                                    </div>
                                </div>
                                <div className="p-5 sm:p-6">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {actionOptions.map((opt) => {
                                            const active = form.data.action === opt.value;
                                            const isRecommended = opt.value === recommendedAction;
                                            return (
                                                <label
                                                    key={opt.value}
                                                    className={`cursor-pointer rounded-lg border p-4 transition-colors ${
                                                        active
                                                            ? 'border-brand-700 bg-brand-50/40 ring-1 ring-brand-700'
                                                            : 'border-ink-200 bg-white hover:border-ink-400'
                                                    }`}
                                                >
                                                    <div className="flex items-start gap-2.5">
                                                        <input
                                                            type="radio"
                                                            name="action"
                                                            value={opt.value}
                                                            checked={active}
                                                            onChange={(e) => form.setData('action', e.target.value)}
                                                            className="mt-1 text-brand-700 focus:ring-brand-700"
                                                        />
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <span className="text-sm font-bold text-ink-950">
                                                                    {opt.label}
                                                                </span>
                                                                {isRecommended && (
                                                                    <span className="px-1.5 py-0.5 rounded-[3px] bg-white border border-ink-200 border-l-2 border-l-emerald-600 text-[10px] font-bold uppercase text-ink-800">
                                                                        Disarankan
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-xs text-ink-500 mt-1 leading-relaxed">
                                                                {opt.hint}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </label>
                                            );
                                        })}
                                    </div>
                                    {errors.action && <p className="text-xs text-rose-600 mt-2">{errors.action}</p>}
                                </div>
                            </section>
                        </Reveal>

                        {/* 02 Penerima & Saksi */}
                        <Reveal delay={0.1}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <div className="flex items-center gap-2.5">
                                        <span className="text-xs font-mono font-bold text-brand-700">02</span>
                                        <h2 className="text-sm font-bold text-ink-950">Penerima &amp; Saksi Pelepasan</h2>
                                    </div>
                                </div>
                                <div className="p-5 sm:p-6 space-y-5">
                                    {needsRecipient && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600 mb-1.5">
                                                    Nama Penerima <span className="text-rose-600">*</span>
                                                </label>
                                                <input
                                                    type="text"
                                                    value={form.data.recipient_name}
                                                    onChange={(e) => form.setData('recipient_name', e.target.value)}
                                                    className="w-full px-3.5 py-2.5 border border-ink-200 rounded-lg text-sm bg-canvas/40 focus:bg-white focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                                                    placeholder="Nama orang / lembaga penerima"
                                                />
                                                {errors.recipient_name && <p className="text-xs text-rose-600 mt-1">{errors.recipient_name}</p>}
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600 mb-1.5">
                                                    Instansi / Lembaga <span className="text-rose-600">*</span>
                                                </label>
                                                <input
                                                    type="text"
                                                    value={form.data.recipient_org}
                                                    onChange={(e) => form.setData('recipient_org', e.target.value)}
                                                    className="w-full px-3.5 py-2.5 border border-ink-200 rounded-lg text-sm bg-canvas/40 focus:bg-white focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                                                    placeholder="Bank penerbit, sekolah, panti, instansi"
                                                />
                                                {errors.recipient_org && <p className="text-xs text-rose-600 mt-1">{errors.recipient_org}</p>}
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600 mb-1.5">
                                                    Kontak Penerima
                                                </label>
                                                <input
                                                    type="text"
                                                    value={form.data.recipient_contact}
                                                    onChange={(e) => form.setData('recipient_contact', e.target.value)}
                                                    className="w-full px-3.5 py-2.5 border border-ink-200 rounded-lg text-sm bg-canvas/40 focus:bg-white focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                                                    placeholder="Nomor HP / telepon (opsional)"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600 mb-1.5">
                                                    Nomor Identitas Penerima
                                                </label>
                                                <input
                                                    type="text"
                                                    value={form.data.recipient_id_number}
                                                    onChange={(e) => form.setData('recipient_id_number', e.target.value)}
                                                    className="w-full px-3.5 py-2.5 border border-ink-200 rounded-lg text-sm bg-canvas/40 focus:bg-white focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                                                    placeholder="Opsional"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-ink-100">
                                        <div>
                                            <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600 mb-1.5">
                                                Nama Saksi {minimumWitnesses >= 1 && <span className="text-rose-600">*</span>}
                                            </label>
                                            <input
                                                type="text"
                                                value={form.data.witness_name}
                                                onChange={(e) => form.setData('witness_name', e.target.value)}
                                                className="w-full px-3.5 py-2.5 border border-ink-200 rounded-lg text-sm bg-canvas/40 focus:bg-white focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                                                placeholder="Nama saksi utama"
                                            />
                                            {errors.witness_name && <p className="text-xs text-rose-600 mt-1">{errors.witness_name}</p>}
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600 mb-1.5">
                                                Saksi Kedua {minimumWitnesses >= 2 && <span className="text-rose-600">*</span>}
                                            </label>
                                            <input
                                                type="text"
                                                value={form.data.witness_name_2}
                                                onChange={(e) => form.setData('witness_name_2', e.target.value)}
                                                className="w-full px-3.5 py-2.5 border border-ink-200 rounded-lg text-sm bg-canvas/40 focus:bg-white focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                                                placeholder="Opsional"
                                            />
                                            {errors.witness_name_2 && <p className="text-xs text-rose-600 mt-1">{errors.witness_name_2}</p>}
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600 mb-1.5">
                                                No. HP Saksi
                                            </label>
                                            <input
                                                type="text"
                                                value={form.data.witness_phone}
                                                onChange={(e) => form.setData('witness_phone', e.target.value)}
                                                className="w-full px-3.5 py-2.5 border border-ink-200 rounded-lg text-sm bg-canvas/40 focus:bg-white focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                                                placeholder="Opsional"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </section>
                        </Reveal>

                        {/* 03 Dokumen & Bukti Foto */}
                        <Reveal delay={0.14}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <div className="flex items-center gap-2.5">
                                        <span className="text-xs font-mono font-bold text-brand-700">03</span>
                                        <h2 className="text-sm font-bold text-ink-950">Nomor Berita Acara &amp; Dokumentasi</h2>
                                    </div>
                                </div>
                                <div className="p-5 sm:p-6 space-y-4">
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600 mb-1.5">
                                                Nomor Berita Acara
                                            </label>
                                            <input
                                                type="text"
                                                value={form.data.document_no}
                                                onChange={(e) => form.setData('document_no', e.target.value)}
                                                className="w-full px-3.5 py-2.5 border border-ink-200 rounded-lg text-sm bg-canvas/40 focus:bg-white focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                                                placeholder="Opsional"
                                            />
                                        </div>
                                        <div className="sm:col-span-2">
                                            <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600 mb-1.5">
                                                Keterangan Kronologi <span className="text-rose-600">*</span>
                                            </label>
                                            <textarea
                                                rows={3}
                                                value={form.data.note}
                                                onChange={(e) => form.setData('note', e.target.value)}
                                                className="w-full px-3.5 py-2.5 border border-ink-200 rounded-lg text-sm bg-canvas/40 focus:bg-white focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                                                placeholder="Jelaskan kronologi, kondisi fisik barang, dan dasar tindak lanjut."
                                            />
                                            {errors.note && <p className="text-xs text-rose-600 mt-1">{errors.note}</p>}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600 mb-1.5">
                                            Bukti Foto Pelepasan
                                        </label>
                                        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-ink-200 bg-canvas/50 hover:bg-canvas cursor-pointer text-xs font-semibold text-ink-800 transition-colors">
                                            <LuUpload className="w-3.5 h-3.5 text-brand-700" />
                                            <span>Pilih Foto Bukti</span>
                                            <input type="file" accept="image/*" onChange={onFileChange} className="hidden" />
                                        </label>
                                        {preview && (
                                            <img
                                                src={preview}
                                                alt="Pratinjau bukti"
                                                className="mt-3 w-40 h-40 object-cover rounded-lg border border-ink-200"
                                            />
                                        )}
                                    </div>

                                    <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-canvas/80 border border-ink-200 text-xs text-ink-600 leading-relaxed">
                                        <LuInfo className="w-4 h-4 text-brand-700 shrink-0 mt-0.5" />
                                        <p>
                                            Setelah berita acara disimpan, barang dinyatakan dilepas dan data sensitif (foto asli, nomor seri/IMEI, ciri rahasia) otomatis dihapus dari sistem.
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2.5 pt-2">
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-800 text-white rounded-lg font-semibold text-xs hover:bg-brand-900 transition disabled:opacity-50"
                                        >
                                            <LuSave className="w-4 h-4" />
                                            <span>{processing ? 'Menyimpan...' : 'Simpan Berita Acara & Lepaskan Barang'}</span>
                                        </button>
                                        <Link
                                            href={`/reports/${report.id}`}
                                            className="px-4 py-2.5 border border-ink-200 bg-white text-ink-700 rounded-lg font-semibold text-xs hover:bg-canvas transition"
                                        >
                                            Batal
                                        </Link>
                                    </div>
                                </div>
                            </section>
                        </Reveal>
                    </form>

                    {/* Right 4 Columns: Claim Window Status + Followup History */}
                    <aside className="xl:col-span-4 xl:sticky xl:top-20 space-y-5">
                        <Reveal delay={0.08}>
                            <section
                                className={`panel p-5 border-l-[3px] ${
                                    isExpired ? 'border-l-saffron-500' : 'border-l-brand-700'
                                }`}
                            >
                                <div className="flex items-start gap-3">
                                    <LuClock3
                                        className={`w-5 h-5 shrink-0 mt-0.5 ${
                                            isExpired ? 'text-saffron-600' : 'text-brand-700'
                                        }`}
                                    />
                                    <div className="text-xs leading-relaxed">
                                        <p className="font-bold text-ink-950">
                                            {isExpired
                                                ? 'Masa klaim berakhir — siap ditindaklanjuti'
                                                : 'Masa klaim masih aktif'}
                                        </p>
                                        <p className="text-ink-600 mt-1.5">
                                            {isExpired ? (
                                                <>
                                                    Barang <strong>bukan</strong> milik negara dan masih tersimpan di kantor kelurahan. Pemilik asli masih dapat menebus sebelum berita acara pelepasan dicatat.
                                                </>
                                            ) : (
                                                <>
                                                    Batas klaim hingga{' '}
                                                    <strong>{report.claim_deadline ? formatDate(report.claim_deadline) : '—'}</strong>
                                                    {daysRemaining !== null && daysRemaining >= 0
                                                        ? ` (${daysRemaining} hari lagi)`
                                                        : ''}.
                                                </>
                                            )}
                                        </p>
                                    </div>
                                </div>
                            </section>
                        </Reveal>

                        {followups.length > 0 && (
                            <Reveal delay={0.12}>
                                <section className="panel overflow-hidden">
                                    <div className="panel-head">
                                        <div className="flex items-center gap-2">
                                            <LuFileCheck2 className="w-4 h-4 text-brand-700" />
                                            <h2 className="text-xs font-bold uppercase tracking-[0.1em] text-ink-900">
                                                Riwayat Berita Acara ({followups.length})
                                            </h2>
                                        </div>
                                    </div>
                                    <div className="divide-y divide-ink-200/70">
                                        {followups.map((f) => (
                                            <div key={f.id} className="p-4 text-xs space-y-1.5">
                                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                                    <span className="px-2 py-0.5 rounded-[4px] bg-canvas border border-ink-200 border-l-2 border-l-brand-700 font-bold text-ink-900">
                                                        {f.action_label || f.action}
                                                    </span>
                                                    <span className="text-[11px] text-ink-400">
                                                        {formatDate(f.executed_at)}
                                                    </span>
                                                </div>
                                                {f.recipient_name && (
                                                    <p className="text-ink-700">
                                                        Penerima: <strong>{f.recipient_name}</strong>
                                                        {f.recipient_org ? ` (${f.recipient_org})` : ''}
                                                    </p>
                                                )}
                                                {f.witness_name && (
                                                    <p className="text-ink-500">
                                                        Saksi: {f.witness_name}{f.witness_name_2 ? `, ${f.witness_name_2}` : ''}
                                                    </p>
                                                )}
                                                {f.note && <p className="text-ink-600 leading-relaxed">{f.note}</p>}
                                                {f.photo_url && (
                                                    <a href={f.photo_url} target="_blank" rel="noreferrer" className="inline-block pt-1">
                                                        <img
                                                            src={f.photo_url}
                                                            alt="Bukti berita acara"
                                                            className="w-24 h-24 object-cover rounded-md border border-ink-200"
                                                        />
                                                    </a>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            </Reveal>
                        )}
                    </aside>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
