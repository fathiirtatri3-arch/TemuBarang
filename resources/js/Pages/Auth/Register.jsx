import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';

export default function Register() {
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const submit = (e) => {
        e.preventDefault();
        post(route('register'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout>
            <Head title="Daftar Akun" />

            <div className="mb-8">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                    Pendaftaran Warga
                </p>
                <h1 className="mt-2 text-2xl sm:text-3xl font-semibold text-neutral-950 tracking-[-0.025em]">
                    Buat Akun TemuBarang
                </h1>
                <p className="text-sm text-neutral-500 mt-1.5">
                    Gunakan alamat Gmail aktif untuk verifikasi akun Anda.
                </p>
            </div>

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label htmlFor="name" className="block text-xs font-semibold uppercase tracking-[0.08em] text-neutral-600 mb-2">
                        Nama Lengkap
                    </label>
                    <input
                        id="name"
                        type="text"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        className={`block w-full px-3.5 py-2.5 text-sm bg-white border ${
                            errors.name ? 'border-rose-500' : 'border-neutral-300'
                        } rounded-lg focus:ring-1 focus:ring-neutral-950 focus:border-neutral-950`}
                        placeholder="Budi Santoso"
                        autoFocus
                        required
                    />
                    {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
                </div>

                <div>
                    <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-[0.08em] text-neutral-600 mb-2">
                        Alamat Email (Gmail)
                    </label>
                    <input
                        id="email"
                        type="email"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        className={`block w-full px-3.5 py-2.5 text-sm bg-white border ${
                            errors.email ? 'border-rose-500' : 'border-neutral-300'
                        } rounded-lg focus:ring-1 focus:ring-neutral-950 focus:border-neutral-950`}
                        placeholder="nama@gmail.com"
                        required
                    />
                    {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
                </div>

                <div>
                    <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-[0.08em] text-neutral-600 mb-2">
                        Kata Sandi
                    </label>
                    <div className="relative">
                        <input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            className={`block w-full pl-3.5 pr-10 py-2.5 text-sm bg-white border ${
                                errors.password ? 'border-rose-500' : 'border-neutral-300'
                            } rounded-lg focus:ring-1 focus:ring-neutral-950 focus:border-neutral-950`}
                            placeholder="Minimal 8 karakter"
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-neutral-400 hover:text-neutral-700"
                            aria-label="Tampilkan kata sandi"
                        >
                            <span className="material-symbols-outlined text-[18px]">
                                {showPassword ? 'visibility_off' : 'visibility'}
                            </span>
                        </button>
                    </div>
                    {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password}</p>}
                </div>

                <div>
                    <label htmlFor="password_confirmation" className="block text-xs font-semibold uppercase tracking-[0.08em] text-neutral-600 mb-2">
                        Konfirmasi Kata Sandi
                    </label>
                    <div className="relative">
                        <input
                            id="password_confirmation"
                            type={showConfirmPassword ? 'text' : 'password'}
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            className={`block w-full pl-3.5 pr-10 py-2.5 text-sm bg-white border ${
                                errors.password_confirmation ? 'border-rose-500' : 'border-neutral-300'
                            } rounded-lg focus:ring-1 focus:ring-neutral-950 focus:border-neutral-950`}
                            placeholder="Ulangi kata sandi"
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-neutral-400 hover:text-neutral-700"
                            aria-label="Tampilkan konfirmasi kata sandi"
                        >
                            <span className="material-symbols-outlined text-[18px]">
                                {showConfirmPassword ? 'visibility_off' : 'visibility'}
                            </span>
                        </button>
                    </div>
                    {errors.password_confirmation && (
                        <p className="mt-1 text-xs text-rose-600">{errors.password_confirmation}</p>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={processing}
                    className="w-full flex justify-center items-center py-3 px-5 rounded-full text-sm font-semibold text-white bg-neutral-950 hover:bg-neutral-800 transition-colors disabled:opacity-50 mt-2"
                >
                    {processing ? 'Mendaftarkan...' : 'Daftar Akun'}
                </button>

                <p className="text-center text-sm text-neutral-500 pt-3 border-t border-neutral-200">
                    Sudah punya akun?{' '}
                    <Link href={route('login')} className="text-neutral-950 hover:underline font-semibold">
                        Masuk Sekarang
                    </Link>
                </p>
            </form>
        </GuestLayout>
    );
}
