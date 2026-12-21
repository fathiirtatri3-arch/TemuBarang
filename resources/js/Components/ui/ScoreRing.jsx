import { motion } from 'framer-motion';

/** Cincin skor kecocokan (0-100) yang terisi dengan animasi. */
export default function ScoreRing({ value = 0, size = 44 }) {
    const score = Math.max(0, Math.min(100, Number(value) || 0));
    const stroke = 4;
    const r = (size - stroke) / 2;
    const tone =
        score >= 65 ? 'text-brand-600' : score >= 35 ? 'text-saffron-500' : 'text-ink-400';

    return (
        <div className="relative shrink-0" style={{ width: size, height: size }}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={stroke}
                    className="text-ink-200"
                />
                <motion.circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    className={tone}
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: score / 100 }}
                    transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
                />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-ink-900 tabular-nums">
                {Math.round(score)}
            </span>
        </div>
    );
}
