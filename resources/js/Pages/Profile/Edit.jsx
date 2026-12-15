import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, usePage } from '@inertiajs/react';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';

export default function Edit({ mustVerifyEmail, status }) {
    const { auth } = usePage().props;
    const user = auth?.user;
    const isSuperAdmin = user?.role === 'super_admin';
    const isAdminKelurahan = user?.role === 'admin_kelurahan';

    const roleLabel = isSuperAdmin
        ? 'Admin Kecamatan'
        : isAdminKelurahan
            ? (user?.region_name ? `Admin ${user.region_name}` : 'Admin Kelurahan')
            : 'Warga Sambikerep';

    return (
        <AuthenticatedLayout>
            <Head title="Profil Saya" />

            <div className="w-full px-6 sm:px-10 lg:px-12 py-8 sm:py-10 space-y-10">
                {/* Editorial Page Header */}
                <div className="pb-6 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                            Pengaturan Akun
                        </p>
                        <h1 className="mt-1.5 text-2xl sm:text-3xl font-semibold text-neutral-950 tracking-[-0.025em]">
                            Profil Saya
                        </h1>
                    </div>

                    <div className="flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-full bg-neutral-950 text-white flex items-center justify-center text-base font-semibold shrink-0">
                            {user?.name?.charAt(0)?.toUpperCase() || '?'}
                        </div>
                        <div className="min-w-0">
                            <div className="text-sm font-semibold text-neutral-950 truncate">
                                {user?.name || 'Pengguna'}
                            </div>
                            <div className="text-xs text-neutral-500 truncate">
                                {roleLabel} · {user?.email}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Bordered Profile Sections */}
                <div className="space-y-6">
                    <section className="bg-white border border-neutral-200 rounded-xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
                        <div className="lg:col-span-4">
                            <h2 className="text-base font-semibold text-neutral-950">Informasi Profil</h2>
                            <p className="mt-1 text-sm text-neutral-500 leading-relaxed">
                                Perbarui nama lengkap dan alamat email yang digunakan pada laporan maupun notifikasi.
                            </p>
                        </div>
                        <div className="lg:col-span-8 max-w-xl">
                            <UpdateProfileInformationForm mustVerifyEmail={mustVerifyEmail} status={status} />
                        </div>
                    </section>

                    <section className="bg-white border border-neutral-200 rounded-xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
                        <div className="lg:col-span-4">
                            <h2 className="text-base font-semibold text-neutral-950">Ubah Kata Sandi</h2>
                            <p className="mt-1 text-sm text-neutral-500 leading-relaxed">
                                Gunakan kombinasi kata sandi minimal 8 karakter yang sulit ditebak untuk menjaga keamanan akun.
                            </p>
                        </div>
                        <div className="lg:col-span-8 max-w-xl">
                            <UpdatePasswordForm />
                        </div>
                    </section>

                    <section className="bg-white border border-rose-200 rounded-xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
                        <div className="lg:col-span-4">
                            <h2 className="text-base font-semibold text-rose-700">Hapus Akun</h2>
                            <p className="mt-1 text-sm text-neutral-500 leading-relaxed">
                                Tindakan ini bersifat permanen dan akan menghapus data akun Anda dari sistem.
                            </p>
                        </div>
                        <div className="lg:col-span-8 max-w-xl">
                            <DeleteUserForm />
                        </div>
                    </section>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
