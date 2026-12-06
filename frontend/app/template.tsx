'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
import { ease } from '@/lib/motion';

const NAV_ORDER = ['/overview', '/goals', '/insights', '/sandbox', '/history', '/check', '/settings'];
let previousPath = '';

function navIndex(path: string): number {
  const seg = '/' + (path.split('/')[1] ?? '');
  return NAV_ORDER.indexOf(seg);
}

export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const currIdx = navIndex(pathname);
  const prevIdx = navIndex(previousPath);
  const dir = currIdx >= 0 && prevIdx >= 0 ? Math.sign(currIdx - prevIdx) : 0;

  useEffect(() => {
    previousPath = pathname;
  }, [pathname]);

  return (
    <motion.div
      initial={{ opacity: 0, x: dir * 24, y: dir ? 0 : 8 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{ duration: 0.32, ease }}
      className="flex-1 flex flex-col"
    >
      {children}
    </motion.div>
  );
}
