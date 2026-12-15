import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, useForm } from '@inertiajs/react';

export default function ResetPassword({ token, email }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        token: token,
        email: email,
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('password.store'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout>
            <Head title="Atur Ulang Kata Sandi" />

            <div className="mb-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                    Pemulihan Akses
                </p>
                <h1 className="mt-2 text-2xl sm:text-3xl font-semibold text-neutral-950 tracking-[-0.025em]">
                    Kata Sandi Baru
                </h1>
                <p className="mt-1.5 text-sm text-neutral-500">
                    Masukkan kata sandi baru untuk akun TemuBarang Anda.
                </p>
            </div>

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
                        autoComplete="username"
                        onChange={(e) => setData('email', e.target.value)}
                    />
                    <InputError message={errors.email} className="mt-1.5" />
                </div>

                <div>
                    <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-[0.08em] text-neutral-600 mb-2">
                        Kata Sandi Baru
                    </label>
                    <TextInput
                        id="password"
                        type="password"
                        name="password"
                        value={data.password}
                        className="block w-full py-2.5 px-3.5"
                        autoComplete="new-password"
                        isFocused={true}
                        onChange={(e) => setData('password', e.target.value)}
                    />
                    <InputError message={errors.password} className="mt-1.5" />
                </div>

                <div>
                    <label htmlFor="password_confirmation" className="block text-xs font-semibold uppercase tracking-[0.08em] text-neutral-600 mb-2">
                        Konfirmasi Kata Sandi
                    </label>
                    <TextInput
                        type="password"
                        id="password_confirmation"
                        name="password_confirmation"
                        value={data.password_confirmation}
                        className="block w-full py-2.5 px-3.5"
                        autoComplete="new-password"
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                    />
                    <InputError message={errors.password_confirmation} className="mt-1.5" />
                </div>

                <PrimaryButton className="w-full mt-2" disabled={processing}>
                    {processing ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
                </PrimaryButton>
            </form>
        </GuestLayout>
    );
}
