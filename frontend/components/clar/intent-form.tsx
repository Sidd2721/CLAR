'use client';

import React, { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, HelpCircle, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { AmountInput } from './amount-input';
import { CategoryTiles } from './category-tiles';
import { Banner } from './banner';
import { formatINR } from '@/lib/format';
import type { Category, Persona, SimulateRequest } from '@/lib/api/client';
import {
  loadCheckDraft,
  saveCheckDraft,
  type CheckDraft,
  type UserNumbersProfile,
} from '@/contexts/SessionContext';
import { cn } from '@/lib/utils';

const checkSchema = z.object({
  amount: z
    .number({ invalid_type_error: 'Enter an amount greater than Rs 0.' })
    .positive('Enter an amount greater than Rs 0.')
    .max(1_000_000, 'Amount must be Rs 10,00,000 or less.'),
  category: z.enum([
    'food',
    'shopping',
    'travel',
    'entertainment',
    'utilities',
    'other',
    'transport',
    'health',
  ]),
  isEssential: z.boolean(),
  monthly_income: z
    .number({ invalid_type_error: 'Enter your monthly income.' })
    .positive('Monthly income must be greater than Rs 0.')
    .max(10_000_000, 'Monthly income must be Rs 1,00,00,000 or less.'),
  hourly_income: z
    .number({ invalid_type_error: 'Enter your hourly rate.' })
    .positive('Hourly rate must be greater than Rs 0.')
    .max(100_000, 'Hourly rate must be Rs 1,00,000 or less.'),
  daily_spend_count: z
    .number({ invalid_type_error: 'Enter a whole number.' })
    .int('Enter a whole number.')
    .min(0, 'Cannot be negative.')
    .max(50, 'Maximum 50 spends per day.'),
  monthly_micro_spend_total: z
    .number({ invalid_type_error: 'Enter a valid amount.' })
    .min(0, 'Cannot be negative.')
    .max(100_000, 'Maximum Rs 1,00,000.'),
  goal_active: z.boolean(),
});

export type CheckFormValues = z.infer<typeof checkSchema>;

export interface IntentFormSubmitPayload {
  request: SimulateRequest;
  isEssential: boolean;
}

interface IntentFormProps {
  persona: Persona;
  categories?: Category[];
  initialAmount?: number | null;
  profile?: UserNumbersProfile | null;
  onSaveProfile?: (profile: UserNumbersProfile) => Promise<void>;
  onSubmit: (payload: IntentFormSubmitPayload) => Promise<void>;
  isLoading: boolean;
  submitLabel?: string;
  hideYourNumbersCollapse?: boolean;
  stickyMobileSubmit?: boolean;
}

const EXAMPLE_NUMBERS: UserNumbersProfile = {
  monthly_income: 40000,
  hourly_income: 250,
  daily_spend_count: 2,
  monthly_micro_spend_total: 1500,
  goal_active: true,
  is_example: true,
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
  stickyMobileSubmit = true,
}: IntentFormProps) {
  const effectiveProfile = profile ?? EXAMPLE_NUMBERS;
  const isUsingExamples = !profile || Boolean(profile.is_example);

  const [numbersExpanded, setNumbersExpanded] = useState(
    hideYourNumbersCollapse || isUsingExamples
  );
  const [showWhyAsk, setShowWhyAsk] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const draft: CheckDraft | null = typeof window !== 'undefined' ? loadCheckDraft() : null;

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
      category: draft?.category ?? 'food',
      isEssential: draft?.isEssential ?? false,
      monthly_income: draft?.monthlyIncome ?? effectiveProfile.monthly_income,
      hourly_income: draft?.hourlyIncome ?? effectiveProfile.hourly_income,
      daily_spend_count: draft?.dailySpendCount ?? effectiveProfile.daily_spend_count,
      monthly_micro_spend_total:
        draft?.monthlyMicroSpendTotal ?? effectiveProfile.monthly_micro_spend_total,
      goal_active: draft?.goalActive ?? effectiveProfile.goal_active,
    },
  });

  // Sync profile values when profile loads from API and user has no overriding draft
  useEffect(() => {
    if (!profile) return;
    if (!profile.is_example && !hideYourNumbersCollapse) {
      setNumbersExpanded(false);
    }
    const existingDraft = loadCheckDraft();
    if (!existingDraft?.monthlyIncome) setValue('monthly_income', profile.monthly_income);
    if (!existingDraft?.hourlyIncome) setValue('hourly_income', profile.hourly_income);
    if (existingDraft?.dailySpendCount === undefined) {
      setValue('daily_spend_count', profile.daily_spend_count);
    }
    if (existingDraft?.monthlyMicroSpendTotal === undefined) {
      setValue('monthly_micro_spend_total', profile.monthly_micro_spend_total);
    }
    if (existingDraft?.goalActive === undefined) {
      setValue('goal_active', profile.goal_active);
    }
  }, [profile, hideYourNumbersCollapse, setValue]);

  // Persist draft in sessionStorage on any change so 30-min session expiry never drops form state
  useEffect(() => {
    const subscription = watch((values) => {
      saveCheckDraft({
        amount: typeof values.amount === 'number' ? values.amount : null,
        category: values.category,
        isEssential: values.isEssential,
        monthlyIncome: values.monthly_income,
        hourlyIncome: values.hourly_income,
        dailySpendCount: values.daily_spend_count,
        monthlyMicroSpendTotal: values.monthly_micro_spend_total,
        goalActive: values.goal_active,
        persona,
      });
    });
    return () => subscription.unsubscribe();
  }, [watch, persona]);

  const monthlyIncomeVal = watch('monthly_income');
  const hourlyIncomeVal = watch('hourly_income');
  const goalActiveVal = watch('goal_active');
  const amountVal = watch('amount');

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
        hourly_income: Number(vals.hourly_income) || EXAMPLE_NUMBERS.hourly_income,
        daily_spend_count: Number(vals.daily_spend_count) || 0,
        monthly_micro_spend_total: Number(vals.monthly_micro_spend_total) || 0,
        goal_active: Boolean(vals.goal_active),
        is_example: false,
      });
      setNumbersExpanded(false);
    } finally {
      setSavingProfile(false);
    }
  };

  const onFormSubmit = async (values: CheckFormValues) => {
    await onSubmit({
      request: {
        amount: values.amount,
        category: values.category,
        persona,
        daily_spend_count: values.daily_spend_count,
        monthly_micro_spend_total: values.monthly_micro_spend_total,
        monthly_income: values.monthly_income,
        hourly_income: values.hourly_income,
        goal_active: values.goal_active,
      },
      isEssential: values.isEssential,
    });
  };

  return (
    <form
      onSubmit={handleSubmit(onFormSubmit)}
      noValidate
      className="space-y-6"
    >
      {isUsingExamples && (
        <Banner variant="example">
          Using example numbers ({formatINR(EXAMPLE_NUMBERS.monthly_income)} a month,{' '}
          {formatINR(EXAMPLE_NUMBERS.hourly_income)} an hour). Replace with yours below when ready.
        </Banner>
      )}

      <div className="rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-6">
        <Controller
          name="amount"
          control={control}
          render={({ field }) => (
            <AmountInput
              id="amount"
              label="How much are you about to spend?"
              value={field.value}
              onChange={(val) => field.onChange(val ?? (undefined as unknown as number))}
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
              onChange={field.onChange}
              categories={categories}
            />
          )}
        />

        <Controller
          name="isEssential"
          control={control}
          render={({ field }) => (
            <div className="flex items-center justify-between gap-4 rounded-[10px] border border-border bg-background/60 px-4 py-3">
              <div className="space-y-0.5">
                <Label htmlFor="essential-expense" className="text-sm font-medium text-foreground cursor-pointer">
                  Essential expense
                </Label>
                <p className="text-xs text-muted-foreground">
                  Rent, medicine, bills, or emergencies. Result wording stays supportive.
                </p>
              </div>
              <Switch
                id="essential-expense"
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            </div>
          )}
        />
      </div>

      {/* Your numbers (collapsible after saved) */}
      <div className="rounded-[16px] border border-border bg-card p-5 sm:p-6 space-y-4">
        {!numbersExpanded ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-foreground tabular-nums">
              Using {formatINR(monthlyIncomeVal || 0)} a month,{' '}
              {formatINR(hourlyIncomeVal || 0)} an hour, goal{' '}
              {goalActiveVal ? 'on' : 'off'}.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setNumbersExpanded(true)}
              className="min-h-[40px] rounded-[10px]"
            >
              <Pencil className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
              Edit
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold font-display text-foreground">
                Your numbers
              </h2>
              <button
                type="button"
                onClick={() => setShowWhyAsk((p) => !p)}
                aria-expanded={showWhyAsk}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--clarity)] hover:underline min-h-[36px]"
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Why we ask
              </button>
            </div>

            {showWhyAsk && (
              <p className="text-xs text-muted-foreground rounded-[10px] border border-border bg-background/60 p-3 leading-relaxed">
                CLAR never connects to your bank. These four numbers let the engine calculate
                work-hour cost and whether this spend crowds out your monthly goal.
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Controller
                name="monthly_income"
                control={control}
                render={({ field }) => (
                  <NumberField
                    id="monthlyIncome"
                    label="Monthly take-home (Rs)"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.monthly_income?.message}
                  />
                )}
              />
              <Controller
                name="hourly_income"
                control={control}
                render={({ field }) => (
                  <NumberField
                    id="hourlyIncome"
                    label="Hourly earnings (Rs)"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.hourly_income?.message}
                  />
                )}
              />
              <Controller
                name="daily_spend_count"
                control={control}
                render={({ field }) => (
                  <NumberField
                    id="dailySpendCount"
                    label="Spends already made today"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.daily_spend_count?.message}
                  />
                )}
              />
              <Controller
                name="monthly_micro_spend_total"
                control={control}
                render={({ field }) => (
                  <NumberField
                    id="monthlyMicroSpendTotal"
                    label="Small spends this month (Rs)"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.monthly_micro_spend_total?.message}
                  />
                )}
              />
            </div>

            <Controller
              name="goal_active"
              control={control}
              render={({ field }) => (
                <div className="flex items-center justify-between gap-3 pt-1">
                  <Label htmlFor="goalActive" className="text-sm text-foreground cursor-pointer">
                    I have an active savings goal
                  </Label>
                  <Switch
                    id="goalActive"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </div>
              )}
            />

            {!hideYourNumbersCollapse && (
              <div className="flex justify-end pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={savingProfile}
                  onClick={handleSaveNumbers}
                  className="min-h-[40px] rounded-[10px]"
                >
                  {savingProfile ? 'Saving...' : 'Save numbers'}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Submit — sticky above mobile bottom bar */}
      <div
        className={cn(
          stickyMobileSubmit &&
            'sticky bottom-16 md:static z-30 pt-2 pb-1 bg-background/90 md:bg-transparent backdrop-blur-sm md:backdrop-blur-none'
        )}
      >
        <Button
          type="submit"
          size="lg"
          disabled={isLoading || !amountVal || amountVal <= 0}
          className="w-full min-h-[48px] rounded-[10px] bg-primary text-primary-foreground text-base font-medium"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              Checking...
            </>
          ) : (
            submitLabel
          )}
        </Button>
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
      <Label htmlFor={id} className="text-xs font-medium text-muted-foreground">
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
        className="h-11 rounded-[10px] tabular-nums bg-card border-input"
      />
      {error && (
        <p role="alert" className="text-xs text-[var(--verdict-reflect)] font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
