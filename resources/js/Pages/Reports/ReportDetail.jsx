import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import useSmartBack from '@/hooks/useSmartBack';
import { Head, Link, usePage, useForm, router } from '@inertiajs/react';
import { useState } from 'react';
import { motion } from 'framer-motion';
import PetaSambikerepView from '@/Components/GoogleMapView';
import { isValidImei, imeiErrorMessage, formatImei } from '@/services/imei';
import { StatusBadge, TypeBadge } from '@/Components/ui/StatusBadge';
import ScoreRing from '@/Components/ui/ScoreRing';
import { Reveal, EASE } from '@/Components/ui/Motion';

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
        auth,
    } = usePage().props;

    const { backUrl, backLabel } = useSmartBack('/reports', 'Semua Laporan');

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

    const lostReportIdFromUrl = typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('lost_report_id')
        : null;

    const user = auth?.user;
    const isOwner = user && report.user_id === user.id;
    const isAdmin = user?.role === 'super_admin' || user?.role === 'admin_kelurahan';
    const isLost = report.type === 'lost';

    const { delete: destroy, processing } = useForm();

    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: '', type: '' }), 3200);
    };

    const formatDate = (date) =>
        date ? new Date(date).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' }) : '-';

    const formatRelativeTime = (date) => {
        if (!date) return '-';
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
            if (data.length === 0) showToast('Belum ditemukan barang yang cocok.', 'info');
        } catch {
            showToast('Gagal mencari kecocokan.', 'error');
        } finally {
            setLoadingMatch(false);
        }
    };

    const handleDelete = () => {
        destroy(`/reports/${report.id}`, {
            onSuccess: () => {
                showToast('Laporan berhasil dihapus.', 'success');
                setTimeout(() => {
                    window.location.href = '/reports';
                }, 400);
            },
            onError: () => showToast('Gagal menghapus laporan.', 'error'),
        });
    };

    const openClaimModal = () => {
        const preselect = lostReportIdFromUrl ? Number(lostReportIdFromUrl) : null;
        const valid = myLostReports.some((r) => r.id === preselect);
        setSelectedLostId(valid ? preselect : null);
        setClaimProof('');
        setClaimSerial('');
        setShowClaimModal(true);
    };

    const submitClaim = async () => {
        if (!selectedLostId) {
            showToast('Pilih laporan barang hilang Anda terlebih dahulu.', 'error');
            return;
        }
        if (report.category === 'Elektronik' && claimSerial.trim().length < 5) {
            showToast('Isi nomor seri/IMEI perangkat.', 'error');
            return;
        }
        if (report.category === 'Elektronik' && !isValidImei(claimSerial)) {
            showToast(imeiErrorMessage(claimSerial), 'error');
            return;
        }
        if (requiresProof && claimProof.trim().length < 5) {
            showToast('Sebutkan ciri khusus barang yang hanya Anda ketahui.', 'error');
            return;
        }
        setClaimLoading(true);
        try {
            const response = await fetch(`/claims/${report.id}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content,
                },
                credentials: 'include',
                body: JSON.stringify({
                    lost_report_id: selectedLostId,
                    claimant_proof: claimProof,
                    claimant_serial: claimSerial,
                }),
            });
            const data = await response.json();
            if (response.ok) {
                showToast('Permintaan klaim berhasil dikirim.', 'success');
                setShowClaimModal(false);
            } else {
                showToast(data.message || 'Gagal mengirim klaim.', 'error');
            }
        } catch {
            showToast('Terjadi kesalahan saat mengirim klaim.', 'error');
        } finally {
            setClaimLoading(false);
        }
    };

    const receiveItem = () => {
        if (report.category === 'Elektronik' && !isValidImei(serialInput)) {
            showToast(imeiErrorMessage(serialInput), 'error');
            return;
        }
        router.put(
            `/admin/reports/${report.id}/receive`,
            { serial_number: serialInput },
            {
                preserveScroll: true,
                onSuccess: (page) => {
                    const f = page.props.flash || {};
                    showToast(
                        f.warning || f.error || f.success || 'Penerimaan barang dicatat.',
                        f.error ? 'error' : f.warning ? 'info' : 'success',
                    );
                    if (!f.error) setShowReceiveModal(false);
                },
            },
        );
    };

    const updatePrivacy = (mode) => {
        setPrivacyLoading(true);
        router.put(
            `/admin/reports/${report.id}/privacy/${mode}`,
            {},
            {
                preserveScroll: true,
                onSuccess: (page) => {
                    const f = page.props.flash || {};
                    showToast(f.error || f.success || 'Status privasi foto diperbarui.', f.error ? 'error' : 'success');
                },
                onError: () => showToast('Gagal memperbarui status privasi foto.', 'error'),
                onFinish: () => setPrivacyLoading(false),
            },
        );
    };

    const photoSrc =
        report.has_original_photo && report.can_view_original
            ? `/reports/${report.id}/photo-original`
            : report.photo
                ? `/storage/${report.photo}`
                : null;

    const hasCoords = Boolean(report.latitude && report.longitude);
    const hasPrivacyBlock = Boolean(piiDetected || piiStatus !== 'none' || photoBlurred || photoSensitive);

    // Hitung sisa hari masa klaim untuk progress bar (jika ada claim_deadline)
    let claimDaysLeft = null;
    if (report.claim_deadline) {
        const diffMs = new Date(report.claim_deadline) - new Date();
        claimDaysLeft = Math.max(0, Math.ceil(diffMs / 86400000));
    }

    const timelineSteps = [
        {
            title: 'Laporan dibuat',
            meta: `${formatDate(report.created_at)} · Oleh ${report.user?.name || 'Warga'}`,
            done: true,
        },
        {
            title: 'Diverifikasi admin kelurahan',
            meta:
                report.status === 'pending'
                    ? 'Menunggu verifikasi petugas'
                    : report.status === 'rejected'
                        ? 'Ditolak — perlu perbaikan data'
                        : `Terverifikasi · ${formatRelativeTime(report.updated_at)}`,
            done: ['verified', 'matched', 'resolved', 'expired'].includes(report.status),
            rejected: report.status === 'rejected',
        },
        ...(!isLost
            ? [
                  {
                      title: `Penyimpanan di ${report.region?.name || 'kantor kelurahan'}`,
                      meta: report.received_at
                          ? `Diterima pada ${formatDate(report.received_at)}`
                          : 'Menunggu penyerahan fisik dari penemu',
                      done: Boolean(report.received_at),
                  },
              ]
            : []),
        {
            title: 'Serah terima & selesai',
            meta:
                report.status === 'resolved'
                    ? `Selesai · ${formatRelativeTime(report.updated_at)}`
                    : report.status === 'matched'
                        ? 'Sedang proses serah terima di kelurahan'
                        : 'Belum selesai',
            done: report.status === 'resolved',
        },
    ];

    return (
        <AuthenticatedLayout>
            <Head title={report?.item_name || 'Detail Laporan'} />

            {/* Toast */}
            {toast.show && (
                <div className="fixed top-5 right-5 z-50">
                    <div
                        className={`rounded-lg shadow-lg px-4 py-3 border text-xs font-semibold flex items-center gap-2 ${
                            toast.type === 'success'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                : toast.type === 'error'
                                    ? 'bg-rose-50 border-rose-200 text-rose-900'
                                    : 'bg-brand-50 border-brand-200 text-brand-900'
                        }`}
                    >
                        <span className="material-symbols-outlined text-[17px]">
                            {toast.type === 'success' ? 'check_circle' : toast.type === 'error' ? 'error' : 'info'}
                        </span>
                        <span>{toast.message}</span>
                    </div>
                </div>
            )}

            {/* Main Dossier Container — Tanpa Banner Hijau, Langsung di Atas Kanvas Hangat */}
            <div className="w-full px-5 sm:px-8 py-6 space-y-6">
                {/* Architectural Dossier Header */}
                <Reveal>
                    <header className="pb-5 border-b border-ink-200 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
                        <div className="space-y-2 min-w-0">
                            <nav className="flex flex-wrap items-center gap-1.5 text-xs text-ink-500">
                                <Link
                                    href={backUrl}
                                    className="inline-flex items-center gap-1 font-semibold text-ink-600 hover:text-brand-800 transition-colors"
                                >
                                    <span>←</span>
                                    <span>Kembali ke {backLabel}</span>
                                </Link>
                                <span>/</span>
                                <span>{isLost ? 'Barang Hilang' : 'Barang Temuan'}</span>
                                <span>/</span>
                                <span className="font-semibold text-ink-900 tabular-nums">#{report.id}</span>
                            </nav>

                            <div className="flex flex-wrap items-center gap-2.5">
                                <h1 className="text-2xl sm:text-3xl font-bold text-ink-950 tracking-[-0.025em] leading-tight">
                                    {report.item_name}
                                </h1>
                                <TypeBadge type={report.type} />
                                <StatusBadge status={report.status} />
                            </div>
                        </div>

                        {/* Baris Aksi Utama Dossier */}
                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                            <button
                                type="button"
                                onClick={() => {
                                    navigator.clipboard.writeText(window.location.href);
                                    showToast('Tautan laporan disalin.', 'success');
                                }}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-ink-200 text-ink-700 text-xs font-semibold hover:border-brand-500 hover:text-brand-700 transition-colors"
                            >
                                <span className="material-symbols-outlined text-[16px]">share</span>
                                Bagikan
                            </button>

                            {isLost && canManage && report.status === 'verified' && (
                                <button
                                    type="button"
                                    onClick={checkMatching}
                                    disabled={loadingMatch}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-700 text-white text-xs font-semibold hover:bg-brand-800 transition-colors disabled:opacity-50"
                                >
                                    <span className="material-symbols-outlined text-[16px]">compare_arrows</span>
                                    {loadingMatch ? 'Mencari...' : 'Cari Kecocokan AI'}
                                </button>
                            )}

                            {!isLost && !isOwner && report.status === 'verified' && (
                                <button
                                    type="button"
                                    onClick={openClaimModal}
                                    disabled={claimLoading}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-700 text-white text-xs font-semibold hover:bg-brand-800 transition-colors disabled:opacity-50"
                                >
                                    <span className="material-symbols-outlined text-[16px]">assignment_turned_in</span>
                                    {claimLoading ? 'Memproses...' : 'Klaim Barang Ini'}
                                </button>
                            )}

                            {!isLost && !isOwner && report.status === 'expired' && (
                                <button
                                    type="button"
                                    onClick={openClaimModal}
                                    disabled={claimLoading}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-saffron-500 text-ink-950 text-xs font-bold hover:bg-saffron-500/90 transition-colors disabled:opacity-50"
                                >
                                    <span className="material-symbols-outlined text-[16px]">redeem</span>
                                    {claimLoading ? 'Memproses...' : 'Tebus Barang Ini'}
                                </button>
                            )}

                            {canManage && !['resolved', 'matched'].includes(report.status) && (
                                <Link
                                    href={`/reports/${report.id}/edit`}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-ink-200 text-ink-800 text-xs font-semibold hover:border-brand-500 transition-colors"
                                >
                                    <span className="material-symbols-outlined text-[16px]">edit</span>
                                    Edit
                                </Link>
                            )}

                            {canManage && (
                                <button
                                    type="button"
                                    onClick={() => setShowDeleteModal(true)}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50 transition-colors"
                                >
                                    <span className="material-symbols-outlined text-[16px]">delete</span>
                                    Hapus
                                </button>
                            )}
                        </div>
                    </header>
                </Reveal>

                {/* Alert Penolakan / Pending (Ringkas, tanpa kotak bertumpuk) */}
                {report.status === 'rejected' && canManage && (
                    <Reveal delay={0.04}>
                        <div className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 flex items-start gap-3">
                            <span className="material-symbols-outlined text-rose-700 text-[20px] shrink-0 mt-0.5">cancel</span>
                            <div className="text-xs text-rose-900 leading-relaxed">
                                <p className="font-bold">Laporan Ditolak Admin</p>
                                <p className="mt-0.5">{rejectionReason || 'Tidak ada alasan yang dicantumkan.'}</p>
                                {isOwner && (
                                    <p className="mt-1 text-rose-700">
                                        Silakan perbaiki data melalui tombol <strong>Edit</strong> agar laporan diajukan ulang untuk verifikasi.
                                    </p>
                                )}
                            </div>
                        </div>
                    </Reveal>
                )}

                {isLost && canManage && report.status === 'pending' && (
                    <Reveal delay={0.04}>
                        <div className="rounded-xl border border-saffron-500/35 bg-saffron-50 px-5 py-3.5 flex items-center gap-2.5 text-xs text-saffron-700">
                            <span className="material-symbols-outlined text-[18px]">hourglass_top</span>
                            <span>Pencocokan AI akan aktif setelah laporan ini diverifikasi oleh admin kelurahan.</span>
                        </div>
                    </Reveal>
                )}

                {/* BARIS 1: Bukti Visual (5 Kolom) + Lembar Spesifikasi Dossier (7 Kolom) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Bingkai Bukti Foto */}
                    <Reveal delay={0.06} className="lg:col-span-5">
                        <section className="panel overflow-hidden">
                            <div className="panel-head">
                                <span className="text-xs font-bold uppercase tracking-wider text-ink-500">
                                    Dokumentasi Visual
                                </span>
                                {photoSrc && (
                                    <button
                                        type="button"
                                        onClick={() => setSelectedImage(photoSrc)}
                                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800"
                                    >
                                        <span className="material-symbols-outlined text-[15px]">zoom_in</span>
                                        Perbesar
                                    </button>
                                )}
                            </div>

                            <div className="p-4 bg-ink-50/70">
                                <div
                                    onClick={() => photoSrc && setSelectedImage(photoSrc)}
                                    className={`relative aspect-[4/3] rounded-lg overflow-hidden bg-ink-100 border border-ink-200 ${
                                        photoSrc ? 'cursor-zoom-in group' : ''
                                    }`}
                                >
                                    {photoSrc ? (
                                        <img
                                            src={photoSrc}
                                            alt={report.item_name}
                                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex flex-col items-center justify-center text-ink-400">
                                            <span className="material-symbols-outlined text-5xl">image_not_supported</span>
                                            <span className="text-xs mt-1.5">Tidak ada foto dilampirkan</span>
                                        </div>
                                    )}

                                    {(photoBlurred || photoSensitive) && (
                                        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-ink-950/80 backdrop-blur-xs text-white text-[11px] font-semibold">
                                            <span className="material-symbols-outlined text-[14px]">visibility_off</span>
                                            {report.can_view_original ? 'Foto Asli (Khusus Anda/Admin)' : 'Foto Disamarkan Otomatis'}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Bar Privasi & Kontrol Admin Foto */}
                            {hasPrivacyBlock && (
                                <div className="px-4 py-3.5 border-t border-ink-200 bg-white space-y-2.5">
                                    <div className="flex items-start gap-2.5 text-xs text-ink-600 leading-relaxed">
                                        <span className="material-symbols-outlined text-[17px] text-brand-700 shrink-0 mt-0.5">
                                            privacy_tip
                                        </span>
                                        <div>
                                            <span className="font-semibold text-ink-900">Perlindungan Privasi Foto: </span>
                                            {photoSensitive
                                                ? `Kategori ${report.category} otomatis disamarkan untuk publik.`
                                                : photoBlurred
                                                    ? 'Terdeteksi memuat data pribadi (PII) sehingga otomatis disamarkan untuk publik.'
                                                    : 'Tidak ditemukan data pribadi; foto tampil normal.'}
                                            {piiReasons?.length > 0 && (
                                                <span className="block mt-1 text-[11px] text-ink-500">
                                                    Temuan: {piiReasons.join(' · ')}
                                                </span>
                                            )}
                                            {piiCheckError && (
                                                <span className="block mt-1 text-[11px] text-rose-700">{piiCheckError}</span>
                                            )}
                                            {piiCheckedAt && (
                                                <span className="block mt-0.5 text-[11px] text-ink-400">
                                                    Diperiksa {formatDate(piiCheckedAt)}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {isAdmin && canManage && (
                                        <div className="flex gap-2 pt-1">
                                            {!photoBlurred && (
                                                <button
                                                    type="button"
                                                    onClick={() => updatePrivacy('blur')}
                                                    disabled={privacyLoading}
                                                    className="px-3 py-1.5 rounded-lg bg-saffron-500 text-ink-950 text-xs font-bold hover:bg-saffron-500/90 transition disabled:opacity-50"
                                                >
                                                    Samarkan Foto
                                                </button>
                                            )}
                                            {photoBlurred && !photoSensitive && (
                                                <button
                                                    type="button"
                                                    onClick={() => updatePrivacy('unblur')}
                                                    disabled={privacyLoading}
                                                    className="px-3 py-1.5 rounded-lg border border-ink-200 bg-white text-ink-800 text-xs font-semibold hover:bg-ink-50 transition disabled:opacity-50"
                                                >
                                                    Buka Samaran
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </section>
                    </Reveal>

                    {/* Kolom Kanan (7 Kolom): Lembar Spesifikasi + Panel Deskripsi & Atribut */}
                    <Reveal delay={0.1} className="lg:col-span-7 space-y-5">
                        <section className="panel overflow-hidden">
                            <div className="panel-head">
                                <span className="text-xs font-bold uppercase tracking-wider text-ink-500">
                                    Lembar Informasi Laporan
                                </span>
                                <span className="text-xs font-semibold text-ink-400 tabular-nums">
                                    REG #{report.id}
                                </span>
                            </div>

                            <dl className="divide-y divide-ink-200 text-sm">
                                {/* Pelapor */}
                                <div className="px-5 py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 items-center">
                                    <dt className="sm:col-span-4 text-xs font-semibold text-ink-500">Pelapor</dt>
                                    <dd className="sm:col-span-8 flex items-center gap-2.5">
                                        <span className="w-7 h-7 rounded-full bg-brand-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                                            {report.user?.name?.charAt(0)?.toUpperCase() || '?'}
                                        </span>
                                        <span className="font-semibold text-ink-950">{report.user?.name || 'Warga'}</span>
                                        <span className="text-xs text-ink-500">
                                            · {report.user?.role === 'super_admin'
                                                ? 'Admin Kecamatan'
                                                : report.user?.role === 'admin_kelurahan'
                                                    ? 'Admin Kelurahan'
                                                    : 'Warga'}
                                        </span>
                                    </dd>
                                </div>

                                {/* Kategori & Warna */}
                                <div className="px-5 py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                                    <dt className="sm:col-span-4 text-xs font-semibold text-ink-500">Kategori &amp; Warna</dt>
                                    <dd className="sm:col-span-8 flex flex-wrap items-center gap-2">
                                        <span className="px-2.5 py-0.5 rounded-md bg-brand-50 text-brand-800 border border-brand-200/70 text-xs font-semibold">
                                            {report.category || 'Umum'}
                                        </span>
                                        {report.color && (
                                            <span className="px-2.5 py-0.5 rounded-md bg-ink-100 text-ink-700 border border-ink-200 text-xs font-medium">
                                                Warna {report.color}
                                            </span>
                                        )}
                                    </dd>
                                </div>

                                {/* Lokasi & Wilayah */}
                                <div className="px-5 py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                                    <dt className="sm:col-span-4 text-xs font-semibold text-ink-500">Lokasi &amp; Wilayah</dt>
                                    <dd className="sm:col-span-8 text-ink-900 font-medium">
                                        {report.location}
                                        {report.region && (
                                            <span className="text-ink-500 font-normal"> · {report.region.name}</span>
                                        )}
                                    </dd>
                                </div>

                                {/* Tanggal Kejadian */}
                                <div className="px-5 py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                                    <dt className="sm:col-span-4 text-xs font-semibold text-ink-500">
                                        Tanggal {isLost ? 'Kehilangan' : 'Penemuan'}
                                    </dt>
                                    <dd className="sm:col-span-8 text-ink-900 tabular-nums">{formatDate(report.date)}</dd>
                                </div>

                                {/* Penyimpanan & Masa Klaim (Khusus Barang Temuan) */}
                                {!isLost && (
                                    <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 bg-ink-50/40">
                                        <dt className="sm:col-span-4 text-xs font-semibold text-ink-500">
                                            Penyimpanan &amp; Masa Klaim
                                        </dt>
                                        <dd className="sm:col-span-8 space-y-3">
                                            <div className="flex items-start gap-2 text-xs leading-relaxed">
                                                <span
                                                    className={`material-symbols-outlined text-[17px] shrink-0 mt-0.5 ${
                                                        report.received_at ? 'text-emerald-700' : 'text-saffron-700'
                                                    }`}
                                                >
                                                    {report.received_at ? 'inventory' : 'home_work'}
                                                </span>
                                                <span className="text-ink-700">
                                                    {report.received_at ? (
                                                        <>
                                                            Tersimpan di <strong>kantor {report.region?.name || 'kelurahan'}</strong> sejak{' '}
                                                            {formatDate(report.received_at)}.
                                                        </>
                                                    ) : (
                                                        <>
                                                            Belum tercatat diterima di kantor {report.region?.name || 'kelurahan'}. Penemu diminta menyerahkan barang setelah verifikasi.
                                                        </>
                                                    )}
                                                </span>
                                            </div>

                                            {report.claim_deadline && (
                                                <div>
                                                    <div className="flex items-center justify-between text-xs mb-1.5">
                                                        <span className="font-semibold text-ink-800">
                                                            {report.status === 'expired'
                                                                ? 'Masa klaim 30 hari berakhir'
                                                                : `Batas klaim hingga ${formatDate(report.claim_deadline)}`}
                                                        </span>
                                                        {claimDaysLeft !== null && report.status !== 'expired' && (
                                                            <span className="font-bold text-brand-700 tabular-nums">
                                                                {claimDaysLeft} hari lagi
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="h-1.5 w-full rounded-full bg-ink-200 overflow-hidden">
                                                        <motion.div
                                                            className={`h-full rounded-full ${
                                                                report.status === 'expired'
                                                                    ? 'bg-saffron-500'
                                                                    : claimDaysLeft <= 7
                                                                        ? 'bg-saffron-500'
                                                                        : 'bg-brand-600'
                                                            }`}
                                                            initial={{ width: 0 }}
                                                            animate={{
                                                                width:
                                                                    report.status === 'expired'
                                                                        ? '100%'
                                                                        : `${Math.min(100, Math.max(8, Math.round((claimDaysLeft / 30) * 100)))}%`,
                                                            }}
                                                            transition={{ duration: 0.8, ease: EASE }}
                                                        />
                                                    </div>
                                                    {report.status === 'expired' && (
                                                        <p className="mt-1.5 text-[11px] text-ink-500 leading-relaxed">
                                                            Barang tetap tersimpan di kantor kelurahan dan masih dapat ditebus pemilik aslinya hingga dilepas melalui berita acara resmi.
                                                        </p>
                                                    )}
                                                </div>
                                            )}

                                            {/* Aksi Admin Penyimpanan & Berita Acara */}
                                            <div className="flex flex-wrap gap-2 pt-1">
                                                {isAdmin && canManage && report.status === 'verified' && !report.received_at && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            report.category === 'Elektronik'
                                                                ? setShowReceiveModal(true)
                                                                : receiveItem()
                                                        }
                                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-700 text-white text-xs font-semibold hover:bg-brand-800 transition-colors"
                                                    >
                                                        <span className="material-symbols-outlined text-[15px]">inventory</span>
                                                        Catat Barang Diterima
                                                    </button>
                                                )}

                                                {canManage && report.status === 'expired' && !report.released_at && (
                                                    <Link
                                                        href={`/admin/reports/${report.id}/followup`}
                                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-saffron-500/50 bg-saffron-50 text-saffron-700 text-xs font-bold hover:bg-saffron-100 transition-colors"
                                                    >
                                                        <span className="material-symbols-outlined text-[15px]">description</span>
                                                        Catat Berita Acara Tindak Lanjut
                                                    </Link>
                                                )}
                                            </div>
                                        </dd>
                                    </div>
                                )}

                                {/* Nomor Seri / IMEI (Pemilik & Admin) */}
                                {canManage && (reportedImei || imeiUnreadable || serialNumber) && (
                                    <div className="px-5 py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                                        <dt className="sm:col-span-4 text-xs font-semibold text-ink-500">Nomor Seri / IMEI</dt>
                                        <dd className="sm:col-span-8 space-y-1.5 text-xs">
                                            <div className="flex justify-between gap-3">
                                                <span className="text-ink-500">Dilaporkan pelapor</span>
                                                <span className="font-mono font-semibold text-ink-900">
                                                    {reportedImeiFormatted || (imeiUnreadable ? 'Tidak terbaca' : '—')}
                                                </span>
                                            </div>
                                            <div className="flex justify-between gap-3">
                                                <span className="text-ink-500">Dibaca admin (fisik)</span>
                                                <span className="font-mono font-semibold text-ink-900">
                                                    {formatImei(serialNumber) || '—'}
                                                </span>
                                            </div>
                                            {reportedImei && serialNumber && formatImei(reportedImei) !== formatImei(serialNumber) && (
                                                <p className="text-rose-700 font-semibold pt-1">
                                                    Nomor seri fisik berbeda dengan laporan pelapor — mohon verifikasi ulang.
                                                </p>
                                            )}
                                            {reportedImei && serialNumber && formatImei(reportedImei) === formatImei(serialNumber) && (
                                                <p className="text-emerald-700 font-semibold pt-1">
                                                    Nomor seri fisik cocok dengan laporan pelapor.
                                                </p>
                                            )}
                                            {imeiVerifiedAt && (
                                                <p className="text-[11px] text-ink-400">
                                                    Diverifikasi admin {formatDate(imeiVerifiedAt)}
                                                </p>
                                            )}
                                        </dd>
                                    </div>
                                )}

                                {/* Ciri Khusus Rahasia (Pemilik & Admin) */}
                                {canManage && secretFeature && (
                                    <div className="px-5 py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 bg-brand-50/40">
                                        <dt className="sm:col-span-4 text-xs font-semibold text-brand-800 flex items-center gap-1">
                                            <span className="material-symbols-outlined text-[15px]">lock</span>
                                            Ciri Khusus Rahasia
                                        </dt>
                                        <dd className="sm:col-span-8 text-ink-900 text-sm break-words">{secretFeature}</dd>
                                    </div>
                                )}
                            </dl>
                        </section>

                        {/* Panel Deskripsi & Ciri Lengkap — Mengisi Ruang Bawah Kolom Kanan */}
                        <section className="panel overflow-hidden">
                            <div className="panel-head">
                                <span className="text-xs font-bold uppercase tracking-wider text-ink-500">
                                    Deskripsi &amp; Ciri Barang
                                </span>
                                <span className="text-[11px] text-ink-400">
                                    Catatan pelapor
                                </span>
                            </div>
                            <div className="p-5 space-y-4">
                                <p className="text-sm text-ink-800 leading-relaxed whitespace-pre-line">
                                    {report.description || 'Pelapor tidak menyertakan deskripsi tambahan untuk barang ini.'}
                                </p>

                                <div className="pt-3.5 border-t border-ink-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                                    <div className="p-2.5 rounded-lg bg-ink-50 border border-ink-200/80">
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Kategori</div>
                                        <div className="mt-0.5 font-semibold text-ink-900 truncate">{report.category || 'Umum'}</div>
                                    </div>
                                    <div className="p-2.5 rounded-lg bg-ink-50 border border-ink-200/80">
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Warna</div>
                                        <div className="mt-0.5 font-semibold text-ink-900 truncate">{report.color || '—'}</div>
                                    </div>
                                    <div className="p-2.5 rounded-lg bg-ink-50 border border-ink-200/80">
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Kelurahan</div>
                                        <div className="mt-0.5 font-semibold text-ink-900 truncate">{report.region?.name || '—'}</div>
                                    </div>
                                    <div className="p-2.5 rounded-lg bg-ink-50 border border-ink-200/80">
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Tanggal</div>
                                        <div className="mt-0.5 font-semibold text-ink-900 truncate tabular-nums">{formatDate(report.date)}</div>
                                    </div>
                                </div>
                            </div>
                        </section>
                    </Reveal>
                </div>

                {/* BARIS 2: Peta Lokasi (7 Kolom) + Jejak Status Laporan (5 Kolom) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <Reveal delay={0.14} className="lg:col-span-7">
                        <section className="panel overflow-hidden">
                            <div className="panel-head">
                                <div>
                                    <h2 className="text-[15px] font-bold text-ink-950">Lokasi di Peta</h2>
                                    <p className="text-xs text-ink-500 mt-0.5">
                                        {report.location}
                                        {report.region ? ` · ${report.region.name}` : ''}
                                    </p>
                                </div>
                                {hasCoords && (
                                    <a
                                        href={`https://www.google.com/maps?q=${report.latitude},${report.longitude}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-xs font-semibold text-brand-700 hover:text-brand-800"
                                    >
                                        Buka Google Maps →
                                    </a>
                                )}
                            </div>
                            <div className="p-4">
                                {hasCoords ? (
                                    <div className="rounded-lg overflow-hidden border border-ink-200">
                                        <PetaSambikerepView
                                            latitude={parseFloat(report.latitude)}
                                            longitude={parseFloat(report.longitude)}
                                            itemName={report.item_name}
                                            location={report.location}
                                        />
                                    </div>
                                ) : (
                                    <div className="py-12 text-center text-xs text-ink-500 bg-ink-50 rounded-lg border border-ink-200">
                                        Koordinat peta tidak dicantumkan pada laporan ini.
                                    </div>
                                )}
                            </div>
                        </section>
                    </Reveal>

                    <Reveal delay={0.18} className="lg:col-span-5">
                        <section className="panel overflow-hidden">
                            <div className="panel-head">
                                <div>
                                    <h2 className="text-[15px] font-bold text-ink-950">Jejak Status Laporan</h2>
                                    <p className="text-xs text-ink-500 mt-0.5">Tahapan verifikasi dan penyelesaian</p>
                                </div>
                            </div>
                            <div className="p-5">
                                <ol>
                                    {timelineSteps.map((step, idx) => (
                                        <li key={step.title} className="relative flex gap-3.5 pb-5 last:pb-0">
                                            {idx < timelineSteps.length - 1 && (
                                                <span className="absolute left-[11px] top-6 bottom-0 w-px bg-ink-200" />
                                            )}
                                            <span
                                                className={`relative w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                                                    step.rejected
                                                        ? 'bg-rose-600 text-white'
                                                        : step.done
                                                            ? 'bg-brand-700 text-white'
                                                            : 'bg-ink-100 border border-ink-300 text-ink-400'
                                                }`}
                                            >
                                                <span className="material-symbols-outlined text-[14px]">
                                                    {step.rejected ? 'close' : step.done ? 'check' : 'schedule'}
                                                </span>
                                            </span>
                                            <div className={step.done || step.rejected ? '' : 'opacity-60'}>
                                                <p className="text-sm font-semibold text-ink-950">{step.title}</p>
                                                <p className="text-xs text-ink-500 mt-0.5">{step.meta}</p>
                                            </div>
                                        </li>
                                    ))}
                                </ol>

                                <div className="mt-5 pt-4 border-t border-ink-200 text-xs text-ink-500 leading-relaxed">
                                    Gunakan selalu jalur resmi TemuBarang untuk berkoordinasi. Hindari mencantumkan nomor telepon pribadi di deskripsi publik.
                                </div>
                            </div>
                        </section>
                    </Reveal>
                </div>
            </div>

            {/* Lightbox Foto */}
            {selectedImage && (
                <div
                    className="fixed inset-0 bg-ink-950/90 z-50 flex items-center justify-center p-4 cursor-pointer"
                    onClick={() => setSelectedImage(null)}
                >
                    <img src={selectedImage} alt={report.item_name} className="max-w-full max-h-[88vh] object-contain rounded-lg" />
                    <button
                        type="button"
                        className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/15 text-white hover:bg-white/25 flex items-center justify-center"
                        aria-label="Tutup foto"
                    >
                        <span className="material-symbols-outlined text-[20px]">close</span>
                    </button>
                </div>
            )}

            {/* Modal Catat Penerimaan Barang Elektronik */}
            {showReceiveModal && (
                <div className="fixed inset-0 bg-ink-950/55 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl border border-ink-200 shadow-2xl max-w-md w-full p-6">
                        <h3 className="text-base font-bold text-ink-950">Catat Barang Diterima</h3>
                        <p className="text-ink-600 text-xs mt-1.5 leading-relaxed">
                            Baca nomor seri atau IMEI langsung dari <strong>fisik perangkat</strong>. Untuk barang elektronik, isi IMEI 15 digit yang sah agar sistem membandingkannya otomatis dengan laporan penemu.
                        </p>
                        <label className="block text-[11px] font-bold text-ink-500 uppercase tracking-wider mt-4 mb-1.5">
                            Nomor seri / IMEI <span className="text-rose-600">*</span>
                        </label>
                        <input
                            type="text"
                            inputMode="numeric"
                            value={serialInput}
                            onChange={(e) => setSerialInput(e.target.value.replace(/[^\d\s-]/g, ''))}
                            className="w-full px-3.5 py-2.5 border border-ink-200 rounded-lg text-sm font-mono focus:border-brand-600 focus:ring-1 focus:ring-brand-600"
                            placeholder="Mis. 352099001761481 (15 digit)"
                        />
                        {serialInput && report.category === 'Elektronik' && (
                            <p className={`text-xs mt-1.5 ${isValidImei(serialInput) ? 'text-emerald-700' : 'text-rose-600'}`}>
                                {isValidImei(serialInput)
                                    ? `Checksum valid — dibaca sebagai ${formatImei(serialInput)}`
                                    : imeiErrorMessage(serialInput)}
                            </p>
                        )}
                        <div className="flex gap-2.5 justify-end mt-5">
                            <button
                                type="button"
                                onClick={() => setShowReceiveModal(false)}
                                className="px-4 py-2 border border-ink-200 rounded-lg text-ink-700 hover:bg-ink-50 text-xs font-semibold"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={receiveItem}
                                className="px-4 py-2 bg-brand-700 text-white rounded-lg hover:bg-brand-800 text-xs font-semibold"
                            >
                                Simpan Penerimaan
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Hapus Laporan */}
            {showDeleteModal && (
                <div className="fixed inset-0 bg-ink-950/55 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl border border-ink-200 shadow-2xl max-w-md w-full p-6">
                        <h3 className="text-base font-bold text-ink-950">Hapus Laporan</h3>
                        <p className="text-ink-600 text-xs mt-2 leading-relaxed">
                            Apakah Anda yakin ingin menghapus laporan <strong>"{report.item_name}"</strong>? Tindakan ini tidak dapat dibatalkan.
                        </p>
                        <div className="flex gap-2.5 justify-end mt-5">
                            <button
                                type="button"
                                onClick={() => setShowDeleteModal(false)}
                                className="px-4 py-2 border border-ink-200 rounded-lg text-ink-700 hover:bg-ink-50 text-xs font-semibold"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleDelete}
                                disabled={processing}
                                className="px-4 py-2 bg-rose-600 text-white rounded-lg hover:bg-rose-700 text-xs font-semibold disabled:opacity-50"
                            >
                                {processing ? 'Menghapus...' : 'Ya, Hapus'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Pilih Laporan Hilang untuk Klaim */}
            {showClaimModal && (
                <div className="fixed inset-0 bg-ink-950/55 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl border border-ink-200 shadow-2xl max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden">
                        <div className="px-6 py-4 border-b border-ink-200 flex justify-between items-start gap-3">
                            <div>
                                <h3 className="text-base font-bold text-ink-950">Klaim "{report.item_name}"</h3>
                                <p className="text-xs text-ink-500 mt-0.5">
                                    Pilih laporan barang hilang Anda yang ingin dikaitkan dengan klaim ini.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowClaimModal(false)}
                                className="p-1 rounded-lg hover:bg-ink-100 text-ink-500"
                            >
                                <span className="material-symbols-outlined text-[19px]">close</span>
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto space-y-2.5">
                            {myLostReports.length === 0 ? (
                                <div className="text-center py-6">
                                    <h4 className="font-bold text-ink-950 text-sm">Belum Ada Laporan Hilang Terverifikasi</h4>
                                    <p className="text-ink-500 text-xs mt-1.5 max-w-sm mx-auto leading-relaxed">
                                        Untuk mengajukan klaim, Anda harus memiliki laporan barang hilang yang sudah diverifikasi admin kelurahan.
                                    </p>
                                    <Link
                                        href="/reports/create"
                                        className="mt-4 inline-flex px-4 py-2 bg-brand-700 text-white rounded-lg font-semibold text-xs hover:bg-brand-800 transition"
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
                                        className={`w-full flex items-center gap-3 p-3 rounded-lg border text-left transition ${
                                            selectedLostId === lost.id
                                                ? 'border-brand-600 bg-brand-50/70'
                                                : 'border-ink-200 bg-white hover:border-ink-300'
                                        }`}
                                    >
                                        <div className="w-12 h-12 rounded-md overflow-hidden bg-ink-100 shrink-0 flex items-center justify-center">
                                            {lost.photo ? (
                                                <img src={`/storage/${lost.photo}`} alt={lost.item_name} className="w-full h-full object-cover" />
                                            ) : (
                                                <span className="material-symbols-outlined text-ink-400 text-[20px]">inventory_2</span>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-semibold text-sm text-ink-950 truncate">{lost.item_name}</p>
                                            <p className="text-xs text-ink-500 truncate">
                                                {lost.category || '-'} · {lost.color || '-'}
                                            </p>
                                            <p className="text-[11px] text-ink-400 truncate">
                                                {lost.location} · {formatDate(lost.date)}
                                            </p>
                                        </div>
                                        <span
                                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                                selectedLostId === lost.id ? 'border-brand-700 bg-brand-700' : 'border-ink-300'
                                            }`}
                                        >
                                            {selectedLostId === lost.id && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                                        </span>
                                    </button>
                                ))
                            )}
                        </div>

                        {report.category === 'Elektronik' && myLostReports.length > 0 && (
                            <div className="px-6 pb-3 pt-3 border-t border-ink-200">
                                <label className="block text-[11px] font-bold text-ink-500 uppercase tracking-wider mb-1.5">
                                    Nomor seri / IMEI perangkat <span className="text-rose-600">*</span>
                                </label>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    value={claimSerial}
                                    onChange={(e) => setClaimSerial(e.target.value.replace(/[^\d\s-]/g, ''))}
                                    maxLength="25"
                                    placeholder="352099001761481 (15 digit)"
                                    className="w-full px-3.5 py-2 border border-ink-200 rounded-lg text-sm font-mono focus:border-brand-600 focus:ring-1 focus:ring-brand-600"
                                />
                                {claimSerial && (
                                    <p className={`text-[11px] mt-1 ${isValidImei(claimSerial) ? 'text-emerald-700' : 'text-rose-600'}`}>
                                        {isValidImei(claimSerial)
                                            ? `Checksum valid — dibaca sebagai ${formatImei(claimSerial)}`
                                            : imeiErrorMessage(claimSerial)}
                                    </p>
                                )}
                            </div>
                        )}

                        {requiresProof && myLostReports.length > 0 && (
                            <div className="px-6 pb-4 pt-3 border-t border-ink-200">
                                <label className="block text-[11px] font-bold text-ink-500 uppercase tracking-wider mb-1.5">
                                    Ciri khusus barang ini <span className="text-rose-600">*</span>
                                </label>
                                <textarea
                                    value={claimProof}
                                    onChange={(e) => setClaimProof(e.target.value)}
                                    rows="3"
                                    maxLength="500"
                                    placeholder="Sebutkan ciri yang hanya pemilik tahu (mis. isi dompet, stiker, goresan khusus)"
                                    className="w-full px-3.5 py-2 border border-ink-200 rounded-lg text-sm focus:border-brand-600 focus:ring-1 focus:ring-brand-600 resize-none"
                                />
                            </div>
                        )}

                        {myLostReports.length > 0 && (
                            <div className="px-6 py-4 border-t border-ink-200 flex gap-2.5 justify-end bg-ink-50">
                                <button
                                    type="button"
                                    onClick={() => setShowClaimModal(false)}
                                    className="px-4 py-2 border border-ink-200 bg-white rounded-lg text-ink-700 hover:bg-ink-100 text-xs font-semibold"
                                >
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    onClick={submitClaim}
                                    disabled={claimLoading || !selectedLostId}
                                    className="px-5 py-2 bg-brand-700 text-white rounded-lg hover:bg-brand-800 text-xs font-semibold disabled:opacity-50"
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
                <div className="fixed inset-0 bg-ink-950/55 backdrop-blur-xs flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl border border-ink-200 shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-hidden flex flex-col">
                        <div className="px-6 py-4 border-b border-ink-200 flex justify-between items-center">
                            <div>
                                <h2 className="text-base font-bold text-ink-950">Hasil Pencocokan AI</h2>
                                <p className="text-xs text-ink-500 mt-0.5">
                                    {matches.length > 0
                                        ? `Ditemukan ${matches.length} kandidat yang berpotensi cocok.`
                                        : 'Belum ditemukan barang yang cocok saat ini.'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowMatch(false)}
                                className="p-1.5 rounded-lg hover:bg-ink-100 text-ink-500"
                            >
                                <span className="material-symbols-outlined text-[19px]">close</span>
                            </button>
                        </div>

                        <div className="p-5 overflow-y-auto space-y-3">
                            {matches.length === 0 ? (
                                <div className="text-center py-10 text-xs text-ink-500">
                                    Kami akan mengirimkan notifikasi otomatis begitu ada laporan baru yang cocok.
                                </div>
                            ) : (
                                matches.map((match) => (
                                    <div key={match.id} className="rounded-xl p-4 border border-ink-200 bg-ink-50/40 space-y-3">
                                        <div className="flex items-center gap-3.5">
                                            <div className="w-16 h-16 rounded-lg overflow-hidden bg-ink-100 border border-ink-200 shrink-0 flex items-center justify-center">
                                                {match.photo ? (
                                                    <img src={`/storage/${match.photo}`} alt={match.item_name} className="w-full h-full object-cover" />
                                                ) : (
                                                    <span className="material-symbols-outlined text-ink-400">inventory_2</span>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h3 className="font-bold text-sm text-ink-950 truncate">{match.item_name}</h3>
                                                <p className="text-xs text-ink-500 truncate">
                                                    {match.category || '-'} · {match.color || '-'}
                                                </p>
                                                <p className="text-xs text-ink-500 truncate mt-0.5">
                                                    {match.location} · {formatDate(match.date)}
                                                </p>
                                            </div>
                                            <ScoreRing value={match.match_score} size={48} />
                                        </div>

                                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-ink-200">
                                            <Link
                                                href={`/matches/${report.id}/${match.id}`}
                                                className="px-3.5 py-1.5 rounded-lg border border-brand-600/40 bg-white text-brand-800 text-xs font-semibold hover:bg-brand-50"
                                            >
                                                Detail Pencocokan
                                            </Link>
                                            {match.user_id !== user?.id && (
                                                <button
                                                    type="button"
                                                    onClick={() => router.visit(`/reports/${match.id}?lost_report_id=${report.id}`)}
                                                    className="px-3.5 py-1.5 rounded-lg bg-brand-700 text-white text-xs font-semibold hover:bg-brand-800"
                                                >
                                                    Lanjut Klaim
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
