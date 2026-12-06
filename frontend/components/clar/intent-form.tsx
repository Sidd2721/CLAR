'use client';

import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import {
  getCategories,
  type Category,
  type Persona,
  type SimulateRequest,
} from '@/lib/api/client';

interface IntentFormProps {
  persona: Persona;
  onSubmit: (request: SimulateRequest) => Promise<void>;
  isLoading: boolean;
}

const CANONICAL_CATEGORIES: Category[] = [
  'food',
  'shopping',
  'travel',
  'entertainment',
  'utilities',
  'other',
  'transport',
  'health',
];

const CATEGORY_LABELS: Record<Category, string> = {
  food: 'Food & Dining',
  shopping: 'Shopping',
  travel: 'Travel',
  entertainment: 'Entertainment',
  utilities: 'Utilities & Bills',
  other: 'Other',
  transport: 'Transportation',
  health: 'Health & Wellness',
};

export function IntentForm({ persona, onSubmit, isLoading }: IntentFormProps) {
  const [amount, setAmount] = useState('');
  const [categories, setCategories] = useState<Category[]>(CANONICAL_CATEGORIES);
  const [category, setCategory] = useState<Category>('food');
  const [dailySpendCount, setDailySpendCount] = useState('2');
  const [monthlyMicroSpendTotal, setMonthlyMicroSpendTotal] = useState('1500');
  const [monthlyIncome, setMonthlyIncome] = useState('40000');
  const [hourlyIncome, setHourlyIncome] = useState('250');
  const [goalActive, setGoalActive] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getCategories()
      .then((opts) => {
        if (!active || opts.length === 0) return;
        setCategories(opts);
        if (!opts.includes(category)) {
          setCategory(opts[0]);
        }
      })
      .catch(() => {
        // Fallback to canonical categories if backend is unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setValidationError('Please enter a positive amount greater than 0.');
      return;
    }

    const parsedMonthly = Number(monthlyIncome);
    const parsedHourly = Number(hourlyIncome);
    if (!Number.isFinite(parsedMonthly) || parsedMonthly <= 0) {
      setValidationError('Monthly income must be greater than 0.');
      return;
    }
    if (!Number.isFinite(parsedHourly) || parsedHourly <= 0) {
      setValidationError('Hourly rate must be greater than 0.');
      return;
    }

    const request: SimulateRequest = {
      amount: parsedAmount,
      category,
      persona,
      daily_spend_count: Math.max(0, Number(dailySpendCount) || 0),
      monthly_micro_spend_total: Math.max(0, Number(monthlyMicroSpendTotal) || 0),
      monthly_income: parsedMonthly,
      hourly_income: parsedHourly,
      goal_active: goalActive,
    };

    await onSubmit(request);
  };

  return (
    <Card className="border border-border shadow-md">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl font-semibold">
          Enter Your Spending Intent
        </CardTitle>
        <CardDescription>
          Tell us what you are planning to spend. CLAR evaluates it deterministically before you act.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="amount">Amount (INR)</Label>
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-mono"
                >
                  ₹
                </span>
                <Input
                  id="amount"
                  name="amount"
                  type="number"
                  placeholder="2500"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="pl-8 h-11 font-mono"
                  min="1"
                  step="1"
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="category">Category</Label>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as Category)}
              >
                <SelectTrigger id="category" className="h-11">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {CATEGORY_LABELS[cat] ?? cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-4 pt-4 border-t border-border">
            <p className="text-sm font-medium text-muted-foreground">
              Financial Context
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InputBlock
                id="monthlyIncome"
                label="Monthly Income (₹)"
                value={monthlyIncome}
                onChange={setMonthlyIncome}
              />
              <InputBlock
                id="hourlyIncome"
                label="Hourly Rate (₹)"
                value={hourlyIncome}
                onChange={setHourlyIncome}
              />
              <InputBlock
                id="dailySpendCount"
                label="Transactions Today"
                value={dailySpendCount}
                onChange={setDailySpendCount}
              />
              <InputBlock
                id="monthlyMicroSpendTotal"
                label="Monthly Small Spends (₹)"
                value={monthlyMicroSpendTotal}
                onChange={setMonthlyMicroSpendTotal}
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <Label htmlFor="goalActive" className="cursor-pointer">
                I have an active savings goal
              </Label>
              <Switch
                id="goalActive"
                checked={goalActive}
                onCheckedChange={setGoalActive}
              />
            </div>
          </div>

          {validationError && (
            <p role="alert" className="text-sm text-destructive font-medium">
              {validationError}
            </p>
          )}

          <Button
            type="submit"
            size="lg"
            className="w-full h-11 bg-primary text-primary-foreground"
            disabled={isLoading || !amount}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Evaluating…
              </>
            ) : (
              'Get Decision'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function InputBlock({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <Input
        id={id}
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 font-mono"
        min="0"
      />
    </div>
  );
}
