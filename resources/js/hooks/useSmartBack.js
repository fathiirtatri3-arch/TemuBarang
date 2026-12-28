import { usePage } from '@inertiajs/react';

const STORAGE_KEY = 'temubarang_nav_history';
const MAX_HISTORY = 15;

const ROUTE_LABEL_PATTERNS = [
    { pattern: /^\/admin\/claims\/\d+/, label: 'Detail Klaim' },
    { pattern: /^\/admin\/claims\/?$/, label: 'Manajemen Klaim' },
    { pattern: /^\/admin\/users\/\d+/, label: 'Detail Pengguna' },
    { pattern: /^\/admin\/users\/?$/, label: 'Kelola Pengguna' },
    { pattern: /^\/admin\/reports\/\d+\/followup/, label: 'Berita Acara Tindak Lanjut' },
    { pattern: /^\/admin\/?$/, label: 'Verifikasi Laporan' },
    { pattern: /^\/matches\/\d+\/\d+/, label: 'Detail Pencocokan' },
    { pattern: /^\/matches\/?$/, label: 'Pencocokan AI' },
    { pattern: /^\/reports\/create\/?$/, label: 'Buat Laporan' },
    { pattern: /^\/reports\/\d+\/edit/, label: 'Edit Laporan' },
    { pattern: /^\/reports\/\d+\/match/, label: 'Hasil Pencocokan' },
    { pattern: /^\/reports\/\d+/, label: 'Detail Laporan' },
    { pattern: /^\/reports\/?$/, label: 'Semua Laporan' },
    { pattern: /^\/barang-temuan\/?$/, label: 'Papan Temuan' },
    { pattern: /^\/search\/?$/, label: 'Cari Barang' },
    { pattern: /^\/notifications\/?$/, label: 'Notifikasi' },
    { pattern: /^\/profile\/?$/, label: 'Profil Saya' },
    { pattern: /^\/dashboard\/?$/, label: 'Dashboard' },
];

export function resolveRouteLabel(url = '') {
    const path = String(url).split('?')[0];
    const found = ROUTE_LABEL_PATTERNS.find((r) => r.pattern.test(path));
    return found ? found.label : 'Halaman Sebelumnya';
}

function readHistory() {
    if (typeof window === 'undefined') return [];
    try {
        const raw = window.sessionStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeHistory(stack) {
    if (typeof window === 'undefined') return;
    try {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(stack.slice(-MAX_HISTORY)));
    } catch {
        // abaikan jika sessionStorage dibatasi
    }
}

/**
 * Dipanggil sekali di AuthenticatedLayout setiap kali URL berubah.
 * Menjaga stack riwayat bersih tanpa duplikasi beruntun atau loop A -> B -> A.
 */
export function recordNavigation(currentUrl) {
    if (typeof window === 'undefined' || !currentUrl) return;
    const cleanCurrent = String(currentUrl);
    const currentPath = cleanCurrent.split('?')[0];
    const stack = readHistory();

    // Jika URL terakhir sama (hanya re-render), jangan push lagi
    const last = stack[stack.length - 1];
    if (last && last.path === currentPath) {
        if (last.url !== cleanCurrent) {
            stack[stack.length - 1] = { url: cleanCurrent, path: currentPath, label: resolveRouteLabel(currentPath) };
            writeHistory(stack);
        }
        return;
    }

    // Jika user kembali ke halaman yang sudah ada sebelumnya di stack, potong stack sampai titik itu
    const existingIdx = stack.findIndex((item) => item.path === currentPath);
    if (existingIdx !== -1) {
        const trimmed = stack.slice(0, existingIdx + 1);
        trimmed[existingIdx] = { url: cleanCurrent, path: currentPath, label: resolveRouteLabel(currentPath) };
        writeHistory(trimmed);
        return;
    }

    stack.push({
        url: cleanCurrent,
        path: currentPath,
        label: resolveRouteLabel(currentPath),
    });
    writeHistory(stack);
}

/**
 * Mengembalikan URL & label tombol "Kembali ke ..." secara dinamis
 * sesuai halaman asal tempat user datang.
 */
export function useSmartBack(fallbackUrl = '/dashboard', fallbackLabel = 'Dashboard') {
    const { url: currentUrl } = usePage();
    const currentPath = String(currentUrl || '').split('?')[0];

    // 1. Prioritas tertinggi: query param ?from=/path/asal (aman, hanya path internal)
    if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const explicitFrom = params.get('from');
        if (explicitFrom && explicitFrom.startsWith('/') && !explicitFrom.startsWith('//')) {
            const fromPath = explicitFrom.split('?')[0];
            if (fromPath !== currentPath) {
                return {
                    backUrl: explicitFrom,
                    backLabel: resolveRouteLabel(fromPath),
                    fromPath,
                    isFrom: (prefix) => fromPath.startsWith(prefix),
                };
            }
        }
    }

    // 2. Baca riwayat navigasi sessionStorage
    const stack = readHistory();
    let prev = null;
    for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i]?.path && stack[i].path !== currentPath) {
            prev = stack[i];
            break;
        }
    }

    if (prev) {
        return {
            backUrl: prev.url,
            backLabel: prev.label || resolveRouteLabel(prev.path),
            fromPath: prev.path,
            isFrom: (prefix) => prev.path.startsWith(prefix),
        };
    }

    // 3. Fallback default jika user membuka URL langsung di tab baru
    const fallbackPath = String(fallbackUrl).split('?')[0];
    return {
        backUrl: fallbackUrl,
        backLabel: fallbackLabel || resolveRouteLabel(fallbackPath),
        fromPath: fallbackPath,
        isFrom: (prefix) => fallbackPath.startsWith(prefix),
    };
}

export default useSmartBack;
