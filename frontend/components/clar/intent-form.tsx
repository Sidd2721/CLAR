'use client';

import React, { useState } from 'react';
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
import type { Category, Persona, SimulateRequest } from '@/lib/api/client';

interface IntentFormProps {
  persona: Persona;
  onSubmit: (request: SimulateRequest) => Promise<void>;
  isLoading: boolean;
}

const categories: { value: Category; label: string }[] = [
  { value: 'food', label: 'Food & Dining' },
  { value: 'transport', label: 'Transportation' },
  { value: 'shopping', label: 'Shopping' },
  { value: 'entertainment', label: 'Entertainment' },
  { value: 'utilities', label: 'Utilities & Bills' },
  { value: 'health', label: 'Health & Wellness' },
  { value: 'other', label: 'Other' },
];

export function IntentForm({ persona, onSubmit, isLoading }: IntentFormProps) {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<Category>('food');
  const [dailySpendCount, setDailySpendCount] = useState('3');
  const [monthlyMicroSpendTotal, setMonthlyMicroSpendTotal] = useState('2000');
  const [monthlyIncome, setMonthlyIncome] = useState('30000');
  const [hourlyIncome, setHourlyIncome] = useState('200');
  const [goalActive, setGoalActive] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return;
    }

    const request: SimulateRequest = {
      amount: parsedAmount,
      category,
      persona,
      daily_spend_count: Number(dailySpendCount) || 0,
      monthly_micro_spend_total: Number(monthlyMicroSpendTotal) || 0,
      monthly_income: Number(monthlyIncome) || 0,
      hourly_income: Number(hourlyIncome) || 0,
      goal_active: goalActive,
    };

    await onSubmit(request);
  };

  return (
    <Card className="border-0 shadow-lg">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl font-semibold">
          Enter Your Spending Intent
        </CardTitle>
        <CardDescription>
          Tell us what you are planning to spend. We will help you make an informed decision.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {/* Primary inputs */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="amount">Amount</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  ₹
                </span>
                <Input
                  id="amount"
                  type="number"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="pl-10 h-12"
                  min="0"
                  step="0.01"
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="category">Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as Category)}>
                <SelectTrigger id="category" className="h-12">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Context inputs */}
          <div className="flex flex-col gap-4 pt-4 border-t">
            <p className="text-sm text-muted-foreground">Financial Context</p>

            <div className="grid grid-cols-2 gap-4">
              <InputBlock
                label="Monthly Income"
                value={monthlyIncome}
                onChange={setMonthlyIncome}
              />
              <InputBlock
                label="Hourly Rate"
                value={hourlyIncome}
                onChange={setHourlyIncome}
              />
              <InputBlock
                label="Transactions Today"
                value={dailySpendCount}
                onChange={setDailySpendCount}
              />
              <InputBlock
                label="Monthly Small Spends"
                value={monthlyMicroSpendTotal}
                onChange={setMonthlyMicroSpendTotal}
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <Label htmlFor="goalActive">I have an active savings goal</Label>
              <Switch
                id="goalActive"
                checked={goalActive}
                onCheckedChange={setGoalActive}
              />
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full h-12"
            disabled={isLoading || !amount}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Analyzing…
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
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Input
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10"
        min="0"
      />
    </div>
  );
}
