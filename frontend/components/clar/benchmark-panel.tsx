'use client';

import { cn } from '@/lib/utils';

type BenchmarkItem = {
  icon: string;
  label: string;
};

type Props = {
  title?: string;
  items: BenchmarkItem[];
  className?: string;
};

export function BenchmarkPanel({ title, items, className }: Props) {
  if (items.length === 0) return null;

  return (
    <div
      data-spot=""
      className={cn(
        'raised clar-hover mt-5 rounded-[12px] p-4 space-y-2.5 border border-[var(--hairline)]',
        className
      )}
    >
      <p className="text-sm font-medium text-ink">
        {title ?? 'If redirected, this could become:'}
      </p>

      <ul className="space-y-1.5 pl-1 text-sm text-ink-2">
        {items.map((item, idx) => (
          <li key={idx} className="flex items-start gap-2 leading-relaxed">
            <span aria-hidden="true" className="shrink-0">
              {item.icon}
            </span>
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
