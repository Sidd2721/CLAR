export const spring = {
  snappy: { type: 'spring', stiffness: 520, damping: 34 },
  soft: { type: 'spring', stiffness: 260, damping: 28 },
  liquid: { type: 'spring', stiffness: 170, damping: 18 },
  bouncy: { type: 'spring', stiffness: 300, damping: 18 },
} as const;

export const DURATIONS = {
  instant: 0.08,
  press: 0.08,
  hover: 0.14,
  fast: 0.14,
  settle: 0.22,
  expand: 0.24,
  base: 0.24,
  route: 0.48,
  slow: 0.48,
} as const;

export const ease = [0.22, 1, 0.36, 1] as const;
export const easeLiquid = ease;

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
