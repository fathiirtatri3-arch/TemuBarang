import { useState, useEffect } from 'react';
import { Head, useForm, Link, router } from '@inertiajs/react';
import { motion } from 'framer-motion';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PetaSambikerep from '@/Components/GoogleMap';
import { isValidImei, imeiErrorMessage, formatImei } from '@/services/imei';
import { TypeBadge } from '@/Components/ui/StatusBadge';
import { Reveal, EASE } from '@/Components/ui/Motion';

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

export default function CreateReport() {
    const [photoPreview, setPhotoPreview] = useState(null);
    const [categories, setCategories] = useState([]);
    const [categoriesLoading, setCategoriesLoading] = useState(true);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [toast, setToast] = useState({ show: false, message: '', type: '' });
    const [liveErrors, setLiveErrors] = useState({});
    const [hasPhoto, setHasPhoto] = useState(false);
    const [regions, setRegions] = useState([]);
    const [regionsLoading, setRegionsLoading] = useState(true);
    const [coordinates, setCoordinates] = useState(null);
    const [resolvingAddress, setResolvingAddress] = useState(false);
    const [autoFilledFromMap, setAutoFilledFromMap] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        type: 'lost',
        item_name: '',
        category: '',
        description: '',
        color: '',
        location: '',
        date: '',
        photo: null,
        region_id: '',
        latitude: '',
        longitude: '',
        secret_feature: '',
        reported_imei: '',
        imei_unreadable: false,
    });

    const isElectronics = data.category === 'Elektronik';
    const imeiRequired = data.type === 'found' && isElectronics;
    const imeiPreview = formatImei(data.reported_imei);

    useEffect(() => {
        const newErrors = {};
        if (data.item_name && data.item_name.length < 5) {
            newErrors.item_name = 'Nama barang minimal 5 karakter';
        }
        if (data.location && data.location.length < 3) {
            newErrors.location = 'Lokasi minimal 3 karakter';
        }
        if (data.date && new Date(data.date) > new Date()) {
            newErrors.date = 'Tanggal tidak boleh melebihi hari ini';
        }
        setLiveErrors(newErrors);
    }, [data.item_name, data.location, data.date]);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const response = await fetch('/api/categories', { credentials: 'include' });
                const res = await response.json();
                setCategories(res.success ? res.data : FALLBACK_CATEGORIES);
            } catch {
                setCategories(FALLBACK_CATEGORIES);
            } finally {
                setCategoriesLoading(false);
            }
        };
        fetchCategories();
    }, []);

    useEffect(() => {
        const fetchRegions = async () => {
            try {
                const response = await fetch('/api/regions', {
                    credentials: 'include',
                    headers: { Accept: 'application/json' },
                });
                const res = await response.json();
                if (res.success) setRegions(res.data);
            } catch {
                // abaikan error sementara
            } finally {
                setRegionsLoading(false);
            }
        };
        fetchRegions();
    }, []);

    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: '', type: '' }), 3200);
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
        setHasPhoto(true);
        const reader = new FileReader();
        reader.onloadend = () => setPhotoPreview(reader.result);
        reader.readAsDataURL(file);
        e.target.value = '';
    };

    const removePhoto = () => {
        setPhotoPreview(null);
        setData('photo', null);
        setHasPhoto(false);
        const input = document.getElementById('photo-input');
        if (input) input.value = '';
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!hasPhoto || !data.photo) {
            showToast('Foto barang wajib diunggah.', 'error');
            return;
        }
        if (data.type === 'found' && !isElectronics && (data.secret_feature || '').trim().length < 5) {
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
        if (!data.latitude || !data.longitude) {
            showToast('Tandai lokasi di peta terlebih dahulu.', 'error');
            return;
        }
        if (Object.keys(liveErrors).length > 0) {
            showToast('Harap perbaiki isian yang masih belum valid.', 'error');
            return;
        }

        setShowConfirmModal(true);
    };

    const confirmSubmit = () => {
        setShowConfirmModal(false);
        post('/reports', {
            forceFormData: true,
            onSuccess: () => {
                showToast('Laporan berhasil dikirim.', 'success');
                reset();
                setPhotoPreview(null);
                setHasPhoto(false);
                setCoordinates(null);
                setTimeout(() => router.visit('/reports'), 1200);
            },
            onError: (err) => {
                showToast(
                    err.error ||
                        err.item_name ||
                        err.description ||
                        err.photo ||
                        err.latitude ||
                        err.secret_feature ||
                        err.reported_imei ||
                        'Gagal mengirim laporan. Periksa kembali data Anda.',
                    'error',
                );
            },
        });
    };

    const today = new Date().toISOString().split('T')[0];
    const selectedRegionName = regions.find((r) => String(r.id) === String(data.region_id))?.name;

    // Checklist kelengkapan real-time
    const hasIdentity = data.item_name.trim().length >= 5 && Boolean(data.category) && Boolean(data.date);
    const hasLocation = Boolean(data.region_id) && data.location.trim().length >= 3 && Boolean(data.latitude && data.longitude);
    const hasSecurityProof =
        data.type === 'lost'
            ? true
            : isElectronics
                ? data.imei_unreadable || isValidImei(data.reported_imei)
                : (data.secret_feature || '').trim().length >= 5;

    const checklist = [
        { label: 'Nama barang, kategori & tanggal', done: hasIdentity },
        { label: 'Kelurahan, lokasi & titik peta', done: hasLocation },
        { label: 'Foto barang (JPG/PNG)', done: hasPhoto },
        ...(data.type === 'found'
            ? [{ label: isElectronics ? 'Nomor IMEI / status terbaca' : 'Ciri khusus rahasia', done: hasSecurityProof }]
            : []),
    ];

    const completedCount = checklist.filter((c) => c.done).length;
    const progressPct = Math.round((completedCount / checklist.length) * 100);

    const inputClass = (hasErr) =>
        `w-full px-3.5 py-2.5 rounded-lg border text-sm bg-white text-ink-950 placeholder:text-ink-400 focus:outline-none focus:ring-1 transition-colors ${
            hasErr
                ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                : 'border-ink-200 focus:border-brand-600 focus:ring-brand-600'
        }`;

    return (
        <AuthenticatedLayout>
            <Head title="Buat Laporan" />

            {/* Toast */}
            {toast.show && (
                <div className="fixed top-5 right-5 z-50">
                    <div
                        className={`rounded-lg shadow-lg px-4 py-3 border text-xs font-semibold flex items-center gap-2 ${
                            toast.type === 'success'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                : 'bg-rose-50 border-rose-200 text-rose-900'
                        }`}
                    >
                        <span className="material-symbols-outlined text-[17px]">
                            {toast.type === 'success' ? 'check_circle' : 'error'}
                        </span>
                        <span>{toast.message}</span>
                    </div>
                </div>
            )}

            {/* Modal Konfirmasi */}
            {showConfirmModal && (
                <div className="fixed inset-0 bg-ink-950/55 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl border border-ink-200 shadow-2xl max-w-md w-full p-6">
                        <h3 className="text-base font-bold text-ink-950">Konfirmasi Kirim Laporan</h3>
                        <p className="text-xs text-ink-600 mt-2 leading-relaxed">
                            Pastikan nama barang, lokasi peta, dan foto sudah sesuai. Setelah dikirim, laporan akan diperiksa oleh admin kelurahan sebelum masuk pencocokan AI.
                        </p>
                        <div className="mt-4 p-3 rounded-lg bg-ink-50 border border-ink-200 text-xs space-y-1">
                            <div className="flex justify-between gap-2">
                                <span className="text-ink-500">Jenis</span>
                                <span className="font-semibold text-ink-900">
                                    {data.type === 'lost' ? 'Barang Hilang' : 'Barang Temuan'}
                                </span>
                            </div>
                            <div className="flex justify-between gap-2">
                                <span className="text-ink-500">Barang</span>
                                <span className="font-semibold text-ink-900 truncate">{data.item_name}</span>
                            </div>
                            <div className="flex justify-between gap-2">
                                <span className="text-ink-500">Wilayah</span>
                                <span className="font-semibold text-ink-900">{selectedRegionName || '-'}</span>
                            </div>
                        </div>
                        <div className="flex gap-2.5 justify-end mt-5">
                            <button
                                type="button"
                                onClick={() => setShowConfirmModal(false)}
                                className="px-4 py-2 border border-ink-200 rounded-lg text-ink-700 hover:bg-ink-50 text-xs font-semibold"
                            >
                                Periksa Lagi
                            </button>
                            <button
                                type="button"
                                onClick={confirmSubmit}
                                disabled={processing}
                                className="px-4 py-2 bg-brand-700 text-white rounded-lg hover:bg-brand-800 text-xs font-semibold disabled:opacity-50"
                            >
                                {processing ? 'Menyimpan...' : 'Ya, Kirim Laporan'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="w-full px-5 sm:px-8 py-6 space-y-6">
                {/* Clean Editorial Header (Tanpa Banner Hijau) + Progress Bar Kelengkapan */}
                <Reveal>
                    <header className="pb-5 border-b border-ink-200 flex flex-col md:flex-row md:items-end justify-between gap-4">
                        <div>
                            <nav className="flex items-center gap-1.5 text-xs text-ink-500 mb-1.5">
                                <Link href="/reports" className="hover:text-brand-700 transition-colors">
                                    Laporan
                                </Link>
                                <span>/</span>
                                <span className="font-semibold text-ink-900">Buat Baru</span>
                            </nav>
                            <h1 className="text-2xl sm:text-3xl font-bold text-ink-950 tracking-[-0.025em]">
                                Buat Laporan Baru
                            </h1>
                            <p className="text-xs sm:text-sm text-ink-500 mt-1">
                                Isi data barang, tandai peta Kecamatan Sambikerep, dan unggah foto agar pencocokan AI bekerja akurat.
                            </p>
                        </div>

                        <div className="w-full md:w-64 shrink-0">
                            <div className="flex items-center justify-between text-xs mb-1.5">
                                <span className="font-semibold text-ink-600">Kelengkapan formulir</span>
                                <span className="font-bold text-brand-700 tabular-nums">{progressPct}%</span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-ink-200 overflow-hidden">
                                <motion.div
                                    className="h-full rounded-full bg-brand-600"
                                    animate={{ width: `${progressPct}%` }}
                                    transition={{ duration: 0.4, ease: EASE }}
                                />
                            </div>
                        </div>
                    </header>
                </Reveal>

                {/* Main Studio Grid: Form Modular (8 Kolom) + Sticky Live Preview (4 Kolom) */}
                <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                    <div className="xl:col-span-8 space-y-5">
                        {/* Pilihan Jenis Laporan: 2 Kartu Taktil */}
                        <Reveal delay={0.04}>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                <button
                                    type="button"
                                    onClick={() => setData('type', 'lost')}
                                    className={`text-left p-4 rounded-xl border transition-all flex items-start gap-3.5 ${
                                        data.type === 'lost'
                                            ? 'bg-white border-rose-500 ring-2 ring-rose-500/15'
                                            : 'bg-white/70 border-ink-200 hover:border-ink-300'
                                    }`}
                                >
                                    <span
                                        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                                            data.type === 'lost'
                                                ? 'bg-rose-50 text-rose-700'
                                                : 'bg-ink-100 text-ink-500'
                                        }`}
                                    >
                                        <span className="material-symbols-outlined text-[20px]">search</span>
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-sm font-bold text-ink-950">Barang Hilang</span>
                                            <span
                                                className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                                    data.type === 'lost'
                                                        ? 'border-rose-600 bg-rose-600'
                                                        : 'border-ink-300'
                                                }`}
                                            >
                                                {data.type === 'lost' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                                            </span>
                                        </div>
                                        <p className="text-xs text-ink-500 mt-0.5 leading-relaxed">
                                            Saya kehilangan barang dan ingin dicocokkan dengan temuan warga.
                                        </p>
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setData('type', 'found')}
                                    className={`text-left p-4 rounded-xl border transition-all flex items-start gap-3.5 ${
                                        data.type === 'found'
                                            ? 'bg-white border-brand-600 ring-2 ring-brand-600/15'
                                            : 'bg-white/70 border-ink-200 hover:border-ink-300'
                                    }`}
                                >
                                    <span
                                        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                                            data.type === 'found'
                                                ? 'bg-brand-50 text-brand-700'
                                                : 'bg-ink-100 text-ink-500'
                                        }`}
                                    >
                                        <span className="material-symbols-outlined text-[20px]">inventory_2</span>
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-sm font-bold text-ink-950">Barang Temuan</span>
                                            <span
                                                className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                                    data.type === 'found'
                                                        ? 'border-brand-700 bg-brand-700'
                                                        : 'border-ink-300'
                                                }`}
                                            >
                                                {data.type === 'found' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                                            </span>
                                        </div>
                                        <p className="text-xs text-ink-500 mt-0.5 leading-relaxed">
                                            Saya menemukan barang dan akan menyerahkannya ke kantor kelurahan.
                                        </p>
                                    </div>
                                </button>
                            </div>
                        </Reveal>

                        {/* PANEL 01: Identitas & Detail Barang */}
                        <Reveal delay={0.08}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <div className="flex items-center gap-2.5">
                                        <span className="text-xs font-extrabold text-brand-700 tabular-nums">01</span>
                                        <h2 className="text-sm font-bold text-ink-950">Identitas &amp; Deskripsi Barang</h2>
                                    </div>
                                    <span className="text-[11px] text-ink-400">Wajib diisi (*)</span>
                                </div>

                                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {/* Nama Barang */}
                                    <div className="sm:col-span-2">
                                        <label className="block text-xs font-semibold text-ink-700 mb-1.5">
                                            Nama Barang <span className="text-rose-600">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={data.item_name}
                                            onChange={(e) => setData('item_name', e.target.value)}
                                            className={inputClass(errors.item_name || liveErrors.item_name)}
                                            placeholder="Contoh: Dompet Kulit Coklat, Kunci Motor Honda, HP Samsung A54"
                                            required
                                        />
                                        {(liveErrors.item_name || errors.item_name) && (
                                            <p className="mt-1 text-xs text-rose-600">{liveErrors.item_name || errors.item_name}</p>
                                        )}
                                    </div>

                                    {/* Kategori */}
                                    <div>
                                        <label className="block text-xs font-semibold text-ink-700 mb-1.5">
                                            Kategori <span className="text-rose-600">*</span>
                                        </label>
                                        <select
                                            value={data.category}
                                            onChange={(e) => setData('category', e.target.value)}
                                            disabled={categoriesLoading}
                                            className={inputClass(errors.category)}
                                            required
                                        >
                                            <option value="">{categoriesLoading ? 'Memuat...' : 'Pilih Kategori'}</option>
                                            {categories.map((cat) => (
                                                <option key={cat} value={cat}>
                                                    {cat}
                                                </option>
                                            ))}
                                        </select>
                                        {errors.category && <p className="mt-1 text-xs text-rose-600">{errors.category}</p>}
                                    </div>

                                    {/* Warna */}
                                    <div>
                                        <label className="block text-xs font-semibold text-ink-700 mb-1.5">Warna Utama</label>
                                        <input
                                            type="text"
                                            value={data.color}
                                            onChange={(e) => setData('color', e.target.value)}
                                            className={inputClass(errors.color)}
                                            placeholder="Contoh: Hitam, Biru Tua, Putih"
                                        />
                                    </div>

                                    {/* Tanggal Kejadian */}
                                    <div className="sm:col-span-2">
                                        <label className="block text-xs font-semibold text-ink-700 mb-1.5">
                                            Tanggal {data.type === 'lost' ? 'Kehilangan' : 'Penemuan'}{' '}
                                            <span className="text-rose-600">*</span>
                                        </label>
                                        <input
                                            type="date"
                                            value={data.date}
                                            onChange={(e) => setData('date', e.target.value)}
                                            max={today}
                                            className={inputClass(errors.date || liveErrors.date)}
                                            required
                                        />
                                        {(liveErrors.date || errors.date) && (
                                            <p className="mt-1 text-xs text-rose-600">{liveErrors.date || errors.date}</p>
                                        )}
                                    </div>

                                    {/* Deskripsi */}
                                    <div className="sm:col-span-2">
                                        <div className="flex items-center justify-between mb-1.5">
                                            <label className="text-xs font-semibold text-ink-700">Deskripsi Detail</label>
                                            <span className="text-[11px] text-ink-400 tabular-nums">
                                                {data.description.length}/500
                                            </span>
                                        </div>
                                        <textarea
                                            value={data.description}
                                            onChange={(e) => setData('description', e.target.value)}
                                            className={`${inputClass(errors.description)} resize-none`}
                                            placeholder="Ceritakan merek, kondisi fisik, atau ciri umum yang membantu identifikasi..."
                                            rows="3"
                                            maxLength="500"
                                        />
                                        {errors.description && <p className="mt-1 text-xs text-rose-600">{errors.description}</p>}
                                    </div>

                                    {/* Blok Khusus Barang Temuan */}
                                    {data.type === 'found' && (
                                        <div className="sm:col-span-2 pt-3 border-t border-ink-200 space-y-4">
                                            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-saffron-50 border border-saffron-500/35 text-xs text-ink-800 leading-relaxed">
                                                <span className="material-symbols-outlined text-[18px] text-saffron-700 shrink-0 mt-0.5">
                                                    home_work
                                                </span>
                                                <p>
                                                    Setelah laporan diverifikasi, serahkan barang ke{' '}
                                                    <strong>kantor {selectedRegionName || 'kelurahan yang Anda pilih'}</strong> agar tersimpan aman hingga diambil pemiliknya.
                                                </p>
                                            </div>

                                            {!isElectronics ? (
                                                <div>
                                                    <label className="block text-xs font-semibold text-ink-700 mb-1.5">
                                                        Ciri Khusus Rahasia <span className="text-rose-600">*</span>
                                                    </label>
                                                    <textarea
                                                        value={data.secret_feature}
                                                        onChange={(e) => setData('secret_feature', e.target.value)}
                                                        className={`${inputClass(errors.secret_feature)} resize-none`}
                                                        placeholder="Contoh: isi dompet ada struk Indomaret, ada stiker kecil di bagian dalam"
                                                        rows="2"
                                                        maxLength="255"
                                                    />
                                                    <p className="mt-1 text-[11px] text-ink-500">
                                                        Dirahasiakan dari publik — hanya dipakai admin kelurahan untuk menguji pengklaim.
                                                    </p>
                                                    {errors.secret_feature && (
                                                        <p className="mt-1 text-xs text-rose-600">{errors.secret_feature}</p>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="p-4 rounded-lg border border-brand-200 bg-brand-50/50 space-y-3">
                                                    <div>
                                                        <p className="text-xs font-bold text-brand-900">
                                                            Nomor Seri / IMEI Perangkat Elektronik *
                                                        </p>
                                                        <p className="text-[11px] text-ink-600 mt-0.5">
                                                            IMEI 15 digit menjadi bukti kepemilikan utama dan akan dibandingkan dengan fisik perangkat.
                                                        </p>
                                                    </div>

                                                    <input
                                                        type="text"
                                                        inputMode="numeric"
                                                        value={data.reported_imei}
                                                        onChange={(e) =>
                                                            setData('reported_imei', e.target.value.replace(/[^\d\s-]/g, ''))
                                                        }
                                                        disabled={data.imei_unreadable}
                                                        className={`${inputClass(errors.reported_imei)} font-mono disabled:bg-ink-100 disabled:text-ink-400`}
                                                        placeholder="352099001761481 (15 digit)"
                                                        maxLength="25"
                                                    />
                                                    {imeiPreview && (
                                                        <p className="text-[11px] text-ink-600">
                                                            Format: <strong className="font-mono">{imeiPreview}</strong>{' '}
                                                            {!isValidImei(data.reported_imei) && (
                                                                <span className="text-rose-600 font-semibold">· checksum belum valid</span>
                                                            )}
                                                        </p>
                                                    )}
                                                    {errors.reported_imei && (
                                                        <p className="text-xs text-rose-600">{errors.reported_imei}</p>
                                                    )}

                                                    <label className="flex items-start gap-2.5 cursor-pointer text-xs text-ink-700">
                                                        <input
                                                            type="checkbox"
                                                            checked={data.imei_unreadable}
                                                            onChange={(e) => {
                                                                setData('imei_unreadable', e.target.checked);
                                                                if (e.target.checked) setData('reported_imei', '');
                                                            }}
                                                            className="mt-0.5 w-4 h-4 rounded border-ink-300 text-brand-700 focus:ring-brand-600"
                                                        />
                                                        <span>
                                                            <strong>Tidak bisa membaca IMEI</strong> — perangkat mati/terkunci/aus (akan dicatat admin di kelurahan).
                                                        </span>
                                                    </label>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Barang Hilang Elektronik: IMEI Opsional */}
                                    {data.type === 'lost' && isElectronics && (
                                        <div className="sm:col-span-2 p-4 rounded-lg border border-brand-200 bg-brand-50/40 space-y-2.5">
                                            <div>
                                                <p className="text-xs font-bold text-brand-900">
                                                    Nomor Seri / IMEI <span className="font-normal text-ink-500">(opsional)</span>
                                                </p>
                                                <p className="text-[11px] text-ink-600 mt-0.5">
                                                    Jika Anda masih mengingat nomor IMEI (dari dus/nota/akun Google), isi di sini untuk mempercepat pencocokan 100%.
                                                </p>
                                            </div>
                                            <input
                                                type="text"
                                                inputMode="numeric"
                                                value={data.reported_imei}
                                                onChange={(e) =>
                                                    setData('reported_imei', e.target.value.replace(/[^\d\s-]/g, ''))
                                                }
                                                className={`${inputClass(errors.reported_imei)} font-mono`}
                                                placeholder="352099001761481 (15 digit)"
                                                maxLength="25"
                                            />
                                            {imeiPreview && (
                                                <p className="text-[11px] text-ink-600">
                                                    Format: <strong className="font-mono">{imeiPreview}</strong>
                                                    {!isValidImei(data.reported_imei) && (
                                                        <span className="text-rose-600 font-semibold ml-2">checksum belum valid</span>
                                                    )}
                                                </p>
                                            )}
                                            {errors.reported_imei && <p className="text-xs text-rose-600">{errors.reported_imei}</p>}
                                        </div>
                                    )}
                                </div>
                            </section>
                        </Reveal>

                        {/* PANEL 02: Lokasi & Peta */}
                        <Reveal delay={0.12}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <div className="flex items-center gap-2.5">
                                        <span className="text-xs font-extrabold text-brand-700 tabular-nums">02</span>
                                        <h2 className="text-sm font-bold text-ink-950">Lokasi &amp; Titik Peta Sambikerep</h2>
                                    </div>
                                    {coordinates ? (
                                        <span className="text-[11px] font-mono font-semibold text-brand-700">
                                            {Number(coordinates.lat).toFixed(4)}, {Number(coordinates.lng).toFixed(4)}
                                        </span>
                                    ) : (
                                        <span className="text-[11px] text-saffron-700 font-medium">Klik peta untuk menandai</span>
                                    )}
                                </div>

                                <div className="p-5 space-y-4">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-semibold text-ink-700 mb-1.5">
                                                Kelurahan <span className="text-rose-600">*</span>
                                            </label>
                                            <select
                                                value={data.region_id}
                                                onChange={(e) => setData('region_id', e.target.value)}
                                                disabled={regionsLoading}
                                                className={inputClass(errors.region_id)}
                                                required
                                            >
                                                <option value="">{regionsLoading ? 'Memuat...' : 'Pilih Kelurahan'}</option>
                                                {regions.map((region) => (
                                                    <option key={region.id} value={region.id}>
                                                        {region.name}
                                                    </option>
                                                ))}
                                            </select>
                                            {errors.region_id && <p className="mt-1 text-xs text-rose-600">{errors.region_id}</p>}
                                        </div>

                                        <div>
                                            <div className="flex items-center justify-between gap-2 mb-1.5">
                                                <label className="block text-xs font-semibold text-ink-700">
                                                    Lokasi Spesifik <span className="text-rose-600">*</span>
                                                </label>
                                                {resolvingAddress && (
                                                    <span className="text-[11px] font-medium text-brand-700">
                                                        Mencari alamat...
                                                    </span>
                                                )}
                                                {!resolvingAddress && autoFilledFromMap && (
                                                    <span className="text-[11px] font-medium text-brand-700">
                                                        Terisi dari peta (bisa diedit)
                                                    </span>
                                                )}
                                            </div>
                                            <input
                                                type="text"
                                                value={data.location}
                                                onChange={(e) => {
                                                    setData('location', e.target.value);
                                                    setAutoFilledFromMap(false);
                                                }}
                                                className={inputClass(errors.location || liveErrors.location)}
                                                placeholder="Klik peta atau ketik lokasi (mis. Jl. Raya Jelidro)"
                                                required
                                            />
                                            {(liveErrors.location || errors.location) && (
                                                <p className="mt-1 text-xs text-rose-600">{liveErrors.location || errors.location}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="rounded-lg overflow-hidden border border-ink-200">
                                        <PetaSambikerep
                                            onLocationSelect={(picked) => {
                                                setCoordinates({ lat: picked.lat, lng: picked.lng });
                                                setResolvingAddress(Boolean(picked.resolving));

                                                setData((prev) => {
                                                    const next = {
                                                        ...prev,
                                                        latitude: picked.lat,
                                                        longitude: picked.lng,
                                                    };

                                                    // Isi alamat spesifik otomatis dari peta (user tetap bebas mengedit tanpa memindah pin)
                                                    if (!picked.resolving && picked.address) {
                                                        next.location = picked.address;
                                                    }

                                                    // Bantu pilih kelurahan otomatis jika belum dipilih
                                                    if (!picked.resolving && picked.kelurahanHint && !prev.region_id) {
                                                        const matchedRegion = regions.find((r) =>
                                                            r.name.toLowerCase().includes(picked.kelurahanHint),
                                                        );
                                                        if (matchedRegion) {
                                                            next.region_id = String(matchedRegion.id);
                                                        }
                                                    }

                                                    return next;
                                                });

                                                if (!picked.resolving && picked.address) {
                                                    setAutoFilledFromMap(true);
                                                }
                                            }}
                                        />
                                    </div>
                                    <p className="text-[11px] text-ink-500">
                                        Klik peta atau geser pin merah untuk menentukan titik koordinat. Alamat spesifik terisi otomatis dan tetap bisa Anda ubah manual tanpa mengubah posisi pin.
                                    </p>
                                </div>
                            </section>
                        </Reveal>

                        {/* PANEL 03: Dokumentasi Foto */}
                        <Reveal delay={0.16}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <div className="flex items-center gap-2.5">
                                        <span className="text-xs font-extrabold text-brand-700 tabular-nums">03</span>
                                        <h2 className="text-sm font-bold text-ink-950">Foto Barang</h2>
                                    </div>
                                    <span className="text-[11px] text-ink-500">JPG / PNG · Maks 2MB</span>
                                </div>

                                <div className="p-5">
                                    {!photoPreview ? (
                                        <div
                                            onClick={() => document.getElementById('photo-input').click()}
                                            className="group relative flex flex-col items-center justify-center border-2 border-dashed border-ink-300 rounded-xl py-10 px-4 bg-ink-50/70 hover:border-brand-600 hover:bg-brand-50/40 transition-colors cursor-pointer"
                                        >
                                            <div className="w-12 h-12 rounded-xl bg-white border border-ink-200 flex items-center justify-center text-brand-700 group-hover:scale-105 transition-transform">
                                                <span className="material-symbols-outlined text-[24px]">add_a_photo</span>
                                            </div>
                                            <p className="mt-3 text-sm font-semibold text-ink-900">Klik untuk memilih foto barang</p>
                                            <p className="mt-1 text-xs text-ink-500 text-center max-w-sm">
                                                Foto yang jelas dan terang meningkatkan akurasi pencocokan AI. Metadata EXIF/GPS otomatis dihapus saat diunggah.
                                            </p>
                                            <input
                                                id="photo-input"
                                                type="file"
                                                className="hidden"
                                                accept="image/jpeg,image/png,image/jpg"
                                                onChange={handlePhotoChange}
                                            />
                                        </div>
                                    ) : (
                                        <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl border border-brand-300 bg-brand-50/35">
                                            <div className="w-32 h-24 rounded-lg overflow-hidden border border-ink-200 bg-ink-100 shrink-0">
                                                <img src={photoPreview} alt="Pratinjau foto" className="w-full h-full object-cover" />
                                            </div>
                                            <div className="flex-1 text-center sm:text-left">
                                                <div className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-800">
                                                    <span className="material-symbols-outlined text-[18px]">check_circle</span>
                                                    Foto siap diunggah
                                                </div>
                                                <p className="text-xs text-ink-500 mt-1">
                                                    Metadata EXIF dihapus otomatis. Foto dokumen/kartu disamarkan otomatis untuk publik.
                                                </p>
                                                <div className="mt-3 flex items-center justify-center sm:justify-start gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => document.getElementById('photo-input').click()}
                                                        className="px-3 py-1.5 rounded-lg border border-ink-200 bg-white text-xs font-semibold text-ink-800 hover:bg-ink-50"
                                                    >
                                                        Ganti Foto
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={removePhoto}
                                                        className="px-3 py-1.5 rounded-lg border border-rose-200 bg-white text-xs font-semibold text-rose-700 hover:bg-rose-50"
                                                    >
                                                        Hapus
                                                    </button>
                                                </div>
                                            </div>
                                            <input
                                                id="photo-input"
                                                type="file"
                                                className="hidden"
                                                accept="image/jpeg,image/png,image/jpg"
                                                onChange={handlePhotoChange}
                                            />
                                        </div>
                                    )}
                                    {errors.photo && <p className="mt-2 text-xs text-rose-600">{errors.photo}</p>}
                                </div>
                            </section>
                        </Reveal>

                        {/* Tombol Aksi Mobile/Bawah */}
                        <div className="flex sm:hidden items-center gap-2.5">
                            <Link
                                href="/reports"
                                className="flex-1 py-2.5 rounded-lg border border-ink-200 bg-white text-ink-700 text-xs font-semibold text-center"
                            >
                                Batal
                            </Link>
                            <button
                                type="submit"
                                disabled={processing || Object.keys(liveErrors).length > 0}
                                className="flex-1 py-2.5 rounded-lg bg-brand-700 text-white text-xs font-semibold hover:bg-brand-800 disabled:opacity-50"
                            >
                                {processing ? 'Menyimpan...' : 'Kirim Laporan'}
                            </button>
                        </div>
                    </div>

                    {/* KOLOM KANAN (STICKY): Pratinjau Langsung + Checklist Kelengkapan + Submit */}
                    <aside className="xl:col-span-4 xl:sticky xl:top-20 space-y-5">
                        {/* Live Preview Card */}
                        <Reveal delay={0.1}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <span className="text-xs font-bold uppercase tracking-wider text-ink-500">
                                        Pratinjau Laporan
                                    </span>
                                    <TypeBadge type={data.type} />
                                </div>

                                <div className="p-4 space-y-3">
                                    <div className="aspect-[16/10] rounded-lg overflow-hidden bg-ink-100 border border-ink-200 flex items-center justify-center">
                                        {photoPreview ? (
                                            <img src={photoPreview} alt="Pratinjau" className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="text-center text-ink-400">
                                                <span className="material-symbols-outlined text-3xl">photo_camera</span>
                                                <p className="text-[11px] mt-1">Foto tampil di sini</p>
                                            </div>
                                        )}
                                    </div>

                                    <div>
                                        <div className="text-[11px] font-semibold text-brand-700">
                                            {data.category || 'Kategori belum dipilih'}
                                            {data.color ? ` · ${data.color}` : ''}
                                        </div>
                                        <h3 className="mt-0.5 text-base font-bold text-ink-950 truncate">
                                            {data.item_name.trim() || 'Nama barang Anda...'}
                                        </h3>
                                        <p className="mt-1 text-xs text-ink-500 truncate">
                                            {data.location.trim() || 'Lokasi kejadian'}
                                            {selectedRegionName ? `, ${selectedRegionName}` : ''}
                                        </p>
                                        {data.date && (
                                            <p className="mt-0.5 text-[11px] text-ink-400 tabular-nums">
                                                {new Date(data.date).toLocaleDateString('id-ID', {
                                                    day: 'numeric',
                                                    month: 'long',
                                                    year: 'numeric',
                                                })}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </section>
                        </Reveal>

                        {/* Checklist Kelengkapan & Tombol Kirim */}
                        <Reveal delay={0.14}>
                            <section className="panel overflow-hidden">
                                <div className="panel-head">
                                    <span className="text-xs font-bold uppercase tracking-wider text-ink-500">
                                        Checklist Kelengkapan
                                    </span>
                                    <span className="text-xs font-bold text-brand-700 tabular-nums">
                                        {completedCount}/{checklist.length}
                                    </span>
                                </div>

                                <div className="p-4 space-y-2.5">
                                    {checklist.map((item) => (
                                        <div key={item.label} className="flex items-center gap-2.5 text-xs">
                                            <span
                                                className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                                    item.done
                                                        ? 'bg-brand-700 text-white'
                                                        : 'bg-ink-100 border border-ink-300 text-transparent'
                                                }`}
                                            >
                                                <span className="material-symbols-outlined text-[12px]">check</span>
                                            </span>
                                            <span className={item.done ? 'text-ink-900 font-medium' : 'text-ink-500'}>
                                                {item.label}
                                            </span>
                                        </div>
                                    ))}
                                </div>

                                <div className="px-4 py-3.5 bg-ink-50 border-t border-ink-200 flex items-center gap-2.5">
                                    <Link
                                        href="/reports"
                                        className="px-4 py-2.5 rounded-lg border border-ink-200 bg-white text-ink-700 text-xs font-semibold hover:bg-ink-100 transition-colors"
                                    >
                                        Batal
                                    </Link>
                                    <button
                                        type="submit"
                                        disabled={processing || Object.keys(liveErrors).length > 0}
                                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-brand-700 text-white text-xs font-bold hover:bg-brand-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <span>{processing ? 'Menyimpan...' : 'Kirim Laporan'}</span>
                                        <span className="material-symbols-outlined text-[16px]">send</span>
                                    </button>
                                </div>
                            </section>
                        </Reveal>

                        {/* Catatan Privasi Ringkas */}
                        <div className="px-4 py-3 rounded-xl border border-ink-200 bg-white/70 flex items-start gap-2.5 text-xs text-ink-600 leading-relaxed">
                            <span className="material-symbols-outlined text-[17px] text-brand-700 shrink-0 mt-0.5">
                                shield_lock
                            </span>
                            <span>
                                Data EXIF/GPS foto dihapus otomatis dan dokumen sensitif disamarkan untuk publik sebelum ditayangkan.
                            </span>
                        </div>
                    </aside>
                </form>
            </div>
        </AuthenticatedLayout>
    );
}
