import { motion } from 'framer-motion';

export const EASE = [0.22, 1, 0.36, 1];

/** Muncul sekali dengan naik halus. */
export function Reveal({ children, delay = 0, y = 14, className = '' }) {
    return (
        <motion.div
            className={className}
            initial={{ opacity: 0, y }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay, ease: EASE }}
        >
            {children}
        </motion.div>
    );
}

const containerVariants = (step, delay) => ({
    hidden: {},
    visible: { transition: { staggerChildren: step, delayChildren: delay } },
});

const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } },
};

/** Anak-anaknya (StaggerItem) muncul bergantian. */
export function Stagger({ children, className = '', step = 0.05, delay = 0, as = 'div' }) {
    const Tag = motion[as] || motion.div;
    return (
        <Tag className={className} initial="hidden" animate="visible" variants={containerVariants(step, delay)}>
            {children}
        </Tag>
    );
}

export function StaggerItem({ children, className = '', as = 'div', ...rest }) {
    const Tag = motion[as] || motion.div;
    return (
        <Tag className={className} variants={itemVariants} {...rest}>
            {children}
        </Tag>
    );
}
