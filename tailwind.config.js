import defaultTheme from 'tailwindcss/defaultTheme';
import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/views/**/*.blade.php',
        './resources/js/**/*.jsx',
    ],

    theme: {
        extend: {
            fontFamily: {
                sans: ['Plus Jakarta Sans', ...defaultTheme.fontFamily.sans],
            },
            colors: {
                // Aksen utama: teal tua (identitas layanan kelurahan)
                brand: {
                    50: '#EBF6F4',
                    100: '#D2EBE7',
                    200: '#A7D6CF',
                    300: '#75BBB2',
                    400: '#479D94',
                    500: '#2A8078',
                    600: '#1E6862',
                    700: '#175450',
                    800: '#124341',
                    900: '#0E3433',
                    950: '#082221',
                },
                // Netral hangat berundertone teal (pengganti neutral/slate/gray)
                ink: {
                    50: '#F7F6F1',
                    100: '#EEECE4',
                    200: '#DFDCD1',
                    300: '#C5C2B5',
                    400: '#9A998C',
                    500: '#767769',
                    600: '#5B5D53',
                    700: '#44473F',
                    800: '#2D3330',
                    900: '#1A2321',
                    950: '#0F1A19',
                },
                canvas: '#F3F1EA',
                // Aksen hangat untuk penanda status & sorotan kecil
                saffron: {
                    50: '#FFF8E6',
                    100: '#FDEFC2',
                    500: '#E3A21A',
                    700: '#A8700A',
                },
            },
        },
    },

    plugins: [forms],
};
