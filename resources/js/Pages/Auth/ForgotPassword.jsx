import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';

export default function ForgotPassword({ status }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('password.email'));
    };

    return (
        <GuestLayout>
            <Head title="Lupa Kata Sandi" />

            <div className="mb-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                    Pemulihan Akses
                </p>
                <h1 className="mt-2 text-2xl sm:text-3xl font-semibold text-neutral-950 tracking-[-0.025em]">
                    Reset Kata Sandi
                </h1>
                <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
                    Masukkan alamat email terdaftar Anda. Kami akan mengirimkan tautan untuk mengatur ulang kata sandi.
                </p>
            </div>

            {status && (
                <div className="mb-5 text-sm font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg p-3.5">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-[0.08em] text-neutral-600 mb-2">
                        Alamat Email
                    </label>
                    <TextInput
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        className="block w-full py-2.5 px-3.5"
                        placeholder="nama@gmail.com"
                        isFocused={true}
                        onChange={(e) => setData('email', e.target.value)}
                    />
                    <InputError message={errors.email} className="mt-1.5" />
                </div>

                <div className="pt-2 flex items-center justify-between gap-4">
                    <Link href={route('login')} className="text-xs font-medium text-neutral-500 hover:text-neutral-950">
                        ← Kembali masuk
                    </Link>
                    <PrimaryButton disabled={processing}>
                        {processing ? 'Mengirim...' : 'Kirim Tautan Reset'}
                    </PrimaryButton>
                </div>
            </form>
        </GuestLayout>
    );
}
