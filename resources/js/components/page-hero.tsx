import { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { fadeUp } from '@/lib/motion';

interface Props {
    eyebrow?: string;
    title: string;
    description?: string;
    children?: ReactNode;
    icon?: ReactNode;
}

export default function PageHero({ eyebrow, title, description, children, icon }: Props) {
    const reduce = useReducedMotion();

    return (
        <section className="relative overflow-hidden bg-gradient-to-br from-tolo-green to-tolo-green-dark text-white py-14 sm:py-16 lg:py-20">
            {/* Soft animated glows — matches the TOLO News hero */}
            {!reduce && (
                <>
                    <motion.div
                        className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-white/10 blur-3xl"
                        animate={{ x: [0, 30, 0], y: [0, 15, 0] }}
                        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
                        aria-hidden
                    />
                    <motion.div
                        className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-tolo-yellow/20 blur-3xl"
                        animate={{ x: [0, -30, 0], y: [0, -15, 0] }}
                        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
                        aria-hidden
                    />
                </>
            )}

            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={reduce ? false : 'hidden'}
                    animate={reduce ? undefined : 'visible'}
                    variants={fadeUp}
                    className="max-w-2xl"
                >
                    {eyebrow && (
                        <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-xs font-semibold mb-4 backdrop-blur-sm text-white">
                            {icon}
                            {eyebrow}
                        </span>
                    )}

                    <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white">
                        {title}
                    </h1>

                    {description && (
                        <p className="mt-4 text-lg text-white/85 leading-relaxed max-w-2xl">
                            {description}
                        </p>
                    )}

                    {children && <div className="mt-6">{children}</div>}
                </motion.div>
            </div>
        </section>
    );
}