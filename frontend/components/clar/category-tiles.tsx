'use client';

import React, { useId, useMemo, useRef, useState } from 'react';
import { LayoutGroup, motion } from 'motion/react';
import {
  Utensils,
  ShoppingBag,
  Plane,
  Film,
  Zap,
  Package,
  Car,
  HeartPulse,
  Home,
  ShoppingBasket,
  GraduationCap,
  Check,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import type { Category } from '@/lib/api/client';
import { CANONICAL_CATEGORIES, CATEGORY_META, ESSENTIAL_CATEGORIES } from '@/lib/format';
import { getMotionTransition, useFxConfig } from '@/lib/motion';
import { cn } from '@/lib/utils';

export interface CategoryTilesProps {
  value: Category;
  onChange: (category: Category) => void;
  categories?: Category[];
  label?: string;
  disabled?: boolean;
  className?: string;
}

const CATEGORY_ICONS: Record<Category, LucideIcon> = {
  food: Utensils,
  shopping: ShoppingBag,
  travel: Plane,
  entertainment: Film,
  utilities: Zap,
  transport: Car,
  health: HeartPulse,
  other: Package,
  rent: Home,
  groceries: ShoppingBasket,
  education: GraduationCap,
};

const CATEGORY_GROUPS: Array<{ title: string; items: Category[] }> = [
  { title: 'Everyday', items: ['food', 'transport', 'other'] },
  { title: 'Lifestyle', items: ['shopping', 'entertainment'] },
  { title: 'Travel', items: ['travel'] },
  { title: 'Essentials', items: ['rent', 'groceries', 'utilities', 'health', 'education'] },
];

export function CategoryTiles({
  value,
  onChange,
  categories = CANONICAL_CATEGORIES,
  label = 'Category',
  disabled = false,
  className,
}: CategoryTilesProps) {
  const { fx } = useFxConfig();
  const groupId = useId();
  const labelId = useId();
  const groupRef = useRef<HTMLDivElement | null>(null);
  const [hoveredCat, setHoveredCat] = useState<Category | null>(null);
  const list = categories.length > 0 ? categories : CANONICAL_CATEGORIES;

  const grouped = useMemo(() => {
    const availableSet = new Set<Category>(list);
    const assigned = new Set<Category>();
    const sections = CATEGORY_GROUPS.map((grp) => {
      const items = grp.items.filter((c) => availableSet.has(c));
      items.forEach((c) => assigned.add(c));
      return { title: grp.title, items };
    }).filter((grp) => grp.items.length > 0);

    const extras = list.filter((c) => !assigned.has(c));
    if (extras.length > 0) {
      if (sections[0]) {
        sections[0] = { ...sections[0], items: [...sections[0].items, ...extras] };
      } else {
        sections.push({ title: 'Everyday', items: extras });
      }
    }
    return sections;
  }, [list]);

  const orderedCategories = useMemo(
    () => grouped.flatMap((g) => g.items),
    [grouped]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, cat: Category) => {
    const index = orderedCategories.indexOf(cat);
    if (index === -1) return;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      nextIdx = (index + 1) % orderedCategories.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      nextIdx = (index - 1 + orderedCategories.length) % orderedCategories.length;
    }
    if (nextIdx !== null) {
      const nextCat = orderedCategories[nextIdx];
      onChange(nextCat);
      const buttons = groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
      buttons?.[nextIdx]?.focus();
    }
  };

  const activeTransition = getMotionTransition('liquid', fx);
  const hoverTransition = getMotionTransition('snappy', fx);

  return (
    <div className={cn('space-y-3', className)}>
      {label && (
        <span id={labelId} className="block text-sm font-medium text-[var(--ink)]">
          {label}
        </span>
      )}
      <LayoutGroup id={groupId}>
        <div
          ref={groupRef}
          role="radiogroup"
          aria-labelledby={label ? labelId : undefined}
          aria-label={!label ? 'Spending category' : undefined}
          onMouseLeave={() => setHoveredCat(null)}
          className="space-y-3.5"
        >
          {grouped.map((group) => (
            <div key={group.title} className="space-y-1.5">
              <p className="text-xs font-medium text-[var(--ink-3)]">{group.title}</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {group.items.map((cat) => {
                  const selected = value === cat;
                  const hovered = hoveredCat === cat;
                  const Icon = CATEGORY_ICONS[cat] ?? Package;
                  const meta = CATEGORY_META[cat] ?? {
                    label: cat,
                    shortLabel: cat,
                    description: '',
                  };
                  const isEssential =
                    Boolean(meta.isEssential) || ESSENTIAL_CATEGORIES.includes(cat);

                  return (
                    <button
                      key={cat}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      tabIndex={selected ? 0 : -1}
                      disabled={disabled}
                      onClick={() => onChange(cat)}
                      onMouseEnter={() => setHoveredCat(cat)}
                      onFocus={() => setHoveredCat(cat)}
                      onBlur={() => setHoveredCat((prev) => (prev === cat ? null : prev))}
                      onKeyDown={(e) => handleKeyDown(e, cat)}
                      className={cn(
                        'group relative flex items-center gap-2.5 min-h-[48px] overflow-hidden px-3 py-2 rounded-[12px] text-left text-sm font-medium transition-[border-color,color,transform,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-2 disabled:opacity-50',
                        fx !== 'off' && 'hover:-translate-y-0.5 active:scale-[0.97]',
                        selected
                          ? 'border-2 border-[var(--brand-btn)] text-[var(--ink)] shadow-[var(--shadow-sm)]'
                          : 'border border-[var(--input-border)]/75 bg-[var(--surface-panel)] text-[var(--ink)] hover:border-[var(--brand-text)]'
                      )}
                    >
                      {hovered && !selected && fx !== 'off' && (
                        <motion.span
                          layoutId={`${groupId}-hover`}
                          transition={hoverTransition}
                          className="absolute inset-0 rounded-[10px] bg-[var(--brand-50)]/60"
                          aria-hidden="true"
                        />
                      )}
                      {selected && (
                        <motion.span
                          layoutId={fx === 'off' ? undefined : `${groupId}-active`}
                          transition={activeTransition}
                          className="absolute inset-0 rounded-[10px] bg-[var(--brand-50)]"
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={cn(
                          'relative z-10 inline-grid h-8 w-8 place-items-center rounded-[8px] shrink-0 transition-[background-color,color,transform] duration-150',
                          fx !== 'off' && 'group-hover:scale-105',
                          selected
                            ? 'bg-[var(--brand-btn)]/15 text-[var(--brand-text)]'
                            : 'bg-[var(--sunken)] text-[var(--ink-2)] group-hover:text-[var(--brand-text)]'
                        )}
                        aria-hidden="true"
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.75} />
                      </span>
                      <span className="relative z-10 min-w-0 flex-1">
                        <span className="block truncate">{meta.shortLabel}</span>
                        {isEssential && (
                          <span className="mt-0.5 inline-flex items-center gap-1 rounded-[6px] border border-[var(--hairline)] bg-[var(--panel)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--ink-2)]">
                            <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>Essential</span>
                          </span>
                        )}
                      </span>
                      {selected && (
                        <Check
                          className="relative z-10 h-4 w-4 shrink-0 text-[var(--brand-text)]"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </LayoutGroup>
    </div>
  );
}
