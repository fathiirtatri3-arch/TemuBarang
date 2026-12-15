import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, usePage, useForm, router } from '@inertiajs/react';
import { useState } from 'react';
import PetaSambikerepView from '@/Components/GoogleMapView';
import { isValidImei, imeiErrorMessage, formatImei } from '@/services/imei';

export default function ReportDetail() {
    const {
        report,
        myLostReports = [],
        canManage = false,
        secretFeature = null,
        requiresProof = false,
        rejectionReason = null,
        serialNumber = null,
        reportedImei = null,
        reportedImeiFormatted = null,
        imeiUnreadable = false,
        imeiVerifiedAt = null,
        photoBlurred = false,
        photoSensitive = false,
        piiDetected = false,
        piiStatus = 'none',
        piiReasons = [],
        piiCheckedAt = null,
        piiCheckError = null,
    } = usePage().props;
    const [showMatch, setShowMatch] = useState(false);
    const [matches, setMatches] = useState([]);
    const [loadingMatch, setLoadingMatch] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [toast, setToast] = useState({ show: false, message: '', type: '' });
    const [selectedImage, setSelectedImage] = useState(null);
    const [claimLoading, setClaimLoading] = useState(false);
    const [showClaimModal, setShowClaimModal] = useState(false);
    const [selectedLostId, setSelectedLostId] = useState(null);
    const [claimProof, setClaimProof] = useState('');
    const [claimSerial, setClaimSerial] = useState('');
    const [showReceiveModal, setShowReceiveModal] = useState(false);
    const [serialInput, setSerialInput] = useState('');
    const [privacyLoading, setPrivacyLoading] = useState(false);

    // ID laporan hilang yang dibawa dari halaman Pencocokan (?lost_report_id=XX)
    const lostReportIdFromUrl = typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('lost_report_id')
        : null;

    const { auth } = usePage().props;
    const user = auth?.user;
    const isOwner = user && report.user_id === user.id;
    const isAdmin = user?.role === 'super_admin' || user?.role === 'admin_kelurahan';

    const { delete: destroy, processing } = useForm();

    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: '', type: '' }), 3000);
    };

    const formatDate = (date) => new Date(date).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });

    const formatRelativeTime = (date) => {
        const diff = new Date() - new Date(date);
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);
        if (minutes < 1) return 'Baru saja';
        if (minutes < 60) return `${minutes} menit lalu`;
        if (hours < 24) return `${hours} jam lalu`;
        return `${days} hari lalu`;
    };

    const checkMatching = async () => {
        setLoadingMatch(true);
        try {
            const response = await fetch(`/api/reports/${report.id}/match`, { credentials: 'include' });
            const data = await response.json();
            setMatches(data);
            setShowMatch(true);
            if (data.length === 0) showToast('Belum ditemukan barang yang cocok', 'info');
        } catch (error) {
            showToast('Gagal mencari kecocokan', 'error');
        } finally {
            setLoadingMatch(false);
        }
    };

    const handleDelete = () => {
        destroy(`/reports/${report.id}`, {
            onSuccess: () => { showToast('Laporan berhasil dihapus', 'success'); setTimeout(() => { window.location.href = '/reports'; }, 500); },
            onError: () => showToast('Gagal menghapus laporan', 'error'),
        });
    };

    const handleClaim = async (targetReportId, itemName, lostReportId = null) => {
        const confirmMsg = itemName
            ? `Anda yakin ingin mengklaim "${itemName}"? Admin akan memproses permintaan Anda.`
            : 'Anda yakin ingin mengklaim barang ini? Admin akan memproses permintaan Anda.';

        if (confirm(confirmMsg)) {
            setClaimLoading(true);
            try {
                const response = await fetch(`/claims/${targetReportId}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content },
                    credentials: 'include',
                    body: JSON.stringify({ lost_report_id: lostReportId }),
                });
                const data = await response.json();
                if (response.ok) {
                    showToast('Permintaan klaim berhasil dikirim!', 'success');
                    setShowMatch(false);
                } else {
                    showToast(data.message || 'Gagal mengirim klaim', 'error');
                }
            } catch (error) {
                showToast('Terjadi kesalahan', 'error');
            } finally {
                setClaimLoading(false);
            }
        }
    };

    const openClaimModal = () => {
        // Kalau datang dari halaman Pencocokan (?lost_report_id=XX), langsung terpilih
        const preselect = lostReportIdFromUrl ? Number(lostReportIdFromUrl) : null;
        const valid = myLostReports.some((r) => r.id === preselect);
        setSelectedLostId(valid ? preselect : null);
        setClaimProof('');
        setClaimSerial('');
        setShowClaimModal(true);
    };

    const submitClaim = async () => {
        if (!selectedLostId) {
            showToast('Pilih laporan barang hilang Anda terlebih dahulu', 'error');
            return;
        }
        if (report.category === 'Elektronik' && claimSerial.trim().length < 5) {
            showToast('Isi nomor seri/IMEI perangkat', 'error');
            return;
        }
        if (report.category === 'Elektronik' && !isValidImei(claimSerial)) {
            showToast(imeiErrorMessage(claimSerial), 'error');
            return;
        }
        if (requiresProof && claimProof.trim().length < 5) {
            showToast('Sebutkan ciri khusus barang yang hanya Anda ketahui', 'error');
            return;
        }
        setClaimLoading(true);
        try {
            const response = await fetch(`/claims/${report.id}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content,
                },
                credentials: 'include',
                body: JSON.stringify({ lost_report_id: selectedLostId, claimant_proof: claimProof, claimant_serial: claimSerial }),
            });
            const data = await response.json();
            if (response.ok) {
                showToast('Permintaan klaim berhasil dikirim!', 'success');
                setShowClaimModal(false);
            } else {
                showToast(data.message || 'Gagal mengirim klaim', 'error');
            }
        } catch (error) {
            showToast('Terjadi kesalahan', 'error');
        } finally {
            setClaimLoading(false);
        }
    };

    const receiveItem = () => {
        // Barang elektronik: nomor seri harus IMEI yang sah (15 digit + checksum)
        if (report.category === 'Elektronik' && !isValidImei(serialInput)) {
            showToast(imeiErrorMessage(serialInput), 'error');
            return;
        }

        router.put(`/admin/reports/${report.id}/receive`, { serial_number: serialInput }, {
            preserveScroll: true,
            onSuccess: (page) => {
                const f = page.props.flash || {};
                showToast(f.warning || f.error || f.success || 'Penerimaan barang dicatat',
                    f.error ? 'error' : (f.warning ? 'info' : 'success'));
                if (!f.error) setShowReceiveModal(false);
            },
        });
    };

    // Admin mengoreksi hasil deteksi data pribadi (samarkan / buka samaran)
    const updatePrivacy = (mode) => {
        setPrivacyLoading(true);
        router.put(`/admin/reports/${report.id}/privacy/${mode}`, {}, {
            preserveScroll: true,
            onSuccess: (page) => {
                const f = page.props.flash || {};
                showToast(f.error || f.success || 'Status privasi foto diperbarui', f.error ? 'error' : 'success');
            },
            onError: () => showToast('Gagal memperbarui status privasi foto', 'error'),
            onFinish: () => setPrivacyLoading(false),
        });
    };

    // Pemilik/admin berwenang melihat foto asli; yang lain melihat versi buram
    const photoSrc = report.has_original_photo && report.can_view_original
        ? `/reports/${report.id}/photo-original`
        : (report.photo ? `/storage/${report.photo}` : null);

    const isLost = report.type === 'lost';
    const statusConfig = {
        pending: { label: 'Menunggu Verifikasi', bg: 'bg-amber-100', text: 'text-amber-800', dot: 'bg-amber-500' },
        verified: { label: 'Terverifikasi', bg: 'bg-blue-100', text: 'text-blue-800', dot: 'bg-blue-600' },
        resolved: { label: 'Selesai', bg: 'bg-emerald-100', text: 'text-emerald-800', dot: 'bg-emerald-600' },
        matched: { label: 'Serah Terima', bg: 'bg-indigo-100', text: 'text-indigo-800', dot: 'bg-indigo-600' },
        expired: { label: 'Kedaluwarsa', bg: 'bg-amber-100', text: 'text-amber-800', dot: 'bg-amber-600' },
        rejected: { label: 'Ditolak', bg: 'bg-rose-100', text: 'text-rose-800', dot: 'bg-rose-600' },
    }[report.status] || { label: report.status, bg: 'bg-slate-100', text: 'text-slate-700', dot: 'bg-slate-400' };

    return (
        <AuthenticatedLayout>
            <Head title={report?.item_name || 'Detail Laporan'} />
            {/* Toast */}
            {toast.show && (
                <div className="fixed top-5 right-5 z-50" style={{ animation: 'slideIn 0.3s ease-out' }}>
                    <div className={`rounded-xl shadow-lg px-4 py-3 flex items-center gap-3 border ${
                        toast.type === 'success' ? 'bg-green-50 border-green-200' :
                        toast.type === 'error' ? 'bg-red-50 border-red-200' : 'bg-blue-50 border-blue-200'
                    }`}>
                        <span className={`text-sm font-semibold ${toast.type === 'success' ? 'text-green-800' : toast.type === 'error' ? 'text-red-800' : 'text-blue-800'}`}>
                            {toast.message}
                        </span>
                    </div>
                </div>
            )}

            {/* Modal: catat penerimaan barang elektronik (nomor seri/IMEI) */}
            {showReceiveModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
                        <h3 className="text-lg font-bold text-gray-900 mb-1">Catat Barang Diterima</h3>
                        <p className="text-gray-500 text-sm mb-4">
                            Baca nomor seri atau IMEI langsung dari <strong>fisik perangkat</strong> (bukan dari pengakuan penemu).
                            {report.category === 'Elektronik' && (
                                <span className="block mt-2 text-xs text-gray-600 bg-blue-50 border border-blue-200 rounded-lg p-2">
                                    💡 Untuk barang elektronik, isi IMEI 15 digit yang sah. Nilainya akan dibandingkan otomatis dengan yang dilaporkan penemu — kalau berbeda, sistem memberi peringatan.
                                </span>
                            )}
                        </p>
                        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                            Nomor seri / IMEI <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            inputMode="numeric"
                            value={serialInput}
                            onChange={(e) => setSerialInput(e.target.value.replace(/[^\d\s-]/g, ''))}
                            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-mono focus:ring-2 focus:ring-[#185FA5]"
                            placeholder="Mis. 352099001761481 (15 digit)"
                        />
                        {serialInput && report.category === 'Elektronik' && (
                            <p className={`text-xs mt-1.5 ${isValidImei(serialInput) ? 'text-green-600' : 'text-red-500'}`}>
                                {isValidImei(serialInput)
                                    ? `✓ Checksum valid — dibaca sebagai ${formatImei(serialInput)}`
                                    : imeiErrorMessage(serialInput)}
                            </p>
                        )}
                        <div className="flex gap-3 justify-end mt-5">
                            <button onClick={() => setShowReceiveModal(false)} className="px-4 py-2 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition text-sm font-semibold">
                                Batal
                            </button>
                            <button onClick={receiveItem} className="px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 transition text-sm font-bold">
                                Simpan Penerimaan
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Modal */}
            {showDeleteModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
                        <h3 className="text-lg font-bold text-gray-900 mb-2">Hapus Laporan</h3>
                        <p className="text-gray-500 text-sm mb-6">Apakah Anda yakin ingin menghapus laporan "<strong>{report.item_name}</strong>"? Tindakan ini tidak dapat dibatalkan.</p>
                        <div className="flex gap-3 justify-end">
                            <button onClick={() => setShowDeleteModal(false)} className="px-4 py-2 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition text-sm font-semibold">Batal</button>
                            <button onClick={handleDelete} disabled={processing} className="px-4 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition text-sm font-semibold disabled:opacity-50">
                                {processing ? 'Menghapus...' : 'Ya, Hapus'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Lightbox */}
            {selectedImage && (
                <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center cursor-pointer" onClick={() => setSelectedImage(null)}>
                    <img src={selectedImage} alt="Full size" className="max-w-full max-h-full object-contain p-4" />
                    <button className="absolute top-4 right-4 text-white text-3xl hover:text-gray-300">✕</button>
                </div>
            )}

            <div className="min-h-screen bg-[#FAF9F7]">
                <div className="w-full px-6 sm:px-10 lg:px-12 py-8 sm:py-10">

                    {/* Breadcrumb + Editorial Header */}
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-neutral-200 mb-8">
                        <div>
                            <nav className="flex items-center gap-1.5 text-xs text-neutral-500 mb-2">
                                <Link href="/reports" className="hover:text-neutral-950 transition">Laporan</Link>
                                <span>/</span>
                                <span>{isLost ? 'Barang Hilang' : 'Barang Temuan'}</span>
                                <span>/</span>
                                <span className="text-neutral-950 font-semibold tabular-nums">#{report.id}</span>
                            </nav>
                            <h1 className="text-2xl sm:text-3xl font-semibold text-neutral-950 tracking-[-0.025em]">Detail Laporan</h1>
                        </div>
                        <div className="flex items-center gap-2.5">
                            {/* Status badge */}
                            <span className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold ${statusConfig.bg} ${statusConfig.text}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot}`}></span>
                                {statusConfig.label}
                            </span>
                            {/* Share */}
                            <button
                                onClick={() => { navigator.clipboard.writeText(window.location.href); showToast('Link disalin!', 'success'); }}
                                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-white border border-neutral-300 rounded-full text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition"
                            >
                                <span className="material-symbols-outlined text-[15px]">share</span>
                                Bagikan
                            </button>
                        </div>
                    </div>

                    {/* Main Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

                        {/* LEFT: Foto + Detail */}
                        <div className="lg:col-span-2 space-y-5">

                            {/* Photo Card */}
                            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                                {/* Foto besar */}
                                <div className="relative h-80 md:h-96 overflow-hidden bg-gray-100 group cursor-pointer"
                                    onClick={() => photoSrc && setSelectedImage(photoSrc)}>
                                    {photoSrc ? (
                                        <img
                                            src={photoSrc}
                                            alt={report.item_name}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <div className="text-center">
                                                <div className="text-7xl mb-3">{isLost ? '🔍' : '📦'}</div>
                                                <p className="text-gray-400 text-sm">Tidak ada foto</p>
                                            </div>
                                        </div>
                                    )}
                                    {photoSrc && (
                                        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/40 to-transparent p-4">
                                            <p className="text-white text-xs opacity-80">Klik untuk memperbesar</p>
                                        </div>
                                    )}
                                </div>

                                {/* Detail konten */}
                                <div className="p-5 space-y-5">
                                    {/* Type badge + nama */}
                                    <div className="flex flex-wrap gap-2 mb-3">
                                        <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${isLost ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                            <span className={`w-2 h-2 rounded-full ${isLost ? 'bg-red-500' : 'bg-green-500'}`}></span>
                                            {isLost ? 'Barang Hilang' : 'Barang Temuan'}
                                        </span>
                                        {report.category && (
                                            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-blue-50 text-blue-600 border border-blue-100">
                                                {report.category}
                                            </span>
                                        )}
                                        {report.color && (
                                            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-orange-50 text-orange-600 border border-orange-100">
                                                <span className="w-3 h-3 rounded-full border border-orange-200" style={{ backgroundColor: report.color.toLowerCase() }}></span>
                                                {report.color}
                                            </span>
                                        )}
                                    </div>

                                    {report.photo_sensitive && !(report.has_original_photo && report.can_view_original) && (
                                        <div className="flex gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                                            <span className="material-symbols-outlined text-slate-500 text-lg">visibility_off</span>
                                            <p className="text-xs text-slate-600 leading-relaxed">
                                                Foto disamarkan otomatis untuk melindungi data pribadi pemilik barang. Admin kelurahan melihat foto aslinya saat verifikasi.
                                            </p>
                                        </div>
                                    )}

                                    <h2 className="text-2xl font-black text-gray-900">{report.item_name}</h2>

                                    {report.description && (
                                        <p className="text-gray-600 leading-relaxed text-sm">{report.description}</p>
                                    )}

                                    <hr className="border-gray-200 border" />

                                    {/* ⭐ PETA LOKASI - TAMBAHKAN DI SINI ⭐ */}
                                    <div className="mt-2">
                                        <p className="text-xs text-gray-400 mb-2 flex items-center gap-1.5">
                                            <svg className="w-3.5 h-3.5 text-[#185FA5]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                            </svg>
                                            Lokasi di Peta
                                        </p>
                                        <PetaSambikerepView
                                            latitude={report.latitude}
                                            longitude={report.longitude}
                                            itemName={report.item_name}
                                        />
                                    </div>

                                    {/* Info grid */}
                                    <div className="grid grid-cols-2 gap-4">
                                        {/* Lokasi Terakhir */}
                                        <div className="flex items-start gap-3">
                                            <div className="w-9 h-9 rounded-xl bg-[#EAF1FF] flex items-center justify-center flex-shrink-0">
                                                <svg className="w-4 h-4 text-[#185FA5]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-400 mb-0.5">Lokasi Terakhir</p>
                                                <p className="text-sm font-semibold text-gray-800">{report.location}</p>
                                            </div>
                                        </div>
                                        
                                        {/* ⭐ Kelurahan - TAMBAHKAN DI SINI ⭐ */}
                                        {report.region && (
                                            <div className="flex items-start gap-3">
                                                <div className="w-9 h-9 rounded-xl bg-[#EAF1FF] flex items-center justify-center flex-shrink-0">
                                                    <svg className="w-4 h-4 text-[#185FA5]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" /></svg>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-gray-400 mb-0.5">Kelurahan</p>
                                                    <p className="text-sm font-semibold text-gray-800">{report.region.name}</p>
                                                </div>
                                            </div>
                                        )}
                                        
                                        {/* Tanggal Kejadian */}
                                        <div className="flex items-start gap-3">
                                            <div className="w-9 h-9 rounded-xl bg-[#EAF1FF] flex items-center justify-center flex-shrink-0">
                                                <svg className="w-4 h-4 text-[#185FA5]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-400 mb-0.5">Tanggal Kejadian</p>
                                                <p className="text-sm font-semibold text-gray-800">{formatDate(report.date)}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* RIGHT: Sidebar */}
                        <div className="space-y-4">

                            {/* Pelapor Card */}
                            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
                                <p className="text-xs font-black text-gray-400 uppercase tracking-wider">Pelapor</p>
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-2xl bg-[#185FA5] flex items-center justify-center text-white font-black text-lg flex-shrink-0">
                                        {report.user?.name?.charAt(0)?.toUpperCase() || '?'}
                                    </div>
                                    <div>
                                        <p className="font-bold text-gray-900 text-sm">{report.user?.name || 'Unknown'}</p>
                                        <p className="text-xs text-gray-400">
                                            {report.user?.role === 'super_admin' ? 'Super Admin' 
                                            : report.user?.role === 'admin_kelurahan' ? 'Admin Kelurahan' 
                                            : 'Warga'}
                                        </p>
                                    </div>
                                </div>

                                {/* Action buttons */}
                                <div className="space-y-2 pt-1">
                                    {/* Info: laporan hilang belum diverifikasi */}
                                    {isLost && canManage && report.status === 'pending' && (
                                        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                                            Pencocokan bisa dilakukan setelah laporan ini diverifikasi admin kelurahan.
                                        </p>
                                    )}

                                    {/* Cari Kecocokan */}
                                    {isLost && canManage && report.status === 'verified' && (
                                        <button
                                            onClick={checkMatching}
                                            disabled={loadingMatch}
                                            className="w-full py-2.5 bg-[#185FA5] text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#134d87] transition disabled:opacity-50"
                                        >
                                            {loadingMatch ? (
                                                <><svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> Mencari...</>
                                            ) : (
                                                <><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg> Cari Kecocokan</>
                                            )}
                                        </button>
                                    )}

                                    {/* Klaim */}
                                    {!isLost && !isOwner && report.status === 'verified' && (
                                        <button
                                            onClick={openClaimModal}
                                            disabled={claimLoading}
                                            className="w-full py-2.5 bg-green-600 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-green-700 transition disabled:opacity-50"
                                        >
                                            {claimLoading ? 'Memproses...' : '📦 Klaim Barang Ini'}
                                        </button>
                                    )}

                                    {/* Tebus: masa klaim sudah habis, tapi barang masih di kantor kelurahan */}
                                    {!isLost && !isOwner && report.status === 'expired' && (
                                        <button
                                            onClick={openClaimModal}
                                            disabled={claimLoading}
                                            className="w-full py-2.5 bg-amber-600 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-amber-700 transition disabled:opacity-50"
                                        >
                                            {claimLoading ? 'Memproses...' : '📦 Tebus Barang Ini'}
                                        </button>
                                    )}

                                    {/* Tindak lanjut barang temuan yang masa klaimnya habis (admin) */}
                                    {!isLost && canManage && report.status === 'expired' && !report.released_at && (
                                        <Link
                                            href={`/admin/reports/${report.id}/followup`}
                                            className="w-full py-2.5 border border-amber-200 text-amber-700 rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-amber-50 transition"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                                            Catat Berita acara Tindak Lanjut
                                        </Link>
                                    )}

                                    {/* Edit */}
                                    {canManage && !['resolved', 'matched'].includes(report.status) && (
                                        <Link
                                            href={`/reports/${report.id}/edit`}
                                            className="w-full py-2.5 border border-gray-200 text-gray-700 rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-gray-50 transition"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                                            Edit Laporan
                                        </Link>
                                    )}

                                    {/* Hapus */}
                                    {canManage && (
                                        <button
                                            onClick={() => setShowDeleteModal(true)}
                                            className="w-full py-2.5 border border-red-200 text-red-600 rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-red-50 transition"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                            Hapus Laporan
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Alasan penolakan (pemilik & admin wilayah) */}
                            {report.status === 'rejected' && canManage && (
                                <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
                                    <p className="text-xs font-black text-red-700 uppercase tracking-wider mb-1">Laporan Ditolak</p>
                                    <p className="text-sm text-red-800 break-words">{rejectionReason || 'Tidak ada alasan yang dicantumkan.'}</p>
                                    {isOwner && (
                                        <p className="text-xs text-red-600 mt-2">
                                            Perbaiki laporan lewat tombol Edit, lalu laporan akan diajukan ulang untuk diverifikasi.
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Penyimpanan barang temuan + ciri rahasia */}                            {!isLost && (
                                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
                                    <p className="text-xs font-black text-gray-400 uppercase tracking-wider">Penyimpanan Barang</p>

                                    {report.received_at ? (
                                        <div className="flex gap-2.5 p-3 rounded-xl bg-green-50 border border-green-200">
                                            <span className="material-symbols-outlined text-green-600 text-lg">inventory</span>
                                            <p className="text-xs text-green-800 leading-relaxed">
                                                Tersimpan di <strong>kantor {report.region?.name || 'kelurahan'}</strong> sejak {formatDate(report.received_at)}.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="flex gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200">
                                            <span className="material-symbols-outlined text-amber-600 text-lg">home_work</span>
                                            <p className="text-xs text-amber-800 leading-relaxed">
                                                Barang belum tercatat diterima di kantor {report.region?.name || 'kelurahan'}. Penemu diminta menyerahkan barang setelah laporan diverifikasi.
                                            </p>
                                        </div>
                                    )}

                                    {isAdmin && canManage && report.status === 'verified' && !report.received_at && (
                                        <button
                                            onClick={() => (report.category === 'Elektronik' ? setShowReceiveModal(true) : receiveItem())}
                                            className="w-full py-2.5 bg-green-600 text-white rounded-xl font-bold text-sm hover:bg-green-700 transition"
                                        >
                                            Catat Barang Diterima
                                        </button>
                                    )}

                                    {/* Masa klaim barang temuan */}
                                    {report.claim_deadline && (
                                        <div className={`flex gap-2.5 p-3 rounded-xl border ${
                                            report.status === 'expired'
                                                ? 'bg-amber-50 border-amber-200'
                                                : 'bg-slate-50 border-slate-200'
                                        }`}>
                                            <span className={`material-symbols-outlined text-lg ${
                                                report.status === 'expired' ? 'text-amber-600' : 'text-slate-500'
                                            }`}>
                                                {report.status === 'expired' ? 'hourglass_top' : 'schedule'}
                                            </span>
                                            <div>
                                                <p className={`text-xs font-bold ${
                                                    report.status === 'expired' ? 'text-amber-800' : 'text-slate-700'
                                                }`}>
                                                    {report.status === 'expired'
                                                        ? 'Masa klaim habis - menunggu tindak lanjut'
                                                        : 'Masa klaim aktif'}
                                                </p>
                                                <p className={`text-xs mt-1 leading-relaxed ${
                                                    report.status === 'expired' ? 'text-amber-700' : 'text-slate-600'
                                                }`}>
                                                    {report.status === 'expired' ? (
                                                        <>
                                                            Barang <strong>bukan</strong> hilang dan <strong>bukan</strong> milik negara.
                                                            Barang masih tersimpan di kantor kelurahan dan pemilik aslinya
                                                            masih bisa menebusnya sampai barang benar-benar dilepas.
                                                        </>
                                                    ) : (
                                                        <>
                                                            Pemilik bisa mengklaim sampai{' '}
                                                            <strong>{formatDate(report.claim_deadline)}</strong>.
                                                        </>
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    {/* Nomor seri / IMEI — tiga sumber: dilaporkan, dibaca admin, diverifikasi */}
                                    {(canManage && (reportedImei || imeiUnreadable || serialNumber)) && (
                                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1">
                                                <span className="material-symbols-outlined text-sm">numbers</span>
                                                Nomor Seri / IMEI
                                            </p>

                                            <div className="space-y-1.5">
                                                <div className="flex items-start justify-between gap-2">
                                                    <span className="text-xs text-slate-500">Dilaporkan pelapor</span>
                                                    <span className="text-sm font-mono text-slate-800 text-right break-all">
                                                        {reportedImeiFormatted || (imeiUnreadable ? 'Tidak bisa dibaca' : '—')}
                                                    </span>
                                                </div>

                                                <div className="flex items-start justify-between gap-2">
                                                    <span className="text-xs text-slate-500">Dibaca admin (fisik)</span>
                                                    <span className="text-sm font-mono text-slate-800 text-right break-all">
                                                        {formatImei(serialNumber) || '—'}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Peringatan kalau angka berbeda */}
                                            {reportedImei && serialNumber && formatImei(reportedImei) !== formatImei(serialNumber) && (
                                                <div className="flex gap-2 p-2 rounded-lg bg-amber-50 border border-amber-200">
                                                    <span className="material-symbols-outlined text-amber-600 text-sm">warning</span>
                                                    <p className="text-[11px] text-amber-800 leading-relaxed">
                                                        ⚠️ Nomor seri yang dibaca admin <strong>BERBEDA</strong> dengan yang dilaporkan pelapor. Mohon verifikasi ulang sebelum menyetujui klaim.
                                                    </p>
                                                </div>
                                            )}

                                            {reportedImei && serialNumber && formatImei(reportedImei) === formatImei(serialNumber) && (
                                                <div className="flex gap-2 p-2 rounded-lg bg-green-50 border border-green-200">
                                                    <span className="material-symbols-outlined text-green-600 text-sm">verified</span>
                                                    <p className="text-[11px] text-green-800 leading-relaxed">
                                                        ✅ Nomor seri <strong>cocok</strong> dengan yang dilaporkan pelapor.
                                                    </p>
                                                </div>
                                            )}

                                            {imeiVerifiedAt && (
                                                <p className="text-[10px] text-slate-400">Diverifikasi admin pada {formatDate(imeiVerifiedAt)}</p>
                                            )}
                                        </div>
                                    )}

                                    {/* Privasi foto: hasil deteksi data pribadi otomatis + koreksi admin */}
                                    {(piiDetected || piiStatus !== 'none' || photoBlurred || photoSensitive) && (
                                        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                                            <p className="text-[10px] font-black text-amber-700 uppercase tracking-wider flex items-center gap-1">
                                                <span className="material-symbols-outlined text-sm">privacy_tip</span>
                                                Privasi Foto
                                            </p>

                                            {photoSensitive ? (
                                                <p className="text-[11px] text-amber-800 leading-relaxed">
                                                    🔒 Foto disamarkan otomatis karena kategori <strong>{report.category}</strong> berisi data sensitif. Foto asli disimpan di server dan hanya bisa dilihat pemilik laporan &amp; admin.
                                                </p>
                                            ) : photoBlurred ? (
                                                <p className="text-[11px] text-amber-800 leading-relaxed">
                                                    🔒 Foto disamarkan otomatis karena terdeteksi memuat data pribadi. Foto asli disimpan di server dan hanya bisa dilihat pemilik laporan &amp; admin.
                                                </p>
                                            ) : (
                                                <p className="text-[11px] text-green-800 leading-relaxed">
                                                    ✅ Tidak ada data pribadi yang terdeteksi. Foto tampil normal.
                                                </p>
                                            )}

                                            {piiReasons?.length > 0 && (
                                                <ul className="space-y-0.5">
                                                    {piiReasons.map((r, i) => (
                                                        <li key={i} className="text-[11px] text-amber-800">• {r}</li>
                                                    ))}
                                                </ul>
                                            )}

                                            {piiCheckError && (
                                                <p className="text-[11px] text-red-700">⚠️ {piiCheckError}</p>
                                            )}

                                            {piiCheckedAt && (
                                                <p className="text-[10px] text-amber-600/70">Diperiksa otomatis pada {formatDate(piiCheckedAt)}</p>
                                            )}

                                            {/* Koreksi admin untuk hasil deteksi yang keliru */}
                                            {isAdmin && canManage && (
                                                <div className="flex gap-2 pt-1">
                                                    {!photoBlurred && (
                                                        <button
                                                            onClick={() => updatePrivacy('blur')}
                                                            disabled={privacyLoading}
                                                            className="flex-1 px-3 py-1.5 bg-amber-600 text-white rounded-lg text-xs font-bold hover:bg-amber-700 transition disabled:opacity-50"
                                                        >
                                                            Samarkan foto
                                                        </button>
                                                    )}
                                                    {photoBlurred && !photoSensitive && (
                                                        <button
                                                            onClick={() => updatePrivacy('unblur')}
                                                            disabled={privacyLoading}
                                                            className="flex-1 px-3 py-1.5 bg-white border border-amber-300 text-amber-700 rounded-lg text-xs font-bold hover:bg-amber-50 transition disabled:opacity-50"
                                                        >
                                                            Buka samaran
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {canManage && secretFeature && (
                                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1">
                                                <span className="material-symbols-outlined text-sm">lock</span>
                                                Ciri khusus (rahasia)
                                            </p>
                                            <p className="text-sm text-slate-800 mt-1 break-words">{secretFeature}</p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Status Timeline Card */}
                            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                                <p className="text-xs font-black text-gray-400 uppercase tracking-wider mb-4">Status Laporan</p>
                                <div className="relative space-y-4 pl-2">
                                    <div className="absolute left-[17px] top-2 bottom-2 w-0.5 bg-gray-100"></div>

                                    {/* Step 1: Dibuat */}
                                    <div className="flex gap-3 items-start">
                                        <div className="w-7 h-7 rounded-full bg-[#185FA5] flex items-center justify-center z-10 flex-shrink-0 shadow-sm">
                                            <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-gray-800">Laporan Dibuat</p>
                                            <p className="text-xs text-gray-400">{formatDate(report.created_at)} • Oleh {report.user?.name}</p>
                                        </div>
                                    </div>

                                    {/* Step 2: Verifikasi */}
                                    <div className="flex gap-3 items-start">
                                        <div className={`w-7 h-7 rounded-full flex items-center justify-center z-10 flex-shrink-0 shadow-sm ${['verified', 'matched', 'resolved'].includes(report.status) ? 'bg-[#185FA5]' : 'bg-gray-100 border border-gray-200'}`}>
                                            {['verified', 'matched', 'resolved'].includes(report.status) ? (
                                                <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                            ) : (
                                                <div className="w-2 h-2 rounded-full bg-gray-300"></div>
                                            )}
                                        </div>
                                        <div className={['verified', 'matched', 'resolved'].includes(report.status) ? '' : 'opacity-40'}>
                                            <p className="text-sm font-bold text-gray-800">Diverifikasi Admin</p>
                                            <p className="text-xs text-gray-400">{report.status === 'pending' ? 'Menunggu verifikasi...' : formatRelativeTime(report.updated_at)}</p>
                                        </div>
                                    </div>

                                    {/* Step 3: Selesai */}
                                    <div className="flex gap-3 items-start">
                                        <div className={`w-7 h-7 rounded-full flex items-center justify-center z-10 flex-shrink-0 shadow-sm ${report.status === 'resolved' ? 'bg-green-500' : 'bg-gray-100 border border-gray-200'}`}>
                                            {report.status === 'resolved' ? (
                                                <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                            ) : (
                                                <div className="w-2 h-2 rounded-full bg-gray-300"></div>
                                            )}
                                        </div>
                                        <div className={report.status === 'resolved' ? '' : 'opacity-40'}>
                                            <p className="text-sm font-bold text-gray-800">Selesai / Ditemukan</p>
                                            <p className="text-xs text-gray-400">{report.status === 'resolved' ? formatRelativeTime(report.updated_at) : 'Menunggu update...'}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Tips Card */}
                            <div className="bg-[#EAF1FF] border border-blue-100 rounded-2xl p-4 flex gap-3">
                                <svg className="w-4 h-4 text-[#185FA5] flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                <p className="text-xs text-[#185FA5] leading-relaxed">
                                    <strong>Tips:</strong> Selalu gunakan fitur resmi untuk berkoordinasi. Jangan bagikan nomor telepon pribadi di deskripsi publik.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>


            {/* Modal Pilih Laporan Hilang untuk Klaim */}
            {showClaimModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-start gap-3">
                            <div>
                                <h3 className="text-lg font-bold text-gray-900">Klaim "{report.item_name}"</h3>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Pilih laporan barang hilang Anda yang ingin dikaitkan dengan klaim ini.
                                </p>
                            </div>
                            <button
                                onClick={() => setShowClaimModal(false)}
                                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 text-xl leading-none flex-shrink-0"
                            >
                                ×
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto space-y-3">
                            {myLostReports.length === 0 ? (
                                <div className="text-center py-6">
                                    <div className="text-5xl mb-3">🔍</div>
                                    <h4 className="font-bold text-gray-900 mb-1">Belum Ada Laporan Hilang Terverifikasi</h4>
                                    <p className="text-gray-500 text-sm mb-4">
                                        Untuk mengklaim barang, Anda harus punya laporan barang hilang yang sudah diverifikasi admin kelurahan.
                                    </p>
                                    <Link
                                        href="/reports/create"
                                        className="inline-block px-5 py-2.5 bg-[#185FA5] text-white rounded-xl font-bold text-sm hover:bg-[#134d87] transition"
                                    >
                                        Buat Laporan Hilang
                                    </Link>
                                </div>
                            ) : (
                                myLostReports.map((lost) => (
                                    <button
                                        key={lost.id}
                                        type="button"
                                        onClick={() => setSelectedLostId(lost.id)}
                                        className={`w-full flex items-center gap-3 p-3 rounded-xl border-2 text-left transition ${
                                            selectedLostId === lost.id
                                                ? 'border-[#185FA5] bg-[#EAF1FF]'
                                                : 'border-gray-200 bg-white hover:border-gray-300'
                                        }`}
                                    >
                                        <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                                            {lost.photo ? (
                                                <img
                                                    src={`/storage/${lost.photo}`}
                                                    alt={lost.item_name}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-2xl">🔍</div>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-bold text-sm text-gray-900 truncate">{lost.item_name}</p>
                                            <p className="text-xs text-gray-500 truncate">
                                                {lost.category || '-'} • {lost.color || '-'}
                                            </p>
                                            <p className="text-xs text-gray-400 truncate">
                                                📍 {lost.location} • {formatDate(lost.date)}
                                            </p>
                                        </div>
                                        <div
                                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                                                selectedLostId === lost.id ? 'border-[#185FA5] bg-[#185FA5]' : 'border-gray-300'
                                            }`}
                                        >
                                            {selectedLostId === lost.id && <div className="w-2 h-2 rounded-full bg-white"></div>}
                                        </div>
                                    </button>
                                ))
                            )}
                        </div>

                        {report.category === 'Elektronik' && myLostReports.length > 0 && (
                            <div className="px-6 pb-3 pt-3 border-t border-gray-100">
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                                    Nomor seri / IMEI perangkat <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    value={claimSerial}
                                    onChange={(e) => setClaimSerial(e.target.value.replace(/[^\d\s-]/g, ''))}
                                    maxLength="25"
                                    placeholder="352099001761481 (15 digit)"
                                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-mono focus:ring-2 focus:ring-[#185FA5]"
                                />
                                {claimSerial && (
                                    <p className={`text-[11px] mt-1 ${isValidImei(claimSerial) ? 'text-green-600' : 'text-red-500'}`}>
                                        {isValidImei(claimSerial)
                                            ? `✓ Checksum valid — dibaca sebagai ${formatImei(claimSerial)}`
                                            : imeiErrorMessage(claimSerial)}
                                    </p>
                                )}
                                <p className="text-[11px] text-gray-400 mt-1">
                                    Tidak hafal? Cek kotak, nota pembelian, atau akun Google/Apple. Admin mencocokkan dengan catatan dari fisik perangkat.
                                </p>
                            </div>
                        )}

                        {requiresProof && myLostReports.length > 0 && (
                            <div className="px-6 pb-4 pt-3 border-t border-gray-100">
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                                    Ciri khusus barang ini <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    value={claimProof}
                                    onChange={(e) => setClaimProof(e.target.value)}
                                    rows="3"
                                    maxLength="500"
                                    placeholder="Sebutkan ciri yang hanya pemilik tahu, mis. wallpaper HP, isi dompet, goresan/stiker di bagian dalam"
                                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#185FA5] resize-none"
                                />
                                <p className="text-[11px] text-gray-400 mt-1">
                                    Jawaban Anda dibandingkan admin dengan catatan penemu. Jangan menebak.
                                </p>
                            </div>
                        )}

                        {myLostReports.length > 0 && (
                            <div className="px-6 py-4 border-t border-gray-100 flex gap-3 justify-end">
                                <button
                                    onClick={() => setShowClaimModal(false)}
                                    className="px-4 py-2 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition text-sm font-semibold"
                                >
                                    Batal
                                </button>
                                <button
                                    onClick={submitClaim}
                                    disabled={claimLoading || !selectedLostId}
                                    className="px-5 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 transition text-sm font-bold disabled:opacity-50"
                                >
                                    {claimLoading ? 'Memproses...' : 'Kirim Klaim'}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}


            {/* Modal Hasil Pencocokan */}
            {showMatch && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                            <h2 className="text-xl font-bold text-gray-900">Hasil Pencocokan</h2>
                            <button onClick={() => setShowMatch(false)} className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-gray-100 transition text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
                        </div>
                        <div className="p-6 overflow-y-auto max-h-[calc(85vh-80px)]">
                            <p className="text-gray-500 text-sm mb-5">
                                {matches.length > 0
                                    ? `Kami menemukan ${matches.length} barang yang memiliki kemiripan sangat tinggi dengan laporan Anda.`
                                    : 'Belum ditemukan barang yang cocok dengan laporan Anda.'}
                            </p>

                            {matches.length === 0 ? (
                                <div className="text-center py-10">
                                    <div className="text-5xl mb-3">🔍</div>
                                    <h3 className="font-bold text-gray-900 mb-1">Belum Ada Kecocokan</h3>
                                    <p className="text-gray-400 text-sm">Kami akan memberi tahu jika ada kecocokan baru.</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {matches.map((match) => (
                                        <div key={match.id} className={`rounded-2xl p-5 border ${
                                            match.match_score >= 80 ? 'bg-green-50/50 border-green-200' :
                                            match.match_score >= 60 ? 'bg-yellow-50/50 border-yellow-200' : 'bg-gray-50/50 border-gray-200'
                                        }`}>
                                            <div className="flex gap-4">
                                                {/* Foto */}
                                                <div className="w-20 h-20 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
                                                    {match.photo ? (
                                                        <img src={`/storage/${match.photo}`} alt={match.item_name} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-2xl">📦</div>
                                                    )}
                                                </div>

                                                {/* Info */}
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                                                        <h3 className="font-bold text-gray-900">{match.item_name}</h3>
                                                        {match.match_score >= 80 && <span className="px-2.5 py-0.5 text-xs bg-green-100 text-green-700 rounded-full font-bold">Sangat Cocok</span>}
                                                        {match.match_score >= 60 && match.match_score < 80 && <span className="px-2.5 py-0.5 text-xs bg-yellow-100 text-yellow-700 rounded-full font-bold">Cukup Cocok</span>}
                                                    </div>
                                                    <p className="text-xs text-gray-400 mb-2">{match.category || '-'}</p>

                                                    <div className="grid grid-cols-2 gap-y-1.5 gap-x-3 text-xs text-gray-500">
                                                        <span className="flex items-center gap-1">🎨 {match.color || '-'}</span>
                                                        <span className="flex items-center gap-1">📅 {formatDate(match.date)}</span>
                                                        <span className="flex items-center gap-1">📍 {match.location}</span>
                                                        <span className="flex items-center gap-1">👤 {match.user?.name || 'Admin'}</span>
                                                    </div>
                                                </div>

                                                {/* Match ring */}
                                                <div className="flex flex-col items-center flex-shrink-0">
                                                    <div className="relative w-14 h-14 mb-1">
                                                        <svg className="w-14 h-14 -rotate-90">
                                                            <circle cx="28" cy="28" r="24" stroke="#E5E7EB" strokeWidth="4" fill="none"/>
                                                            <circle cx="28" cy="28" r="24" stroke={match.match_score >= 80 ? '#22C55E' : match.match_score >= 60 ? '#F59E0B' : '#6B7280'} strokeWidth="4" fill="none" strokeDasharray={`${(match.match_score / 100) * 150} 150`} strokeLinecap="round"/>
                                                        </svg>
                                                        <span className="absolute inset-0 flex items-center justify-center text-xs font-black text-gray-700">{match.match_score}%</span>
                                                    </div>
                                                    <span className="text-[9px] font-bold text-green-600 uppercase tracking-wider">Match</span>
                                                </div>
                                            </div>

                                            {/* Deskripsi compare */}
                                            {(report.description || match.description) && (
                                                <div className="mt-4 pt-4 border-t border-gray-200/60 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                    <div>
                                                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Deskripsi Anda</p>
                                                        <p className="text-xs text-gray-600 italic bg-white rounded-lg p-2.5 border border-gray-100">
                                                            "{report.description || '-'}"
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Temuan Sistem</p>
                                                        <p className="text-xs text-gray-600 italic bg-white rounded-lg p-2.5 border border-gray-100">
                                                            "{match.description || '-'}"
                                                        </p>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Tombol aksi per-item */}
                                            <div className="mt-4 pt-4 border-t border-gray-200/60 flex flex-col sm:flex-row-reverse gap-2">
                                                {match.user_id !== user?.id && (
                                                    <button
                                                        onClick={() => router.visit(`/reports/${match.id}?lost_report_id=${report.id}`)}
                                                        disabled={claimLoading}
                                                        className="flex-1 sm:flex-none px-5 py-2 bg-[#185FA5] text-white font-bold text-xs rounded-xl shadow-sm hover:bg-[#134d87] hover:shadow-md transition-all active:scale-95 disabled:opacity-50"
                                                    >
                                                        Lanjut Klaim
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => showToast('Baik, dilewati.', 'info')}
                                                    className="flex-1 sm:flex-none px-5 py-2 bg-white border border-gray-300 text-gray-600 font-bold text-xs rounded-xl hover:bg-gray-100 transition-all active:scale-95"
                                                >
                                                    Bukan Barang Saya
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
            `}</style>
        </AuthenticatedLayout>
    );
}