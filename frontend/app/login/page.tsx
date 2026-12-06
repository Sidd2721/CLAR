'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Script from 'next/script';
import { useTheme } from 'next-themes';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { spring } from '@/lib/motion';
import {
  Loader2,
  ArrowLeft,
  Sparkles,
  FlaskConical,
  ChevronDown,
  Lock,
  UserRound,
  Eye,
  EyeOff,
  ShieldCheck,
} from 'lucide-react';
import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { Vessel } from '@/components/clar/vessel';
import { LiquidButton } from '@/components/clar/liquid-button';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthActions } from '@/hooks/use-auth';
import { loadCheckDraft, useSession } from '@/contexts/SessionContext';
import { COPY } from '@/lib/copy';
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

export function sanitizeNextRoute(nextParam: string | null): string | null {
  if (!nextParam) return null;
  const trimmed = nextParam.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return null;
  }
  return trimmed;
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { resolvedTheme } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const { refreshAuth } = useSession();
  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const initializedClientRef = useRef<string | null>(null);
  const callbackRef = useRef<(response: { credential?: string }) => void>(() => {});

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
  const [configResolved, setConfigResolved] = useState(Boolean(BUILD_GOOGLE_CLIENT_ID));
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [quickEmail, setQuickEmail] = useState('demo@clar.local');
  const [localError, setLocalError] = useState<string | null>(null);
  const [quickLoading, setQuickLoading] = useState(false);
  const [gsiReady, setGsiReady] = useState(false);
  const [gsiLoadError, setGsiLoadError] = useState(false);

  const displayError = localError || authError;
  const busy = isLoading || quickLoading;

  const getPostLoginRoute = () => {
    const safeNext = sanitizeNextRoute(searchParams.get('next'));
    if (safeNext) return safeNext;
    if (loadCheckDraft()?.amount) return '/check';
    return '/overview';
  };

  callbackRef.current = async (response) => {
    if (!response.credential) {
      setLocalError(COPY.auth.googleInvalid);
      return;
    }
    setLocalError(null);
    const ok = await loginWithGoogle(response.credential);
    if (ok) {
      router.push(getPostLoginRoute());
    }
  };

  useEffect(() => {
    let active = true;
    fetch('/auth-config', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { googleClientId?: string } | null) => {
        if (!active || !data) return;
        setGoogleClientId(data.googleClientId || '');
      })
      .catch(() => {
        // Keep build-time value only if runtime config endpoint is unreachable
      })
      .finally(() => {
        if (active) setConfigResolved(true);
      });

    if (typeof window !== 'undefined' && window.google?.accounts?.id) {
      setGsiReady(true);
    }
    return () => {
      active = false;
    };
  }, []);

  // Timeout if Google script is blocked by privacy extensions / offline
  useEffect(() => {
    if (!googleClientId || gsiReady || gsiLoadError) return;
    const timer = window.setTimeout(() => {
      if (!window.google?.accounts?.id) {
        setGsiLoadError(true);
      }
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [googleClientId, gsiReady, gsiLoadError]);

  useEffect(() => {
    if (!gsiReady || !googleClientId || !googleBtnRef.current) return;
    const gsi = window.google?.accounts?.id;
    if (!gsi) return;

    if (initializedClientRef.current !== googleClientId) {
      gsi.initialize({
        client_id: googleClientId,
        callback: (res) => callbackRef.current(res),
      });
      initializedClientRef.current = googleClientId;
    }

    const containerWidth = googleBtnRef.current.clientWidth || 360;
    const buttonWidth = Math.min(380, Math.max(240, Math.floor(containerWidth)));
    googleBtnRef.current.innerHTML = '';
    gsi.renderButton(googleBtnRef.current, {
      theme: resolvedTheme === 'dark' ? 'filled_black' : 'outline',
      size: 'large',
      width: buttonWidth,
      text: 'signin_with',
      shape: 'rectangular',
    });
  }, [gsiReady, googleClientId, resolvedTheme]);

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
    <div className="min-h-screen flex flex-col">
      <TopBar showLogout={false} />

      <main
        id="main"
        className="relative z-10 flex-1 mx-auto w-full max-w-[1120px] px-4 sm:px-6 md:px-8 py-10 pb-28 md:pb-14 flex items-center"
      >
        {configResolved && googleClientId && (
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

        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Liquid Panel (Desktop split + Mobile 160px band; CSS Vessel only, zero WebGL) */}
          <aside className="lg:col-span-6 w-full">
            {/* Mobile 160px liquid band */}
            <div className="lg:hidden dark relative isolate overflow-hidden rounded-[24px] bg-canvas text-ink h-[160px] px-5 border border-line shadow-md flex items-center justify-between gap-4">
              <div className="atmo-layer atmo-night" data-on="true" aria-hidden="true" />
              <div className="relative z-10 space-y-1 min-w-0">
                <p className="font-display text-lg font-bold text-ink leading-tight">
                  Calm clarity before every spend
                </p>
                <p className="text-xs text-ink-2">
                  No bank logins, cards, or payment links ever requested.
                </p>
              </div>
              <div className="relative z-10 shrink-0">
                <Vessel
                  level={74}
                  ghostLevel={56}
                  hue="teal"
                  label="Clarity buffer"
                  valueText="74%"
                  size="sm"
                  showLabel={false}
                />
              </div>
            </div>

            {/* Desktop left liquid panel */}
            <div className="hidden lg:block dark relative isolate overflow-hidden rounded-[28px] bg-canvas text-ink p-8 border border-line shadow-lg space-y-6">
              <div className="atmo-layer atmo-night" data-on="true" aria-hidden="true" />
              <div className="relative z-10 space-y-6">
                <div className="flex items-center justify-center gap-6 py-2">
                  <Vessel
                    level={74}
                    ghostLevel={56}
                    hue="teal"
                    label="Sample budget"
                    valueText="74%"
                    size="lg"
                  />
                  <Vessel
                    level={82}
                    hue="brand"
                    label="Goal pace"
                    valueText="82%"
                    size="md"
                  />
                </div>
                <div className="space-y-3">
                  <h2 className="font-display text-2xl font-bold text-ink">
                    Calm clarity before every spend
                  </h2>
                  <ul className="space-y-2.5 text-sm text-ink-2">
                    <li className="flex items-center gap-2.5">
                      <Lock className="h-4 w-4 text-brand-text shrink-0" aria-hidden="true" />
                      No bank logins, cards, or payment links ever requested.
                    </li>
                    <li className="flex items-center gap-2.5">
                      <ShieldCheck className="h-4 w-4 text-brand-text shrink-0" aria-hidden="true" />
                      Deterministic five-rule verdicts with plain-language reasons.
                    </li>
                    <li className="flex items-center gap-2.5">
                      <UserRound className="h-4 w-4 text-brand-text shrink-0" aria-hidden="true" />
                      Export JSON/CSV or delete your account data anytime in Settings.
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </aside>

          {/* Right: Calm Auth Form Panel */}
          <div className="lg:col-span-6 w-full max-w-md mx-auto">
            <div className="raised gborder rounded-[28px] p-6 sm:p-7 space-y-5">
              <div className="space-y-1.5">
                <h1 className="font-display text-[26px] sm:text-[30px] font-bold leading-tight text-ink">
                  {mode === 'signin' ? 'Sign in to CLAR' : 'Create your account'}
                </h1>
                <p className="text-sm text-ink-2">
                  Keep your spending checks, savings goals, and monthly insights private.
                </p>
              </div>

              <LayoutGroup id="clar-auth-tabs">
                <div className="grid grid-cols-2 rounded-xl border border-line bg-canvas-2 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setLocalError(null);
                      clearError();
                    }}
                    className={`relative min-h-[40px] rounded-lg text-sm font-medium transition-colors ${
                      mode === 'signin'
                        ? 'text-ink font-semibold'
                        : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    {mode === 'signin' && (
                      <motion.span
                        layoutId={prefersReducedMotion ? undefined : 'clar-auth-mode-pill'}
                        transition={spring.liquid}
                        className="absolute inset-0 rounded-lg bg-surface shadow-xs"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">Sign in</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setLocalError(null);
                      clearError();
                    }}
                    className={`relative min-h-[40px] rounded-lg text-sm font-medium transition-colors ${
                      mode === 'register'
                        ? 'text-ink font-semibold'
                        : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    {mode === 'register' && (
                      <motion.span
                        layoutId={prefersReducedMotion ? undefined : 'clar-auth-mode-pill'}
                        transition={spring.liquid}
                        className="absolute inset-0 rounded-lg bg-surface shadow-xs"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">Create account</span>
                  </button>
                </div>
              </LayoutGroup>

              <form onSubmit={handleCredentialsSubmit} className="space-y-3.5">
                {mode === 'register' && (
                  <div className="space-y-1.5">
                    <Label htmlFor="auth-name" className="text-xs font-medium text-ink">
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
                      className="h-11 rounded-xl"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="auth-email" className="text-xs font-medium text-ink">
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
                    className="h-11 rounded-xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="auth-password" className="text-xs font-medium text-ink">
                      Password
                    </Label>
                    <span className="text-[11px] text-ink-3">At least 6 characters</span>
                  </div>
                  <div className="relative">
                    <Input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyUp={(e) => setCapsLockOn(e.getModifierState('CapsLock'))}
                      disabled={busy}
                      placeholder="Enter password"
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      className="h-11 pr-11 rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-2 hover:text-ink"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {capsLockOn && (
                    <p className="text-[11px] font-medium text-[var(--warn)]">
                      Caps Lock is on.
                    </p>
                  )}
                </div>

                <LiquidButton type="submit" disabled={busy} className="w-full">
                  {isLoading && !quickLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      {mode === 'signin' ? 'Signing in...' : 'Creating account...'}
                    </>
                  ) : mode === 'signin' ? (
                    'Sign in with email'
                  ) : (
                    'Create account'
                  )}
                </LiquidButton>
              </form>

              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-line" />
                <span className="mx-3 shrink text-xs text-ink-3">or</span>
                <div className="flex-grow border-t border-line" />
              </div>

              {googleClientId ? (
                <div className="space-y-2">
                  <div
                    ref={googleBtnRef}
                    className="w-full min-h-[44px] flex items-center justify-center"
                  >
                    {!gsiReady && !gsiLoadError && (
                      <div className="w-full h-11 rounded-xl border border-line bg-canvas-2 flex items-center justify-center text-xs text-ink-2 gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Checking Google Sign-In...
                      </div>
                    )}
                  </div>
                  {gsiLoadError && (
                    <p
                      role="status"
                      className="rounded-xl border border-line bg-canvas-2 px-3 py-2 text-xs text-ink-2"
                    >
                      Google sign-in isn&apos;t available right now. Use email above.
                    </p>
                  )}
                </div>
              ) : (
                configResolved && (
                  <p className="rounded-xl border border-line bg-canvas-2 px-3 py-2 text-xs text-ink-2">
                    Google sign-in isn&apos;t available right now. Use email above.
                  </p>
                )
              )}

              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={handleGuestContinue}
                className="w-full min-h-[44px] rounded-xl bg-surface border-line-strong text-ink"
              >
                <UserRound className="mr-2 h-4 w-4 text-brand-text" aria-hidden="true" />
                Continue as guest
              </Button>

              {displayError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[var(--reflect-line)] bg-[var(--reflect-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--reflect)]"
                >
                  {displayError}
                </div>
              )}

              {!IS_PRODUCTION && (
                <details className="group rounded-xl border border-line bg-canvas-2/60 px-3 py-2">
                  <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-medium text-ink-2 hover:text-ink min-h-[36px]">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-brand-text" aria-hidden="true" />
                      Developer: quick local sign-in
                    </span>
                    <ChevronDown
                      className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <form
                    onSubmit={handleQuickLocalSignIn}
                    className="mt-3 space-y-2.5 pt-2 border-t border-line"
                  >
                    <Label htmlFor="quick-email" className="text-xs text-ink-2">
                      Local test email
                    </Label>
                    <Input
                      id="quick-email"
                      type="email"
                      value={quickEmail}
                      onChange={(e) => setQuickEmail(e.target.value)}
                      disabled={busy}
                      className="h-10 rounded-xl text-xs"
                    />
                    <Button
                      type="submit"
                      variant="secondary"
                      disabled={busy}
                      className="w-full min-h-[40px] rounded-xl"
                    >
                      {quickLoading ? 'Signing in...' : 'Continue in 1 click'}
                    </Button>
                  </form>
                </details>
              )}

              <div className="pt-3 border-t border-line grid grid-cols-2 gap-2.5">
                <Button
                  asChild
                  variant="outline"
                  className="w-full min-h-[44px] rounded-xl text-xs bg-surface"
                >
                  <Link href="/sandbox">
                    <FlaskConical className="mr-1.5 h-3.5 w-3.5 text-brand-text" aria-hidden="true" />
                    Try practice mode
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="ghost"
                  className="w-full min-h-[44px] rounded-xl text-xs text-ink-2"
                >
                  <Link href="/">
                    <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    Back to home
                  </Link>
                </Button>
              </div>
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
        <div className="min-h-screen flex items-center justify-center">
          <p className="text-sm text-ink-2">Loading sign-in...</p>
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}
