'use client';

import { useEffect } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Navbar } from '@/components/clar/navbar';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log error without leaking sensitive data
    console.error('CLAR route error:', error?.digest || error?.message || 'Unknown error');
  }, [error]);

  const handleReload = () => {
    reset();
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-16 flex items-center justify-center">
        <Card className="w-full max-w-md border-2 border-destructive/20 bg-destructive/5 text-center">
          <CardHeader className="pb-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mb-3">
              <AlertCircle className="h-6 w-6 text-destructive" aria-hidden="true" />
            </div>
            <CardTitle className="text-xl font-bold">
              Something went wrong on our side. Try again.
            </CardTitle>
            <CardDescription className="text-sm">
              Your data is safe. Reload the page to continue.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={handleReload} className="w-full gap-2">
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Reload
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
