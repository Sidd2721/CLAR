export const spring = {
  soft: { type: 'spring', stiffness: 170, damping: 22 },
  snappy: { type: 'spring', stiffness: 420, damping: 32 },
  bouncy: { type: 'spring', stiffness: 300, damping: 18 },
} as const;

export const DURATIONS = {
  instant: 0.09,
  fast: 0.16,
  base: 0.26,
  slow: 0.52,
} as const;

export const ease = [0.22, 1, 0.36, 1] as const;

export const stagger = (step = 0.06) => ({
  hidden: {},
  show: {
    transition: {
      staggerChildren: step,
      delayChildren: 0.05,
    },
  },
});

export const rise = {
  hidden: { opacity: 1, y: 8 },
  show: { opacity: 1, y: 0, transition: spring.snappy },
};
