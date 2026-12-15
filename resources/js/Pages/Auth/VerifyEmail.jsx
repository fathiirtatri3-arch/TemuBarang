import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';

export default function VerifyEmail({ status }) {
    const { post, processing } = useForm({});

    const submit = (e) => {
        e.preventDefault();
        post(route('verification.send'));
    };

    return (
        <GuestLayout>
            <Head title="Verifikasi Email" />

            <div className="mb-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                    Konfirmasi Akun
                </p>
                <h1 className="mt-2 text-2xl sm:text-3xl font-semibold text-neutral-950 tracking-[-0.025em]">
                    Verifikasi Alamat Email
                </h1>
                <p className="mt-3 text-sm text-neutral-600 leading-relaxed">
                    Terima kasih telah mendaftar. Sebelum mulai menggunakan TemuBarang, silakan buka kotak masuk email Anda dan klik tautan verifikasi yang telah kami kirimkan.
                </p>
            </div>

            {status === 'verification-link-sent' && (
                <div className="mb-5 text-sm font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg p-3.5">
                    Tautan verifikasi baru telah dikirim ke alamat email yang Anda daftarkan.
                </div>
            )}

            <form onSubmit={submit} className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <button
                    type="submit"
                    disabled={processing}
                    className="px-6 py-2.5 rounded-full bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors disabled:opacity-50"
                >
                    {processing ? 'Mengirim...' : 'Kirim Ulang Verifikasi'}
                </button>

                <Link
                    href={route('logout')}
                    method="post"
                    as="button"
                    className="text-sm font-medium text-neutral-500 hover:text-neutral-950 underline underline-offset-4"
                >
                    Keluar
                </Link>
            </form>
        </GuestLayout>
    );
}
