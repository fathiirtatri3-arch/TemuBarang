import { useEffect, useRef } from 'react';
import { animate, useInView, useReducedMotion } from 'framer-motion';

/**
 * Angka yang menghitung naik saat pertama kali terlihat di layar.
 * Dipakai untuk statistik nyata (bukan angka dekoratif).
 */
export default function AnimatedNumber({ value = 0, duration = 1.1, className = '' }) {
    const ref = useRef(null);
    const inView = useInView(ref, { once: true });
    const reduceMotion = useReducedMotion();

    useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;

        const target = Number(value) || 0;
        if (!inView || reduceMotion) {
            el.textContent = target.toLocaleString('id-ID');
            return undefined;
        }

        const controls = animate(0, target, {
            duration,
            ease: [0.22, 1, 0.36, 1],
            onUpdate: (v) => {
                el.textContent = Math.round(v).toLocaleString('id-ID');
            },
        });
        return () => controls.stop();
    }, [value, inView, reduceMotion, duration]);

    return (
        <span ref={ref} className={`tabular-nums ${className}`}>
            0
        </span>
    );
}
