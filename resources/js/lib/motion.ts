import type { Variants } from 'framer-motion';

/* ─────────── Fade + slide up (used for section entries) ─────────── */
export const fadeUp: Variants = {
    hidden: { opacity: 0, y: 24 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
    },
};

/* ─────────── Stagger container — parents that reveal children ─────────── */
export const staggerContainer: Variants = {
    hidden: {},
    visible: {
        transition: {
            staggerChildren: 0.08,
            delayChildren: 0.05,
        },
    },
};

/* ─────────── Simple scale-in ─────────── */
export const scaleIn: Variants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: {
        opacity: 1,
        scale: 1,
        transition: { duration: 0.4, ease: 'easeOut' },
    },
};

/* ─────────── Card hover ─────────── */
export const cardHover = {
    rest: { y: 0, boxShadow: '0 0 0 rgba(0,0,0,0)' },
    hover: {
        y: -6,
        boxShadow: '0 12px 30px -10px rgba(0,135,62,0.25)',
        transition: { duration: 0.25, ease: 'easeOut' },
    },
};

/* ─────────── Viewport trigger config — used everywhere ─────────── */
export const viewportOnce = { once: true, amount: 0.15 } as const;