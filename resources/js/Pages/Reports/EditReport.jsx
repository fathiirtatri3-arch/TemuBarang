import { useState, useEffect, useMemo } from 'react';
import { Head, useForm, usePage, Link, router } from '@inertiajs/react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LuArrowLeft,
    LuCheck,
    LuX,
    LuUpload,
    LuLock,
    LuMapPin,
    LuRotateCcw,
    LuShieldAlert,
    LuShieldCheck,
    LuImage,
    LuFileDiff,
    LuSave,
    LuCircleAlert,
} from 'react-icons/lu';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PetaSambikerep from '@/Components/GoogleMap';
import { StatusBadge, TypeBadge } from '@/Components/ui/StatusBadge';
import { Reveal, EASE } from '@/Components/ui/Motion';
import useSmartBack from '@/hooks/useSmartBack';
import { isValidImei, imeiErrorMessage, formatImei } from '@/services/imei';

const FALLBACK_CATEGORIES = [
    'Elektronik',
    'Dokumen & Surat',
    'Pakaian & Aksesoris',
    'Alat Tulis',
    'Perlengkapan Makan & Minum',
    'Dompet & Tas',
    'Kartu & Identitas',
    'Kunci',
    'Perhiasan & Aksesoris',
    'Kendaraan & Aksesoris',
    'Anak & Bayi',
    'Uang',
    'Lainnya',
];

export default function EditReport() {
    const { report, secretFeature = '', reportedImei = '', imeiUnreadable = false } = usePage().props;
    const { backUrl, backLabel } = useSmartBack(`/reports/${report.id}`, 'Detail Laporan');
    const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
    const [regions, setRegions] = useState([]);
    const [regionsLoading, setRegionsLoading] = useState(true);
    const [photoPreview, setPhotoPreview] = useState(null);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [toast, setToast] = useState({ show: false, message: '', type: 'info' });
    const [liveErrors, setLiveErrors] = useState({});
    const [addressAutoFilled, setAddressAutoFilled] = useState(false);

    const initialValues = useMemo(
        () => ({
            item_name: report.item_name || '',
            category: report.category || '',
            description: report.description || '',
            color: report.color || '',
            location: report.location || '',
            date: report.date ? report.date.split('T')[0] : '',
            region_id: report.region_id ? String(report.region_id) : '',
            latitude: report.latitude ? String(report.latitude) : '',
            longitude: report.longitude ? String(report.longitude) : '',
            secret_feature: secretFeature || '',
            reported_imei: reportedImei || '',
            imei_unreadable: !!imeiUnreadable,
            photo: null,
            _method: 'PUT',
        }),
        [report, secretFeature, reportedImei, imeiUnreadable]
    );

    const { data, setData, errors } = useForm(initialValues);

    const isElectronics = data.category === 'Elektronik';
    const imeiRequired = report.type === 'found' && isElectronics;
    const imeiPreview = formatImei(data.reported_imei);
    const today = new Date().toISOString().split('T')[0];

    // Real-time validation
    useEffect(() => {
        const newErrors = {};
        if (data.item_name && data.item_name.trim().length < 5) {
            newErrors.item_name = 'Nama barang minimal 5 karakter.';
        }
        if (data.location && data.location.trim().length < 3) {
            newErrors.location = 'Lokasi minimal 3 karakter.';
        }
        if (data.date && new Date(data.date) > new Date()) {
            newErrors.date = 'Tanggal kejadian tidak boleh melebihi hari ini.';
        }
        setLiveErrors(newErrors);
    }, [data.item_name, data.location, data.date]);

    useEffect(() => {
        const loadMaster = async () => {
            try {
                const [catRes, regRes] = await Promise.all([
                    fetch('/api/categories', { credentials: 'include' }),
                    fetch('/api/regions', { credentials: 'include', headers: { Accept: 'application/json' } }),
                ]);
                const catData = await catRes.json();
                const regData = await regRes.json();
                if (catData.success && Array.isArray(catData.data) && catData.data.length > 0) {
                    setCategories(catData.data);
                }
                if (regData.success && Array.isArray(regData.data)) {
                    setRegions(regData.data);
                }
            } catch {
                // fallback categories tetap digunakan
            } finally {
                setRegionsLoading(false);
            }
        };
        loadMaster();
    }, []);

    // Live Change Tracker (Diff)
    const changes = useMemo(() => {
        const list = [];
        const regionName = (id) => regions.find((r) => String(r.id) === String(id))?.name || `#${id}`;

        if (data.item_name !== initialValues.item_name) {
            list.push({ label: 'Nama Barang', from: initialValues.item_name || '—', to: data.item_name || '—' });
        }
        if (data.category !== initialValues.category) {
            list.push({ label: 'Kategori', from: initialValues.category || '—', to: data.category || '—' });
        }
        if (data.color !== initialValues.color) {
            list.push({ label: 'Warna', from: initialValues.color || '—', to: data.color || '—' });
        }
        if (data.date !== initialValues.date) {
            list.push({ label: 'Tanggal', from: initialValues.date || '—', to: data.date || '—' });
        }
        if (String(data.region_id) !== String(initialValues.region_id)) {
            list.push({
                label: 'Kelurahan',
                from: initialValues.region_id ? regionName(initialValues.region_id) : '—',
                to: data.region_id ? regionName(data.region_id) : '—',
            });
        }
        if (data.location !== initialValues.location) {
            list.push({ label: 'Lokasi Spesifik', from: initialValues.location || '—', to: data.location || '—' });
        }
        if (
            String(data.latitude) !== String(initialValues.latitude) ||
            String(data.longitude) !== String(initialValues.longitude)
        ) {
            list.push({ label: 'Titik Peta', from: 'Koordinat awal', to: 'Koordinat diperbarui' });
        }
        if (data.description !== initialValues.description) {
            list.push({ label: 'Deskripsi', from: 'Teks awal', to: 'Deskripsi diperbarui' });
        }
        if (data.secret_feature !== initialValues.secret_feature) {
            list.push({ label: 'Ciri Rahasia', from: 'Data awal', to: 'Diperbarui' });
        }
        if (
            data.reported_imei !== initialValues.reported_imei ||
            data.imei_unreadable !== initialValues.imei_unreadable
        ) {
            list.push({ label: 'Nomor Seri / IMEI', from: 'Data awal', to: 'Diperbarui' });
        }
        if (data.photo) {
            list.push({ label: 'Foto Barang', from: report.photo ? 'Foto lama' : 'Belum ada', to: data.photo.name });
        }
        return list;
    }, [data, initialValues, regions, report.photo]);

    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: '', type: 'info' }), 3200);
    };

    const handleMapLocationSelect = (coords) => {
        setData((prev) => {
            const next = {
                ...prev,
                latitude: String(coords.lat),
                longitude: String(coords.lng),
            };
            if (coords.address) {
                next.location = coords.address;
                setAddressAutoFilled(true);
            }
            if (coords.kelurahan && regions.length > 0) {
                const matchedRegion = regions.find((r) =>
                    coords.kelurahan.toLowerCase().includes(r.name.toLowerCase()) ||
                    r.name.toLowerCase().includes(coords.kelurahan.toLowerCase())
                );
                if (matchedRegion) {
                    next.region_id = String(matchedRegion.id);
                }
            }
            return next;
        });
    };

    const handlePhotoChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
            showToast('Ukuran foto maksimal 2MB.', 'error');
            return;
        }
        if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
            showToast('Format foto harus JPG atau PNG.', 'error');
            return;
        }
        setData('photo', file);
        const reader = new FileReader();
        reader.onloadend = () => setPhotoPreview(reader.result);
        reader.readAsDataURL(file);
    };

    const removeNewPhoto = () => {
        setPhotoPreview(null);
        setData('photo', null);
    };

    const handleResetChanges = () => {
        setData(initialValues);
        setPhotoPreview(null);
        setAddressAutoFilled(false);
        showToast('Perubahan dikembalikan ke data awal.', 'info');
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!data.latitude || !data.longitude) {
            showToast('Tandai lokasi di peta terlebih dahulu.', 'error');
            return;
        }
        if (Object.keys(liveErrors).length > 0) {
            showToast('Periksa kembali kolom yang masih memiliki catatan.', 'error');
            return;
        }
        if (report.type === 'found' && !isElectronics && (data.secret_feature || '').trim().length < 5) {
            showToast('Isi ciri khusus rahasia barang temuan (minimal 5 karakter).', 'error');
            return;
        }
        if (imeiRequired && !data.imei_unreadable) {
            if (!data.reported_imei) {
                showToast('Isi nomor seri/IMEI perangkat, atau tandai "tidak bisa membaca".', 'error');
                return;
            }
            if (!isValidImei(data.reported_imei)) {
                showToast(imeiErrorMessage(data.reported_imei), 'error');
                return;
            }
        }
        if (!imeiRequired && data.reported_imei && !isValidImei(data.reported_imei)) {
            showToast(imeiErrorMessage(data.reported_imei), 'error');
            return;
        }

        setShowConfirmModal(true);
    };

    const confirmSubmit = () => {
        setShowConfirmModal(false);
        setSubmitting(true);

        const formData = new FormData();
        formData.append('_method', 'PUT');
        formData.append('item_name', data.item_name);
        formData.append('category', data.category);
        formData.append('description', data.description);
        formData.append('color', data.color);
        formData.append('location', data.location);
        formData.append('date', data.date);
        formData.append('region_id', data.region_id);
        formData.append('latitude', data.latitude);
        formData.append('longitude', data.longitude);
        formData.append('secret_feature', data.secret_feature || '');
        formData.append('reported_imei', data.reported_imei || '');
        formData.append('imei_unreadable', data.imei_unreadable ? '1' : '0');
        if (data.photo) {
            formData.append('photo', data.photo);
        }

        router.post(`/reports/${report.id}`, formData, {
            onSuccess: () => {
                showToast('Laporan berhasil diperbarui.', 'success');
            },
            onError: (errs) => {
                showToast(
                    errs.item_name ||
                        errs.description ||
                        errs.location ||
                        errs.region_id ||
                        errs.latitude ||
                        errs.longitude ||
                        errs.secret_feature ||
                        errs.reported_imei ||
                        errs.photo ||
                        'Gagal memperbarui laporan. Periksa kembali isian Anda.',
                    'error'
                );
            },
            onFinish: () => setSubmitting(false),
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title={`Edit Laporan #${report.id}`} />

            {/* Toast */}
            <AnimatePresence>
                {toast.show && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className={`fixed top-20 right-6 z-50 bg-white border border-ink-200 border-l-[3px] px-4 py-3 rounded-lg shadow-lg text-xs font-semibold text-ink-900 flex items-center gap-2.5 ${
                            toast.type === 'error'
                                ? 'border-l-rose-600'
                                : toast.type === 'success'
                                    ? 'border-l-emerald-600'
                                    : 'border-l-brand-700'
                        }`}
                    >
                        <span>{toast.message}</span>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Confirmation Modal */}
            <AnimatePresence>
                {showConfirmModal && (
                    <div className="fixed inset-0 z-50 bg-ink-950/55 backdrop-blur-sm flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.97, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.97, y: 8 }}
                            transition={{ duration: 0.2, ease: EASE }}
                            className="bg-white border border-ink-200 rounded-xl max-w-md w-full overflow-hidden shadow-xl"
                        >
                            <div className="h-[3px] bg-brand-800" />
                            <div className="p-6">
                                <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-brand-700">
                                    Konfirmasi Revisi · REG #{report.id}
                                </p>
                                <h3 className="mt-1 text-lg font-extrabold text-ink-950">
                                    Simpan perubahan berkas?
                                </h3>
                                <p className="mt-1.5 text-xs text-ink-500 leading-relaxed">
                                    {report.status === 'rejected'
                                        ? 'Berkas yang diperbarui akan otomatis diajukan ulang untuk diverifikasi admin kelurahan.'
                                        : 'Perubahan yang Anda simpan akan langsung memperbarui data laporan di sistem TemuBarang.'}
                                </p>

                                {changes.length > 0 && (
                                    <div className="mt-4 p-3 rounded-lg bg-canvas border border-ink-200 space-y-1.5 max-h-40 overflow-y-auto">
                                        <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-500">
                                            {changes.length} bagian diubah
                                        </p>
                                        {changes.map((c, i) => (
                                            <div key={i} className="text-xs text-ink-700 flex items-center justify-between gap-2">
                                                <span className="font-semibold text-ink-900">{c.label}</span>
                                                <span className="text-ink-500 truncate max-w-[190px]">{c.to}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="mt-6 flex items-center justify-end gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmModal(false)}
                                        className="px-4 py-2 rounded-lg border border-ink-200 text-xs font-semibold text-ink-700 hover:bg-canvas transition-colors"
                                    >
                                        Periksa Lagi
                                    </button>
                                    <button
                                        type="button"
                                        onClick={confirmSubmit}
                                        disabled={submitting}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-800 text-white text-xs font-semibold hover:bg-brand-900 transition-colors disabled:opacity-50"
                                    >
                                        <LuCheck className="w-3.5 h-3.5" />
                                        <span>{submitting ? 'Menyimpan...' : 'Ya, Simpan'}</span>
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <div className="w-full px-5 sm:px-8 py-7 space-y-6">
                {/* Editorial Revision Header */}
                <Reveal>
                    <header className="pb-6 border-b border-ink-200 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2.5">
                                <Link
                                    href={backUrl}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-ink-500 hover:text-brand-800 transition-colors"
                                >
                                    <LuArrowLeft className="w-3.5 h-3.5" />
                                    <span>Kembali ke {backLabel}</span>
                                </Link>
                                <span className="text-ink-300">/</span>
                                <span className="text-[11px] font-mono font-bold text-ink-500">REG #{report.id}</span>
                                <TypeBadge type={report.type} />
                                <StatusBadge status={report.status} />
                            </div>
                            <h1 className="mt-2 text-2xl sm:text-[30px] font-extrabold text-ink-950 tracking-[-0.025em] leading-tight">
                                Revisi Berkas Laporan
                            </h1>
                            <p className="text-[13.5px] text-ink-500 mt-1">
                                Perbarui rincian barang, lokasi peta, atau foto dokumentasi untuk{' '}
                                <span className="font-semibold text-ink-800">{report.item_name}</span>.
                            </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs font-medium text-ink-500 tabular-nums">
                                {changes.length > 0
                                    ? `${changes.length} perubahan belum disimpan`
                                    : 'Belum ada perubahan'}
                            </span>
                        </div>
                    </header>
                </Reveal>

                {/* Resubmission Notice if Rejected */}
                {report.status === 'rejected' && (
                    <Reveal delay={0.04}>
                        <div className="panel border-l-[3px] border-l-rose-600 px-5 py-4 flex items-start gap-3">
                            <LuShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                            <div className="text-xs leading-relaxed">
                                <p className="font-bold text-ink-950">
                                    Laporan ini sebelumnya ditolak — simpan revisi untuk mengajukan ulang
                                </p>
                                {report.rejection_reason && (
                                    <p className="text-ink-600 mt-1">
                                        Catatan admin: <span className="font-medium text-ink-900">"{report.rejection_reason}"</span>
                                    </p>
                                )}
                            </div>
                        </div>
                    </Reveal>
                )}

                {/* 8 / 4 Split Revision Workbench */}
                <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                    {/* Left 8 Columns: Structured 01-03 Sections */}
                    <div className="xl:col-span-8 space-y-6">
                        {/* 01 Identitas & Ciri Barang */}
                        <Reveal delay={0.05}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <div className="flex items-center gap-2.5">
                                        <span className="text-xs font-mono font-bold text-brand-700">01</span>
                                        <h2 className="text-sm font-bold text-ink-950">Identitas &amp; Ciri Barang</h2>
                                    </div>
                                    <span className="text-[11px] text-ink-400">Wajib diisi lengkap</span>
                                </div>

                                <div className="p-5 sm:p-6 space-y-5">
                                    <div>
                                        <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600 mb-1.5">
                                            Nama Barang <span className="text-rose-600">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={data.item_name}
                                            onChange={(e) => setData('item_name', e.target.value)}
                                            className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-ink-950 bg-canvas/40 focus:bg-white focus:ring-1 focus:ring-brand-700 focus:border-brand-700 transition-colors ${
                                                errors.item_name || liveErrors.item_name ? 'border-rose-500' : 'border-ink-200'
                                            }`}
                                            placeholder="Contoh: Dompet Kulit Coklat, Kunci Motor Honda"
                                            required
                                        />
                                        {(liveErrors.item_name || errors.item_name) && (
                                            <p className="mt-1.5 text-xs text-rose-600 flex items-center gap-1">
                                                <LuCircleAlert className="w-3.5 h-3.5 shrink-0" />
                                                <span>{liveErrors.item_name || errors.item_name}</span>
                                            </p>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600 mb-1.5">
                                                Kategori <span className="text-rose-600">*</span>
                                            </label>
                                            <select
                                                value={data.category}
                                                onChange={(e) => setData('category', e.target.value)}
                                                className={`w-full rounded-lg border px-3 py-2.5 text-sm text-ink-950 bg-canvas/40 focus:bg-white focus:ring-1 focus:ring-brand-700 focus:border-brand-700 ${
                                                    errors.category ? 'border-rose-500' : 'border-ink-200'
                                                }`}
                                                required
                                            >
                                                <option value="">Pilih Kategori</option>
                                                {categories.map((cat) => (
                                                    <option key={cat} value={cat}>{cat}</option>
                                                ))}
                                            </select>
                                            {errors.category && <p className="mt-1 text-xs text-rose-600">{errors.category}</p>}
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600 mb-1.5">
                                                Warna Utama
                                            </label>
                                            <input
                                                type="text"
                                                value={data.color}
                                                onChange={(e) => setData('color', e.target.value)}
                                                className="w-full rounded-lg border border-ink-200 px-3.5 py-2.5 text-sm text-ink-950 bg-canvas/40 focus:bg-white focus:ring-1 focus:ring-brand-700 focus:border-brand-700"
                                                placeholder="Hitam, Biru, Perak"
                                            />
                                            {errors.color && <p className="mt-1 text-xs text-rose-600">{errors.color}</p>}
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600 mb-1.5">
                                                Tanggal Kejadian <span className="text-rose-600">*</span>
                                            </label>
                                            <input
                                                type="date"
                                                value={data.date}
                                                onChange={(e) => setData('date', e.target.value)}
                                                max={today}
                                                className={`w-full rounded-lg border px-3 py-2.5 text-sm text-ink-950 bg-canvas/40 focus:bg-white focus:ring-1 focus:ring-brand-700 focus:border-brand-700 ${
                                                    errors.date || liveErrors.date ? 'border-rose-500' : 'border-ink-200'
                                                }`}
                                                required
                                            />
                                            {(liveErrors.date || errors.date) && (
                                                <p className="mt-1 text-xs text-rose-600">{liveErrors.date || errors.date}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between mb-1.5">
                                            <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600">
                                                Deskripsi &amp; Ciri Fisik
                                            </label>
                                            <span className="text-[11px] text-ink-400 tabular-nums">
                                                {data.description.length}/500
                                            </span>
                                        </div>
                                        <textarea
                                            value={data.description}
                                            onChange={(e) => setData('description', e.target.value)}
                                            rows={4}
                                            maxLength={500}
                                            className="w-full rounded-lg border border-ink-200 px-3.5 py-2.5 text-sm text-ink-950 bg-canvas/40 focus:bg-white focus:ring-1 focus:ring-brand-700 focus:border-brand-700 leading-relaxed"
                                            placeholder="Jelaskan merek, stiker, goresan, atau ciri pembeda lainnya..."
                                        />
                                        {errors.description && <p className="mt-1 text-xs text-rose-600">{errors.description}</p>}
                                    </div>

                                    {/* Secret feature (found non-electronics) */}
                                    {report.type === 'found' && !isElectronics && (
                                        <div className="p-4 rounded-lg bg-canvas/80 border border-ink-200 space-y-2">
                                            <div className="flex items-center gap-2">
                                                <LuLock className="w-3.5 h-3.5 text-brand-700" />
                                                <label className="text-xs font-bold uppercase tracking-[0.06em] text-ink-700">
                                                    Ciri Khusus Rahasia <span className="text-rose-600">*</span>
                                                </label>
                                            </div>
                                            <textarea
                                                value={data.secret_feature}
                                                onChange={(e) => setData('secret_feature', e.target.value)}
                                                rows={2}
                                                maxLength={255}
                                                className={`w-full rounded-lg border px-3.5 py-2 text-sm text-ink-950 bg-white focus:ring-1 focus:ring-brand-700 focus:border-brand-700 ${
                                                    errors.secret_feature ? 'border-rose-500' : 'border-ink-200'
                                                }`}
                                                placeholder="Contoh: isi dompet ada struk Indomaret, ada stiker kecil di dalam"
                                            />
                                            <p className="text-[11.5px] text-ink-500">
                                                Dirahasiakan dari publik — hanya dipakai admin kelurahan untuk menguji kebenaran pengklaim.
                                            </p>
                                            {errors.secret_feature && (
                                                <p className="text-xs text-rose-600">{errors.secret_feature}</p>
                                            )}
                                        </div>
                                    )}

                                    {/* IMEI (electronics) */}
                                    {isElectronics && (
                                        <div className="p-4 rounded-lg bg-canvas/80 border border-ink-200 border-l-[3px] border-l-brand-700 space-y-3">
                                            <div>
                                                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-700 mb-1.5">
                                                    Nomor Seri / IMEI{' '}
                                                    {imeiRequired ? (
                                                        <span className="text-rose-600">*</span>
                                                    ) : (
                                                        <span className="text-ink-400 font-normal normal-case">(opsional)</span>
                                                    )}
                                                </label>
                                                <input
                                                    type="text"
                                                    inputMode="numeric"
                                                    value={data.reported_imei}
                                                    onChange={(e) =>
                                                        setData('reported_imei', e.target.value.replace(/[^\d\s-]/g, ''))
                                                    }
                                                    disabled={data.imei_unreadable}
                                                    maxLength={25}
                                                    placeholder="352099001761481 (15 digit)"
                                                    className={`w-full rounded-lg border px-3.5 py-2 text-sm font-mono text-ink-950 bg-white focus:ring-1 focus:ring-brand-700 focus:border-brand-700 disabled:bg-ink-100 disabled:text-ink-400 ${
                                                        errors.reported_imei ? 'border-rose-500' : 'border-ink-200'
                                                    }`}
                                                />
                                                {imeiPreview && (
                                                    <p className="mt-1.5 text-xs text-ink-500">
                                                        Format: <strong className="font-mono text-ink-800">{imeiPreview}</strong>
                                                        {!isValidImei(data.reported_imei) && (
                                                            <span className="text-rose-600 font-semibold ml-2">
                                                                checksum belum valid
                                                            </span>
                                                        )}
                                                    </p>
                                                )}
                                                {errors.reported_imei && (
                                                    <p className="mt-1 text-xs text-rose-600">{errors.reported_imei}</p>
                                                )}
                                            </div>

                                            {imeiRequired && (
                                                <label className="flex items-start gap-2.5 cursor-pointer select-none text-xs text-ink-700">
                                                    <input
                                                        type="checkbox"
                                                        checked={data.imei_unreadable}
                                                        onChange={(e) => {
                                                            setData('imei_unreadable', e.target.checked);
                                                            if (e.target.checked) setData('reported_imei', '');
                                                        }}
                                                        className="mt-0.5 w-4 h-4 rounded border-ink-300 text-brand-700 focus:ring-brand-700"
                                                    />
                                                    <span>
                                                        <strong className="text-ink-900">Tidak bisa membaca</strong> — perangkat mati, terkunci, atau nomor aus. Admin akan mencatatnya saat menerima barang fisik.
                                                    </span>
                                                </label>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </section>
                        </Reveal>

                        {/* 02 Lokasi & Titik Peta */}
                        <Reveal delay={0.1}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <div className="flex items-center gap-2.5">
                                        <span className="text-xs font-mono font-bold text-brand-700">02</span>
                                        <h2 className="text-sm font-bold text-ink-950">Lokasi &amp; Titik Peta Sambikerep</h2>
                                    </div>
                                    <span className="text-[11px] text-ink-500">Klik atau geser pin untuk memperbarui alamat</span>
                                </div>

                                <div className="p-5 sm:p-6 space-y-4">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600 mb-1.5">
                                                Kelurahan <span className="text-rose-600">*</span>
                                            </label>
                                            <select
                                                value={data.region_id}
                                                onChange={(e) => setData('region_id', e.target.value)}
                                                className={`w-full rounded-lg border px-3 py-2.5 text-sm text-ink-950 bg-canvas/40 focus:bg-white focus:ring-1 focus:ring-brand-700 focus:border-brand-700 ${
                                                    errors.region_id ? 'border-rose-500' : 'border-ink-200'
                                                }`}
                                                required
                                            >
                                                <option value="">Pilih Kelurahan</option>
                                                {regionsLoading ? (
                                                    <option disabled>Memuat kelurahan...</option>
                                                ) : (
                                                    regions.map((region) => (
                                                        <option key={region.id} value={String(region.id)}>
                                                            {region.name}
                                                        </option>
                                                    ))
                                                )}
                                            </select>
                                            {errors.region_id && <p className="mt-1 text-xs text-rose-600">{errors.region_id}</p>}
                                        </div>

                                        <div>
                                            <div className="flex items-center justify-between mb-1.5">
                                                <label className="block text-xs font-bold uppercase tracking-[0.06em] text-ink-600">
                                                    Lokasi Spesifik <span className="text-rose-600">*</span>
                                                </label>
                                                {addressAutoFilled && (
                                                    <span className="text-[10.5px] font-semibold text-brand-700">
                                                        Terisi dari peta · bisa diedit
                                                    </span>
                                                )}
                                            </div>
                                            <div className="relative">
                                                <LuMapPin className="w-4 h-4 text-ink-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                                <input
                                                    type="text"
                                                    value={data.location}
                                                    onChange={(e) => {
                                                        setData('location', e.target.value);
                                                        setAddressAutoFilled(false);
                                                    }}
                                                    className={`w-full pl-9 pr-3.5 py-2.5 rounded-lg border text-sm text-ink-950 bg-canvas/40 focus:bg-white focus:ring-1 focus:ring-brand-700 focus:border-brand-700 ${
                                                        errors.location || liveErrors.location ? 'border-rose-500' : 'border-ink-200'
                                                    }`}
                                                    placeholder="Contoh: Jl. Raya Jelidro, depan pasar"
                                                    required
                                                />
                                            </div>
                                            {(liveErrors.location || errors.location) && (
                                                <p className="mt-1 text-xs text-rose-600">{liveErrors.location || errors.location}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="rounded-lg overflow-hidden border border-ink-200">
                                        <PetaSambikerep
                                            initialMarker={
                                                report.latitude && report.longitude
                                                    ? { lat: parseFloat(report.latitude), lng: parseFloat(report.longitude) }
                                                    : null
                                            }
                                            onLocationSelect={handleMapLocationSelect}
                                        />
                                    </div>
                                    <p className="text-[11.5px] text-ink-500">
                                        Menandai titik di peta otomatis mengisi kolom Lokasi Spesifik; mengedit teks secara manual tidak akan menggeser pin.
                                    </p>
                                </div>
                            </section>
                        </Reveal>

                        {/* 03 Dokumentasi Foto */}
                        <Reveal delay={0.14}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <div className="flex items-center gap-2.5">
                                        <span className="text-xs font-mono font-bold text-brand-700">03</span>
                                        <h2 className="text-sm font-bold text-ink-950">Dokumentasi Foto</h2>
                                    </div>
                                    <span className="text-[11px] text-ink-400">JPG / PNG · Maks 2MB</span>
                                </div>

                                <div className="p-5 sm:p-6">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
                                        {/* Current Photo */}
                                        <div className="p-3.5 rounded-lg bg-canvas/60 border border-ink-200 flex flex-col">
                                            <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-500 mb-2">
                                                Foto Tersimpan Saat Ini
                                            </span>
                                            <div className="aspect-[16/10] rounded-md overflow-hidden border border-ink-200 bg-white flex items-center justify-center">
                                                {report.photo ? (
                                                    <img
                                                        src={`/storage/${report.photo}`}
                                                        alt={report.item_name}
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex flex-col items-center gap-1 text-ink-400">
                                                        <LuImage className="w-5 h-5" />
                                                        <span className="text-xs">Belum ada foto</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Replacement Upload / Preview */}
                                        <div className="p-3.5 rounded-lg bg-canvas/60 border border-ink-200 flex flex-col">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-500">
                                                    Foto Pengganti (Opsional)
                                                </span>
                                                {photoPreview && (
                                                    <button
                                                        type="button"
                                                        onClick={removeNewPhoto}
                                                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-800"
                                                    >
                                                        <LuX className="w-3 h-3" />
                                                        <span>Batalkan</span>
                                                    </button>
                                                )}
                                            </div>

                                            {photoPreview ? (
                                                <div className="aspect-[16/10] rounded-md overflow-hidden border border-brand-600 bg-white">
                                                    <img
                                                        src={photoPreview}
                                                        alt="Pratinjau foto baru"
                                                        className="w-full h-full object-cover"
                                                    />
                                                </div>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => document.getElementById('edit-photo-input')?.click()}
                                                    className="flex-1 min-h-[130px] rounded-md border border-dashed border-ink-300 bg-white hover:border-brand-700 hover:bg-brand-50/30 transition-colors flex flex-col items-center justify-center gap-1.5 px-4 text-center"
                                                >
                                                    <LuUpload className="w-5 h-5 text-brand-700" />
                                                    <span className="text-xs font-semibold text-ink-800">
                                                        Unggah foto baru
                                                    </span>
                                                    <span className="text-[11px] text-ink-400">
                                                        Kosongkan jika tetap memakai foto lama
                                                    </span>
                                                </button>
                                            )}

                                            <input
                                                id="edit-photo-input"
                                                type="file"
                                                onChange={handlePhotoChange}
                                                className="hidden"
                                                accept="image/jpeg,image/png,image/jpg"
                                            />
                                        </div>
                                    </div>
                                    {errors.photo && <p className="mt-2 text-xs text-rose-600">{errors.photo}</p>}
                                </div>
                            </section>
                        </Reveal>
                    </div>

                    {/* Right 4 Columns: Live Change Tracker & Sticky Action Dock */}
                    <aside className="xl:col-span-4 xl:sticky xl:top-20 space-y-5">
                        {/* Live Change Log Panel */}
                        <Reveal delay={0.08}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <div className="flex items-center gap-2">
                                        <LuFileDiff className="w-4 h-4 text-brand-700" />
                                        <h2 className="text-xs font-bold uppercase tracking-[0.1em] text-ink-900">
                                            Ringkasan Perubahan
                                        </h2>
                                    </div>
                                    <span className="text-[11px] font-bold text-ink-500 tabular-nums">
                                        {changes.length} item
                                    </span>
                                </div>

                                <div className="p-4">
                                    {changes.length === 0 ? (
                                        <div className="py-6 text-center">
                                            <p className="text-xs font-semibold text-ink-700">Belum ada perubahan</p>
                                            <p className="text-[11.5px] text-ink-400 mt-1 leading-relaxed">
                                                Setiap kolom yang Anda ubah akan tercatat otomatis di sini sebelum disimpan.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                                            {changes.map((c, idx) => (
                                                <div
                                                    key={idx}
                                                    className="p-2.5 rounded-md bg-canvas/70 border border-ink-200/80 text-xs"
                                                >
                                                    <div className="font-bold text-ink-900 text-[11px] uppercase tracking-[0.04em]">
                                                        {c.label}
                                                    </div>
                                                    <div className="mt-1 flex items-center gap-1.5 text-[11.5px] min-w-0">
                                                        <span className="text-ink-400 line-through truncate max-w-[42%]">
                                                            {c.from}
                                                        </span>
                                                        <span className="text-ink-400 shrink-0">→</span>
                                                        <span className="text-brand-800 font-semibold truncate">
                                                            {c.to}
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {changes.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={handleResetChanges}
                                            className="mt-3 w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-md border border-ink-200 text-xs font-semibold text-ink-600 hover:text-ink-950 hover:bg-canvas transition-colors"
                                        >
                                            <LuRotateCcw className="w-3.5 h-3.5" />
                                            <span>Kembalikan ke Data Semula</span>
                                        </button>
                                    )}
                                </div>
                            </section>
                        </Reveal>

                        {/* Action Dock */}
                        <Reveal delay={0.12}>
                            <section className="panel p-4 space-y-3">
                                <button
                                    type="submit"
                                    disabled={submitting || Object.keys(liveErrors).length > 0}
                                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-brand-800 text-white text-xs font-bold uppercase tracking-[0.06em] hover:bg-brand-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <LuSave className="w-4 h-4" />
                                    <span>{submitting ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                                </button>

                                <Link
                                    href={`/reports/${report.id}`}
                                    className="w-full inline-flex items-center justify-center py-2.5 px-4 rounded-lg border border-ink-200 bg-white text-xs font-semibold text-ink-700 hover:bg-canvas transition-colors"
                                >
                                    Batal
                                </Link>

                                <div className="pt-2 border-t border-ink-100 flex items-start gap-2 text-[11px] text-ink-500 leading-relaxed">
                                    <LuShieldCheck className="w-4 h-4 text-brand-700 shrink-0 mt-0.5" />
                                    <span>
                                        Metadata EXIF/GPS foto baru dihapus otomatis dan dokumen sensitif tetap disamarkan untuk publik.
                                    </span>
                                </div>
                            </section>
                        </Reveal>
                    </aside>
                </form>
            </div>
        </AuthenticatedLayout>
    );
}
