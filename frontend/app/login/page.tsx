'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Script from 'next/script';
import { useTheme } from 'next-themes';
import {
  Loader2,
  Shield,
  ArrowLeft,
  Sparkles,
  FlaskConical,
  KeyRound,
  ChevronDown,
  Lock,
} from 'lucide-react';
import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthActions } from '@/hooks/use-auth';
import { loadCheckDraft, useSession } from '@/contexts/SessionContext';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            element: HTMLElement,
            options: Record<string, unknown>
          ) => void;
          prompt: () => void;
        };
      };
    };
  }
}

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
const IS_PRODUCTION = process.env.NEXT_PUBLIC_APP_ENV === 'production';

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { resolvedTheme } = useTheme();
  const { refreshAuth } = useSession();
  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const { isLoading, error: authError, login, loginWithGoogle } = useAuthActions();

  const [email, setEmail] = useState('demo@clar.local');
  const [token, setToken] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [quickLoading, setQuickLoading] = useState(false);
  const [gsiReady, setGsiReady] = useState(false);
  const [gsiLoadError, setGsiLoadError] = useState(false);

  const displayError = localError || authError;
  const busy = isLoading || quickLoading;

  const getPostLoginRoute = () => {
    const nextParam = searchParams.get('next');
    if (nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')) {
      return nextParam;
    }
    if (loadCheckDraft()?.amount) {
      return '/check';
    }
    return '/overview';
  };

  useEffect(() => {
    if (typeof window !== 'undefined' && window.google?.accounts?.id) {
      setGsiReady(true);
    }
  }, []);

  useEffect(() => {
    if (!gsiReady || !GOOGLE_CLIENT_ID || !googleBtnRef.current) return;
    if (!window.google?.accounts?.id) return;

    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: async (response) => {
        if (!response.credential) {
          setLocalError('Google did not return a sign-in token. Try again.');
          return;
        }
        setLocalError(null);
        const ok = await loginWithGoogle(response.credential);
        if (ok) {
          refreshAuth();
          router.push(getPostLoginRoute());
        }
      },
    });

    const containerWidth = googleBtnRef.current.clientWidth || 360;
    const buttonWidth = Math.min(380, Math.max(240, Math.floor(containerWidth)));

    googleBtnRef.current.innerHTML = '';
    window.google.accounts.id.renderButton(googleBtnRef.current, {
      theme: resolvedTheme === 'dark' ? 'filled_black' : 'outline',
      size: 'large',
      width: buttonWidth,
      text: 'signin_with',
      shape: 'rectangular',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gsiReady, loginWithGoogle, resolvedTheme, router, refreshAuth]);

  const handleQuickSignIn = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLocalError(null);
    setQuickLoading(true);
    try {
      const res = await fetch('/local-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() || 'demo@clar.local' }),
      });
      const data = (await res.json()) as {
        access_token?: string;
        detail?: string;
      };
      if (!res.ok || !data.access_token) {
        setLocalError(data.detail || 'Quick sign-in is unavailable here. Use Google sign-in.');
        return;
      }
      const ok = await login(data.access_token);
      if (ok) {
        refreshAuth();
        router.push(getPostLoginRoute());
      }
    } catch {
      setLocalError('Could not reach the local sign-in route. Try again.');
    } finally {
      setQuickLoading(false);
    }
  };

  const handleDevTokenLogin = async () => {
    if (!token.trim()) {
      setLocalError('Paste a test token before continuing.');
      return;
    }
    setLocalError(null);
    const ok = await login(token.trim());
    if (ok) {
      refreshAuth();
      router.push(getPostLoginRoute());
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <TopBar showLogout={false} />

      <main className="flex-1 flex items-center justify-center px-4 py-10 pb-24 md:pb-12">
        {GOOGLE_CLIENT_ID && (
          <Script
            src="https://accounts.google.com/gsi/client"
            strategy="afterInteractive"
            onReady={() => {
              setGsiLoadError(false);
              setGsiReady(true);
            }}
            onError={() => setGsiLoadError(true)}
          />
        )}

        <div className="w-full max-w-md space-y-4">
          <div className="flex justify-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border border-border bg-card text-muted-foreground">
              <Lock className="h-3.5 w-3.5 text-[var(--clarity)]" aria-hidden="true" />
              No bank access. No payments. No tracking.
            </span>
          </div>

          <div className="rounded-[16px] border border-border bg-card p-6 space-y-5">
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-semibold text-foreground">
                Sign in to CLAR
              </h1>
              <p className="text-sm text-muted-foreground">
                Keep your spending checks, goals, and monthly insights in one place.
              </p>
            </div>

            {GOOGLE_CLIENT_ID ? (
              <div className="space-y-2">
                <div
                  ref={googleBtnRef}
                  className="w-full min-h-[44px] flex items-center justify-center"
                >
                  {!gsiReady && !gsiLoadError && (
                    <div className="w-full h-11 rounded-[10px] border border-border bg-muted/30 flex items-center justify-center text-xs text-muted-foreground gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Loading Google Sign-In...
                    </div>
                  )}
                </div>
                {gsiLoadError && (
                  <p className="rounded-[10px] border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                    Could not load Google Sign-In. Check your connection and refresh.
                  </p>
                )}
              </div>
            ) : (
              <p className="rounded-[10px] border border-border bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
                Google sign-in is not configured in this environment.
              </p>
            )}

            {GOOGLE_CLIENT_ID && !IS_PRODUCTION && (
              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-border" />
                <span className="mx-3 shrink text-xs text-muted-foreground">
                  or quick local sign-in
                </span>
                <div className="flex-grow border-t border-border" />
              </div>
            )}

            {!IS_PRODUCTION && (
              <form onSubmit={handleQuickSignIn} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="quick-email" className="text-xs font-medium text-foreground">
                    Workspace email
                  </Label>
                  <Input
                    id="quick-email"
                    type="email"
                    placeholder="demo@clar.local"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={busy}
                    autoComplete="email"
                    className="h-11 rounded-[10px]"
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full min-h-[44px] rounded-[10px] bg-[var(--accent)] text-[var(--accent-foreground)] hover:opacity-90"
                  disabled={busy}
                >
                  {quickLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
                      Continue in 1 click
                    </>
                  )}
                </Button>
              </form>
            )}

            {displayError && (
              <div
                role="alert"
                className="rounded-[10px] border border-[var(--verdict-reflect-border)] bg-[var(--verdict-reflect-bg)] px-3 py-2.5 text-xs font-medium text-[var(--verdict-reflect)]"
              >
                {displayError}
              </div>
            )}

            {!IS_PRODUCTION && (
              <details className="group rounded-[10px] border border-border bg-muted/20 px-3 py-2">
                <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-medium text-muted-foreground hover:text-foreground min-h-[36px]">
                  <span className="flex items-center gap-1.5">
                    <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                    Developer: paste a test token
                  </span>
                  <ChevronDown
                    className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="mt-3 space-y-2.5 pt-2 border-t border-border">
                  <Label htmlFor="dev-jwt" className="sr-only">
                    Paste a test CLAR JWT token
                  </Label>
                  <Input
                    id="dev-jwt"
                    placeholder="Paste test token here"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    className="h-10 rounded-[10px] text-xs"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full min-h-[40px] rounded-[10px]"
                    onClick={handleDevTokenLogin}
                    disabled={busy}
                  >
                    {isLoading && !quickLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                        Signing in...
                      </>
                    ) : (
                      <>
                        <Shield className="mr-2 h-4 w-4" aria-hidden="true" />
                        Sign in with test token
                      </>
                    )}
                  </Button>
                </div>
              </details>
            )}

            <div className="pt-3 border-t border-border grid grid-cols-2 gap-2.5">
              <Button
                asChild
                variant="outline"
                className="w-full min-h-[44px] rounded-[10px] text-xs bg-card"
              >
                <Link href="/sandbox">
                  <FlaskConical className="mr-1.5 h-3.5 w-3.5 text-[var(--clarity)]" aria-hidden="true" />
                  Try practice mode
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                className="w-full min-h-[44px] rounded-[10px] text-xs"
              >
                <Link href="/">
                  <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Back to home
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </main>

      <BottomBar />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
          <p className="text-sm text-muted-foreground">Loading sign-in...</p>
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}
