'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ChevronDown, HelpCircle, Pencil, ShieldCheck } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { AmountInput } from './amount-input';
import { CategoryTiles } from './category-tiles';
import { Banner } from './banner';
import { LiquidButton } from './liquid-button';
import { DatePicker, getPlannedDatePresets } from './date-picker';
import { addDaysIST, todayIST } from '@/lib/dates';
import { CANONICAL_CATEGORIES, ESSENTIAL_CATEGORIES, formatINR } from '@/lib/format';
import type { Category, Persona } from '@/lib/api/client';
import {
  loadCheckDraft,
  saveCheckDraft,
  type CheckDraft,
  type UserNumbersProfile,
} from '@/contexts/SessionContext';
import { cn } from '@/lib/utils';

const checkSchema = z.object({
  amount: z
    .number({ invalid_type_error: 'Enter an amount greater than ₹0.' })
    .positive('Enter an amount greater than ₹0.')
    .max(10_000_000, 'Amount must be ₹1,00,00,000 or less.'),
  category: z.enum([
    'food',
    'shopping',
    'travel',
    'entertainment',
    'utilities',
    'transport',
    'health',
    'other',
    'rent',
    'groceries',
    'education',
  ]),
  isEssential: z.boolean(),
  monthly_income: z
    .number({ invalid_type_error: 'Enter your monthly income.' })
    .positive('Monthly income must be greater than ₹0.')
    .max(10_000_000, 'Monthly income must be ₹1,00,00,000 or less.'),
  hourly_earnings: z
    .number({ invalid_type_error: 'Enter your hourly earnings.' })
    .positive('Hourly earnings must be greater than ₹0.')
    .max(100_000, 'Hourly earnings must be ₹1,00,000 or less.'),
  spends_per_day: z
    .number({ invalid_type_error: 'Enter a whole number.' })
    .int('Enter a whole number.')
    .min(0, 'Cannot be negative.')
    .max(50, 'Maximum 50 spends per day.'),
  small_spend_total: z
    .number({ invalid_type_error: 'Enter a valid amount.' })
    .min(0, 'Cannot be negative.')
    .max(500_000, 'Maximum ₹5,00,000.'),
  discretionary_budget: z
    .number({ invalid_type_error: 'Enter a valid budget.' })
    .min(0, 'Cannot be negative.')
    .max(10_000_000, 'Maximum ₹1,00,00,000.'),
  goal_active: z.boolean(),
  planned_date: z.string().nullable().optional(),
});

export type CheckFormValues = z.infer<typeof checkSchema>;

export interface IntentFormNumbers {
  monthly_income: number;
  hourly_earnings: number;
  spends_per_day: number;
  small_spend_total: number;
  discretionary_budget: number;
  goal_active: boolean;
}

export interface IntentFormSubmitPayload {
  amount: number;
  category: Category;
  isEssential: boolean;
  plannedDate?: string | null;
  numbers: IntentFormNumbers;
  numbersDirty: boolean;
}

interface IntentFormProps {
  persona: Persona;
  categories?: Category[];
  initialAmount?: number | null;
  profile?: UserNumbersProfile | null;
  onSaveProfile?: (numbers: IntentFormNumbers) => Promise<void>;
  onSubmit: (payload: IntentFormSubmitPayload) => Promise<void>;
  isLoading: boolean;
  submitLabel?: string;
  hideYourNumbersCollapse?: boolean;
  stickyMobileSubmit?: boolean;
  amountInputRef?: React.RefObject<HTMLInputElement | null>;
}

const EXAMPLE_NUMBERS: IntentFormNumbers = {
  monthly_income: 40000,
  hourly_earnings: 250,
  spends_per_day: 2,
  small_spend_total: 1500,
  discretionary_budget: 15000,
  goal_active: true,
};

export function IntentForm({
  persona,
  categories,
  initialAmount = null,
  profile = null,
  onSaveProfile,
  onSubmit,
  isLoading,
  submitLabel = 'Check this spend',
  hideYourNumbersCollapse = false,
  stickyMobileSubmit = false,
}: IntentFormProps) {
  const effectiveNumbers: IntentFormNumbers =
    profile && profile.monthly_income > 0
      ? {
          monthly_income: profile.monthly_income,
          hourly_earnings: profile.hourly_earnings || Math.round(profile.monthly_income / 160),
          spends_per_day: profile.spends_per_day,
          small_spend_total: profile.small_spend_total,
          discretionary_budget:
            profile.discretionary_budget > 0
              ? profile.discretionary_budget
              : Math.round(profile.monthly_income * 0.35),
          goal_active: profile.goal_active,
        }
      : EXAMPLE_NUMBERS;

  const isUsingExamples = !profile || Boolean(profile.is_example);

  const [numbersExpanded, setNumbersExpanded] = useState(
    hideYourNumbersCollapse || isUsingExamples
  );
  const [optionalExpanded, setOptionalExpanded] = useState(true);
  const [showWhyAsk, setShowWhyAsk] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const draft: CheckDraft | null =
    typeof window !== 'undefined' ? loadCheckDraft() : null;

  const initialCategory: Category = draft?.category ?? 'food';
  const initialCategoryIsEssential = ESSENTIAL_CATEGORIES.includes(initialCategory);
  const initialEssential =
    draft?.isEssential !== undefined
      ? Boolean(draft.isEssential)
      : initialCategoryIsEssential;

  const essentialManualRef = useRef<boolean>(
    draft?.isEssential !== undefined &&
      Boolean(draft.isEssential) !== initialCategoryIsEssential
  );

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<CheckFormValues>({
    resolver: zodResolver(checkSchema),
    mode: 'onBlur',
    defaultValues: {
      amount:
        initialAmount && initialAmount > 0
          ? initialAmount
          : draft?.amount && draft.amount > 0
            ? draft.amount
            : (undefined as unknown as number),
      category: initialCategory,
      isEssential: initialEssential,
      monthly_income: draft?.monthlyIncome ?? effectiveNumbers.monthly_income,
      hourly_earnings: draft?.hourlyIncome ?? effectiveNumbers.hourly_earnings,
      spends_per_day: draft?.dailySpendCount ?? effectiveNumbers.spends_per_day,
      small_spend_total:
        draft?.monthlyMicroSpendTotal ?? effectiveNumbers.small_spend_total,
      discretionary_budget:
        draft?.discretionaryBudget ?? effectiveNumbers.discretionary_budget,
      goal_active: draft?.goalActive ?? effectiveNumbers.goal_active,
      planned_date: draft?.plannedDate ?? todayIST(),
    },
  });

  useEffect(() => {
    if (!profile) return;
    if (!profile.is_example && !hideYourNumbersCollapse) {
      setNumbersExpanded(false);
    }
    const existingDraft = loadCheckDraft();
    if (!existingDraft?.monthlyIncome && profile.monthly_income > 0) {
      setValue('monthly_income', profile.monthly_income);
    }
    if (!existingDraft?.hourlyIncome && profile.hourly_earnings > 0) {
      setValue('hourly_earnings', profile.hourly_earnings);
    }
    if (existingDraft?.dailySpendCount === undefined) {
      setValue('spends_per_day', profile.spends_per_day);
    }
    if (existingDraft?.monthlyMicroSpendTotal === undefined) {
      setValue('small_spend_total', profile.small_spend_total);
    }
    if (!existingDraft?.discretionaryBudget && profile.discretionary_budget > 0) {
      setValue('discretionary_budget', profile.discretionary_budget);
    }
    if (existingDraft?.goalActive === undefined) {
      setValue('goal_active', profile.goal_active);
    }
  }, [profile, hideYourNumbersCollapse, setValue]);

  useEffect(() => {
    const subscription = watch((values) => {
      saveCheckDraft({
        amount: typeof values.amount === 'number' ? values.amount : null,
        category: values.category,
        isEssential: values.isEssential,
        monthlyIncome: values.monthly_income,
        hourlyIncome: values.hourly_earnings,
        dailySpendCount: values.spends_per_day,
        monthlyMicroSpendTotal: values.small_spend_total,
        discretionaryBudget: values.discretionary_budget,
        goalActive: values.goal_active,
        plannedDate: values.planned_date ?? null,
        persona,
      });
    });
    return () => subscription.unsubscribe();
  }, [watch, persona]);

  const monthlyIncomeVal = watch('monthly_income');
  const hourlyIncomeVal = watch('hourly_earnings');
  const goalActiveVal = watch('goal_active');
  const amountVal = watch('amount');
  const isEssentialVal = watch('isEssential');

  const handleSaveNumbers = async () => {
    if (!onSaveProfile) {
      setNumbersExpanded(false);
      return;
    }
    const vals = getValues();
    setSavingProfile(true);
    try {
      await onSaveProfile({
        monthly_income: Number(vals.monthly_income) || EXAMPLE_NUMBERS.monthly_income,
        hourly_earnings: Number(vals.hourly_earnings) || EXAMPLE_NUMBERS.hourly_earnings,
        spends_per_day: Number(vals.spends_per_day) || 0,
        small_spend_total: Number(vals.small_spend_total) || 0,
        discretionary_budget:
          Number(vals.discretionary_budget) || EXAMPLE_NUMBERS.discretionary_budget,
        goal_active: Boolean(vals.goal_active),
      });
      setNumbersExpanded(false);
    } finally {
      setSavingProfile(false);
    }
  };

  const onFormSubmit = async (values: CheckFormValues) => {
    const nextNumbers: IntentFormNumbers = {
      monthly_income: values.monthly_income,
      hourly_earnings: values.hourly_earnings,
      spends_per_day: values.spends_per_day,
      small_spend_total: values.small_spend_total,
      discretionary_budget: values.discretionary_budget,
      goal_active: values.goal_active,
    };

    const numbersDirty =
      !profile ||
      profile.is_example ||
      profile.monthly_income !== nextNumbers.monthly_income ||
      profile.hourly_earnings !== nextNumbers.hourly_earnings ||
      profile.spends_per_day !== nextNumbers.spends_per_day ||
      profile.small_spend_total !== nextNumbers.small_spend_total ||
      profile.discretionary_budget !== nextNumbers.discretionary_budget;

    await onSubmit({
      amount: values.amount,
      category: values.category,
      isEssential: values.isEssential,
      plannedDate: values.planned_date ?? null,
      numbers: nextNumbers,
      numbersDirty,
    });
  };

  const availableCategories =
    categories && categories.length > 0 ? categories : CANONICAL_CATEGORIES;

  const amountInvalid = !amountVal || amountVal <= 0;

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} noValidate className="space-y-5">
      {isUsingExamples && (
        <Banner variant="info">
          Using example numbers ({formatINR(EXAMPLE_NUMBERS.monthly_income)} a month,{' '}
          {formatINR(EXAMPLE_NUMBERS.hourly_earnings)} an hour). Adjust yours below when ready.
        </Banner>
      )}

      <Card tier="panel" className="rounded-[20px] p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-ink">
            Spend details
          </h2>
          <span className="text-xs text-ink-3">Required</span>
        </div>

        <Controller
          name="amount"
          control={control}
          render={({ field }) => (
            <AmountInput
              id="amount"
              label="How much are you about to spend?"
              value={field.value}
              onChange={(val) =>
                field.onChange(val ?? (undefined as unknown as number))
              }
              onBlur={field.onBlur}
              error={errors.amount?.message}
              quickChips={[500, 1000, 2500, 5000]}
              size="lg"
            />
          )}
        />

        <Controller
          name="category"
          control={control}
          render={({ field }) => (
            <CategoryTiles
              value={field.value}
              onChange={(nextCat) => {
                field.onChange(nextCat);
                const nextIsEssential = ESSENTIAL_CATEGORIES.includes(nextCat);
                if (nextIsEssential) {
                  // Essential categories always enable calm essential handling unless user toggles it off afterward
                  essentialManualRef.current = false;
                  setValue('isEssential', true, {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                } else if (!essentialManualRef.current) {
                  setValue('isEssential', false, {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                }
              }}
              categories={availableCategories}
            />
          )}
        />

        <Controller
          name="planned_date"
          control={control}
          render={({ field }) => (
            <div className="space-y-1.5">
              <Label htmlFor="planned-date" className="text-sm font-medium text-ink">
                Planned date (optional)
              </Label>
              <DatePicker
                id="planned-date"
                label="Planned date"
                value={field.value ?? todayIST()}
                onChange={(next) => field.onChange(next)}
                min={todayIST()}
                max={addDaysIST(todayIST(), 365)}
                presets={getPlannedDatePresets()}
              />
            </div>
          )}
        />

        <Controller
          name="isEssential"
          control={control}
          render={({ field }) => (
            <div
              className={cn(
                'flex items-center justify-between gap-4 rounded-[12px] border px-4 py-3 transition-colors',
                isEssentialVal
                  ? 'border-[var(--brand-btn)]/40 bg-[var(--brand-50)]/60'
                  : 'border-[var(--hairline)] bg-[var(--sunken)]/70'
              )}
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck
                    className="h-4 w-4 text-[var(--brand-text)] shrink-0"
                    aria-hidden="true"
                  />
                  <Label
                    htmlFor="essential-expense"
                    className="text-sm font-medium text-ink cursor-pointer"
                  >
                    Essential spend
                  </Label>
                </div>
                <p className="text-xs text-ink-2 leading-relaxed">
                  Essential spends receive calm, supportive framing and never show Pause and reconsider.
                </p>
              </div>
              <Switch
                id="essential-expense"
                checked={Boolean(field.value)}
                onCheckedChange={(checked) => {
                  const defaultForCat = ESSENTIAL_CATEGORIES.includes(
                    getValues('category')
                  );
                  essentialManualRef.current = checked !== defaultForCat;
                  field.onChange(checked);
                }}
              />
            </div>
          )}
        />
      </Card>

      {/* Your numbers */}
      <Card tier="panel" className="rounded-[20px] p-5 sm:p-6 space-y-4">
        {!numbersExpanded ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink clar-num tabular-nums">
              Using {formatINR(monthlyIncomeVal || 0)} a month,{' '}
              {formatINR(hourlyIncomeVal || 0)} an hour
              {goalActiveVal ? ', goal tracking on.' : '.'}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setNumbersExpanded(true)}
              className="min-h-[40px] rounded-[12px]"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold font-display text-ink">
                  Your numbers
                </h2>
                <p className="text-xs text-ink-3">
                  Income and budget power work-hours and budget share.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowWhyAsk((p) => !p)}
                aria-expanded={showWhyAsk}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--brand-text)] hover:underline min-h-[36px] rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Why we ask
              </button>
            </div>

            {showWhyAsk && (
              <p className="text-xs text-ink-2 rounded-[12px] border border-[var(--hairline)] bg-[var(--sunken)]/70 p-3 leading-relaxed">
                CLAR never connects to your bank. These numbers let the deterministic engine
                compute your work-hours cost, discretionary share, and goal timeline shift.
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <Controller
                name="monthly_income"
                control={control}
                render={({ field }) => (
                  <NumberField
                    id="monthlyIncome"
                    label="Monthly take-home (₹)"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.monthly_income?.message}
                  />
                )}
              />
              <Controller
                name="hourly_earnings"
                control={control}
                render={({ field }) => (
                  <NumberField
                    id="hourlyIncome"
                    label="Hourly earnings (₹)"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.hourly_earnings?.message}
                  />
                )}
              />
              <Controller
                name="discretionary_budget"
                control={control}
                render={({ field }) => (
                  <NumberField
                    id="discretionaryBudget"
                    label="Monthly flexible budget (₹)"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.discretionary_budget?.message}
                  />
                )}
              />
            </div>

            <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--sunken)]/60 p-3.5 space-y-3">
              <button
                type="button"
                aria-expanded={optionalExpanded}
                onClick={() => setOptionalExpanded((prev) => !prev)}
                className="w-full flex items-center justify-between gap-2 text-left text-xs font-semibold text-ink-2 min-h-[28px] rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <span>Optional habit details (daily pace and small spends)</span>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 transition-transform duration-200',
                    optionalExpanded && 'rotate-180'
                  )}
                  aria-hidden="true"
                />
              </button>

              {optionalExpanded && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <Controller
                    name="spends_per_day"
                    control={control}
                    render={({ field }) => (
                      <NumberField
                        id="dailySpendCount"
                        label="Spends already made today"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        error={errors.spends_per_day?.message}
                      />
                    )}
                  />
                  <Controller
                    name="small_spend_total"
                    control={control}
                    render={({ field }) => (
                      <NumberField
                        id="monthlyMicroSpendTotal"
                        label="Small spends this month (₹)"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        error={errors.small_spend_total?.message}
                      />
                    )}
                  />
                </div>
              )}
            </div>

            {!hideYourNumbersCollapse && (
              <div className="flex justify-end pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={savingProfile}
                  onClick={handleSaveNumbers}
                  className="min-h-[40px] rounded-[12px]"
                >
                  {savingProfile
                    ? 'Saving...'
                    : onSaveProfile
                      ? 'Save numbers to my account'
                      : 'Save numbers in this browser'}
                </Button>
              </div>
            )}
          </div>
        )}
      </Card>

      <div
        className={cn(
          stickyMobileSubmit &&
            'sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:static z-20 pt-2 pb-1 bg-[var(--canvas)]/90 md:bg-transparent backdrop-blur-sm md:backdrop-blur-none'
        )}
      >
        <LiquidButton
          type="submit"
          size="lg"
          loading={isLoading}
          disabled={isLoading || amountInvalid}
          disabledReason={
            amountInvalid ? 'Enter an amount above ₹0 to run a check.' : undefined
          }
          className="w-full min-h-[48px] text-base"
        >
          {submitLabel}
        </LiquidButton>
      </div>
    </form>
  );
}

function NumberField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (val: number) => void;
  onBlur: () => void;
  error?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-medium text-ink-2">
        {label}
      </Label>
      <Input
        id={id}
        type="number"
        min={0}
        value={Number.isFinite(value) ? value : ''}
        onChange={(e) => {
          const parsed = e.target.value === '' ? 0 : Number(e.target.value);
          onChange(Number.isFinite(parsed) ? parsed : 0);
        }}
        onBlur={onBlur}
        aria-invalid={Boolean(error)}
        className="h-11 rounded-[12px] clar-num tabular-nums"
      />
      {error && (
        <p role="alert" className="text-xs text-[var(--verdict-reflect)] font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
