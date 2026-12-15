import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';

export default function Login({ status, canResetPassword }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const [showPassword, setShowPassword] = useState(false);

    const submit = (e) => {
        e.preventDefault();
        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <GuestLayout>
            <Head title="Masuk" />

            <div className="mb-8">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                    Akses Akun
                </p>
                <h1 className="mt-2 text-2xl sm:text-3xl font-semibold text-neutral-950 tracking-[-0.025em]">
                    Masuk ke TemuBarang
                </h1>
                <p className="text-sm text-neutral-500 mt-1.5">
                    Gunakan email dan kata sandi yang terdaftar.
                </p>
            </div>

            {status && (
                <div className="mb-5 text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg p-3.5">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-5">
                <div>
                    <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-[0.08em] text-neutral-600 mb-2">
                        Alamat Email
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
                        autoComplete="username"
                        autoFocus
                        required
                    />
                    {errors.email && <p className="mt-1.5 text-xs text-rose-600">{errors.email}</p>}
                </div>

                <div>
                    <div className="flex items-center justify-between mb-2">
                        <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-[0.08em] text-neutral-600">
                            Kata Sandi
                        </label>
                        {canResetPassword && (
                            <Link
                                href={route('password.request')}
                                className="text-xs font-medium text-neutral-500 hover:text-neutral-950 transition-colors"
                            >
                                Lupa kata sandi?
                            </Link>
                        )}
                    </div>
                    <div className="relative">
                        <input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            className={`block w-full pl-3.5 pr-10 py-2.5 text-sm bg-white border ${
                                errors.password ? 'border-rose-500' : 'border-neutral-300'
                            } rounded-lg focus:ring-1 focus:ring-neutral-950 focus:border-neutral-950`}
                            placeholder="Masukkan kata sandi"
                            autoComplete="current-password"
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-neutral-400 hover:text-neutral-700"
                            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                        >
                            <span className="material-symbols-outlined text-[18px]">
                                {showPassword ? 'visibility_off' : 'visibility'}
                            </span>
                        </button>
                    </div>
                    {errors.password && <p className="mt-1.5 text-xs text-rose-600">{errors.password}</p>}
                </div>

                <label className="flex items-center cursor-pointer pt-0.5">
                    <input
                        type="checkbox"
                        checked={data.remember}
                        onChange={(e) => setData('remember', e.target.checked)}
                        className="h-4 w-4 text-neutral-950 focus:ring-neutral-950 border-neutral-300 rounded cursor-pointer"
                    />
                    <span className="ml-2.5 text-sm text-neutral-600">Ingat saya di perangkat ini</span>
                </label>

                <button
                    type="submit"
                    disabled={processing}
                    className="w-full flex justify-center items-center py-3 px-5 rounded-full text-sm font-semibold text-white bg-neutral-950 hover:bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-neutral-950 transition-colors disabled:opacity-50"
                >
                    {processing ? 'Memproses...' : 'Masuk'}
                </button>

                <p className="text-center text-sm text-neutral-500 pt-3 border-t border-neutral-200">
                    Belum punya akun?{' '}
                    <Link href={route('register')} className="text-neutral-950 hover:underline font-semibold">
                        Daftar Sekarang
                    </Link>
                </p>
            </form>
        </GuestLayout>
    );
}
