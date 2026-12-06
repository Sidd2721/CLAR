'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Script from 'next/script';
import { useTheme } from 'next-themes';
import {
  Loader2,
  ArrowLeft,
  Sparkles,
  FlaskConical,
  ChevronDown,
  Lock,
  UserRound,
} from 'lucide-react';
import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthActions } from '@/hooks/use-auth';
import { loadCheckDraft, useSession } from '@/contexts/SessionContext';
import { setToken } from '@/lib/api/client';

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

const BUILD_GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
const IS_PRODUCTION =
  process.env.NODE_ENV === 'production' ||
  process.env.NEXT_PUBLIC_APP_ENV === 'production';

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { resolvedTheme } = useTheme();
  const { refreshAuth } = useSession();
  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const {
    isLoading,
    error: authError,
    clearError,
    loginWithEmail,
    register,
    loginWithGoogle,
    loginAsGuest,
  } = useAuthActions();

  const [googleClientId, setGoogleClientId] = useState(BUILD_GOOGLE_CLIENT_ID);
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [quickEmail, setQuickEmail] = useState('demo@clar.local');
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
    if (!googleClientId) {
      fetch('/auth-config', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { googleClientId?: string } | null) => {
          if (data?.googleClientId) {
            setGoogleClientId(data.googleClientId);
          }
        })
        .catch(() => {
          // Ignore runtime config fetch failure cleanly
        });
    }
    if (typeof window !== 'undefined' && window.google?.accounts?.id) {
      setGsiReady(true);
    }
  }, [googleClientId]);

  useEffect(() => {
    if (!gsiReady || !googleClientId || !googleBtnRef.current) return;
    if (!window.google?.accounts?.id) return;

    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: async (response) => {
        if (!response.credential) {
          setLocalError('Google did not return a sign-in token. Try again.');
          return;
        }
        setLocalError(null);
        const ok = await loginWithGoogle(response.credential);
        if (ok) {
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
  }, [gsiReady, googleClientId, loginWithGoogle, resolvedTheme, router]);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setLocalError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }

    const ok =
      mode === 'signin'
        ? await loginWithEmail(trimmedEmail, password)
        : await register(trimmedEmail, password, name.trim() || undefined);

    if (ok) {
      router.push(getPostLoginRoute());
    }
  };

  const handleGuestContinue = async () => {
    setLocalError(null);
    clearError();
    const ok = await loginAsGuest();
    if (ok) {
      router.push(getPostLoginRoute());
    }
  };

  const handleQuickLocalSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();
    setQuickLoading(true);
    try {
      const res = await fetch('/local-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: quickEmail.trim() || 'demo@clar.local' }),
      });
      const data = (await res.json()) as {
        token?: string;
        access_token?: string;
        detail?: string;
      };
      const jwt = data.token || data.access_token;
      if (!res.ok || !jwt) {
        setLocalError(data.detail || 'Local quick sign-in is unavailable.');
        return;
      }
      setToken(jwt);
      await refreshAuth();
      router.push(getPostLoginRoute());
    } catch {
      setLocalError('Could not reach local sign-in route.');
    } finally {
      setQuickLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <TopBar showLogout={false} />

      <main className="flex-1 flex items-center justify-center px-4 py-10 pb-24 md:pb-12">
        {googleClientId && (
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
                {mode === 'signin' ? 'Sign in to CLAR' : 'Create your CLAR account'}
              </h1>
              <p className="text-sm text-muted-foreground">
                Keep your spending checks, savings goals, and monthly insights private.
              </p>
            </div>

            <div className="grid grid-cols-2 rounded-[10px] border border-border bg-muted/40 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setLocalError(null);
                  clearError();
                }}
                className={`min-h-[38px] rounded-[8px] text-sm font-medium transition-colors ${
                  mode === 'signin'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setLocalError(null);
                  clearError();
                }}
                className={`min-h-[38px] rounded-[8px] text-sm font-medium transition-colors ${
                  mode === 'register'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Create account
              </button>
            </div>

            <form onSubmit={handleCredentialsSubmit} className="space-y-3.5">
              {mode === 'register' && (
                <div className="space-y-1.5">
                  <Label htmlFor="auth-name" className="text-xs font-medium text-foreground">
                    Your name (optional)
                  </Label>
                  <Input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={busy}
                    placeholder="Aarav"
                    autoComplete="name"
                    className="h-11 rounded-[10px]"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="auth-email" className="text-xs font-medium text-foreground">
                  Email address
                </Label>
                <Input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={busy}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="h-11 rounded-[10px]"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="auth-password" className="text-xs font-medium text-foreground">
                  Password
                </Label>
                <Input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={busy}
                  placeholder="At least 6 characters"
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  className="h-11 rounded-[10px]"
                />
              </div>

              <Button
                type="submit"
                disabled={busy}
                className="w-full min-h-[44px] rounded-[10px] bg-primary text-primary-foreground"
              >
                {isLoading && !quickLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                    {mode === 'signin' ? 'Signing in...' : 'Creating account...'}
                  </>
                ) : mode === 'signin' ? (
                  'Sign in with email'
                ) : (
                  'Create account'
                )}
              </Button>
            </form>

            {googleClientId && (
              <div className="space-y-2 pt-1">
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
            )}

            <div className="relative flex items-center py-0.5">
              <div className="flex-grow border-t border-border" />
              <span className="mx-3 shrink text-xs text-muted-foreground">or</span>
              <div className="flex-grow border-t border-border" />
            </div>

            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={handleGuestContinue}
              className="w-full min-h-[44px] rounded-[10px] bg-card"
            >
              <UserRound className="mr-2 h-4 w-4 text-[var(--clarity)]" aria-hidden="true" />
              Continue as guest
            </Button>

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
                    <Sparkles className="h-3.5 w-3.5 text-[var(--clarity)]" aria-hidden="true" />
                    Developer: quick local sign-in
                  </span>
                  <ChevronDown
                    className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <form onSubmit={handleQuickLocalSignIn} className="mt-3 space-y-2.5 pt-2 border-t border-border">
                  <Label htmlFor="quick-email" className="text-xs text-muted-foreground">
                    Local test email
                  </Label>
                  <Input
                    id="quick-email"
                    type="email"
                    value={quickEmail}
                    onChange={(e) => setQuickEmail(e.target.value)}
                    disabled={busy}
                    className="h-10 rounded-[10px] text-xs"
                  />
                  <Button
                    type="submit"
                    variant="secondary"
                    disabled={busy}
                    className="w-full min-h-[40px] rounded-[10px]"
                  >
                    {quickLoading ? 'Signing in...' : 'Continue in 1 click'}
                  </Button>
                </form>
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
