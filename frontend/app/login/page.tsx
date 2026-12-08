'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Script from 'next/script';
import { LayoutGroup, motion } from 'motion/react';
import {
  ArrowLeft,
  ChevronDown,
  Eye,
  EyeOff,
  FlaskConical,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { TopBar } from '@/components/clar/top-bar';
import { BottomBar } from '@/components/clar/bottom-bar';
import { Vessel } from '@/components/clar/vessel';
import { LiquidButton } from '@/components/clar/liquid-button';
import { Banner } from '@/components/clar/banner';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useClarTheme } from '@/components/providers';
import { useAuthActions } from '@/hooks/use-auth';
import { loadCheckDraft, useSession } from '@/contexts/SessionContext';
import { COPY } from '@/lib/copy';
import { setToken } from '@/lib/api/client';
import { EASE_EXPRESSIVE, getMotionTransition, spring, useFxConfig } from '@/lib/motion';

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

function sanitizeNextRoute(nextParam: string | null): string | null {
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
  const { resolvedMode } = useClarTheme();
  const { fx, isOff } = useFxConfig();
  const { refreshAuth } = useSession();

  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const initializedClientRef = useRef<string | null>(null);
  const callbackRef = useRef<(response: { credential?: string }) => void>(() => {});
  const headingRef = useRef<HTMLHeadingElement | null>(null);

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
  const [hasDraft, setHasDraft] = useState(false);

  const displayError = localError || authError;
  const busy = isLoading || quickLoading;

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    setHasDraft(Boolean(loadCheckDraft()?.amount));
  }, []);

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

  useEffect(() => {
    if (!googleClientId || gsiReady) return;
    if (typeof window !== 'undefined' && window.google?.accounts?.id) {
      setGsiLoadError(false);
      setGsiReady(true);
    }
  }, [googleClientId, gsiReady]);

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
      theme: resolvedMode === 'dark' ? 'filled_black' : 'outline',
      size: 'large',
      width: buttonWidth,
      text: 'signin_with',
      shape: 'rectangular',
    });
  }, [gsiReady, googleClientId, resolvedMode]);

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

  const tabTransition = getMotionTransition('liquid', fx);

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar showLogout={false} pageTitle="Sign in" />

      <div className="flex-1 flex flex-col lg:pl-[68px]">
        <main
          id="main"
          className="relative z-10 flex-1 mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 py-8 md:py-12 pb-28 md:pb-16 flex items-center"
        >
          {configResolved && googleClientId && (
            <Script
              src="https://accounts.google.com/gsi/client"
              strategy="afterInteractive"
              onLoad={() => {
                setGsiLoadError(false);
                setGsiReady(true);
              }}
              onReady={() => {
                setGsiLoadError(false);
                setGsiReady(true);
              }}
              onError={() => setGsiLoadError(true)}
            />
          )}

          {/* Signature moment: split atmosphere + form assembling cleanly once */}
          <motion.div
            initial={isOff ? false : { opacity: 0.96, y: fx === 'lite' ? 6 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              isOff
                ? { duration: 0 }
                : fx === 'lite'
                  ? { duration: 0.16, ease: EASE_EXPRESSIVE }
                  : { duration: 0.36, ease: EASE_EXPRESSIVE }
            }
            className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
          >
            {/* Left: Split Atmosphere Panel (CSS Vessels only, zero WebGL) */}
            <aside className="lg:col-span-6 w-full space-y-4">
              {/* Mobile liquid band */}
              <Card
                tier="glass"
                glassTier="a"
                className="lg:hidden rounded-[24px] p-5 flex items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <p className="font-display text-lg font-bold text-ink leading-tight">
                    Calm clarity before every spend
                  </p>
                  <p className="text-xs text-ink-2">
                    No bank logins, cards, or payment links requested.
                  </p>
                </div>
                <div className="shrink-0">
                  <Vessel
                    level={74}
                    ghostLevel={56}
                    hue="brand"
                    label="Example buffer"
                    valueText="74%"
                    size="sm"
                    showLabel={false}
                  />
                </div>
              </Card>

              {/* Desktop split liquid showcase */}
              <Card
                tier="glass"
                glassTier="a"
                className="hidden lg:block rounded-[28px] p-8 space-y-6"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border border-[var(--hairline)] bg-[var(--panel)]/85 px-3 py-1 text-xs font-medium text-ink-2">
                    Example view
                  </span>
                  <span className="text-xs text-ink-3">Private by design</span>
                </div>

                <div className="flex items-center justify-center gap-8 py-2">
                  <Vessel
                    level={74}
                    ghostLevel={56}
                    hue="brand"
                    label="Example budget"
                    valueText="74%"
                    size="lg"
                  />
                  <Vessel
                    level={82}
                    hue="brand"
                    label="Example goal pace"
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
                      <Lock className="h-4 w-4 text-[var(--brand-text)] shrink-0" aria-hidden="true" />
                      No bank logins, cards, or payment links ever requested.
                    </li>
                    <li className="flex items-center gap-2.5">
                      <ShieldCheck className="h-4 w-4 text-[var(--brand-text)] shrink-0" aria-hidden="true" />
                      Deterministic five-rule verdicts with plain-language reasons.
                    </li>
                    <li className="flex items-center gap-2.5">
                      <UserRound className="h-4 w-4 text-[var(--brand-text)] shrink-0" aria-hidden="true" />
                      Export JSON or CSV, or delete your account anytime in Settings.
                    </li>
                  </ul>
                </div>
              </Card>
            </aside>

            {/* Right: Calm Auth Form Panel */}
            <div className="lg:col-span-6 w-full max-w-[440px] mx-auto">
              <Card tier="raised" className="rounded-[28px] p-6 sm:p-7 space-y-5">
                <div className="space-y-1.5">
                  <h1
                    ref={headingRef}
                    tabIndex={-1}
                    className="font-display text-[28px] sm:text-[32px] font-bold leading-tight text-ink outline-none"
                  >
                    {mode === 'signin' ? 'Sign in to CLAR' : 'Create your account'}
                  </h1>
                  <p className="text-sm text-ink-2">
                    Keep your spending checks, savings goals, and monthly insights private.
                  </p>
                </div>

                {hasDraft && (
                  <Banner variant="info" title="Saved check draft ready">
                    Sign in to restore your in-progress check automatically.
                  </Banner>
                )}

                <LayoutGroup id="clar-auth-tabs">
                  <div
                    role="tablist"
                    aria-label="Account action"
                    className="grid grid-cols-2 rounded-[12px] border border-[var(--hairline)] bg-[var(--sunken)] p-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'signin'}
                      onClick={() => {
                        setMode('signin');
                        setLocalError(null);
                        clearError();
                      }}
                      className={`relative min-h-[40px] rounded-[8px] text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] ${
                        mode === 'signin'
                          ? 'text-ink font-semibold'
                          : 'text-ink-2 hover:text-ink'
                      }`}
                    >
                      {mode === 'signin' && (
                        <motion.span
                          layoutId={isOff ? undefined : 'clar-auth-mode-pill'}
                          transition={isOff ? { duration: 0 } : tabTransition ?? spring.liquid}
                          className="absolute inset-0 rounded-[8px] bg-[var(--panel)] shadow-[var(--shadow-sm)]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">Sign in</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'register'}
                      onClick={() => {
                        setMode('register');
                        setLocalError(null);
                        clearError();
                      }}
                      className={`relative min-h-[40px] rounded-[8px] text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] ${
                        mode === 'register'
                          ? 'text-ink font-semibold'
                          : 'text-ink-2 hover:text-ink'
                      }`}
                    >
                      {mode === 'register' && (
                        <motion.span
                          layoutId={isOff ? undefined : 'clar-auth-mode-pill'}
                          transition={isOff ? { duration: 0 } : tabTransition ?? spring.liquid}
                          className="absolute inset-0 rounded-[8px] bg-[var(--panel)] shadow-[var(--shadow-sm)]"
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
                        className="h-11 rounded-[12px]"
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
                      className="h-11 rounded-[12px]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="auth-password" className="text-xs font-medium text-ink">
                        Password
                      </Label>
                      <span className="text-xs text-ink-3">At least 6 characters</span>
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
                        className="h-11 pr-11 rounded-[12px]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {capsLockOn && (
                      <p className="text-xs font-medium text-[var(--verdict-warn)]">
                        Caps Lock is on.
                      </p>
                    )}
                  </div>

                  <LiquidButton
                    type="submit"
                    loading={isLoading && !quickLoading}
                    disabled={busy}
                    className="w-full min-h-[44px]"
                  >
                    {mode === 'signin' ? 'Sign in with email' : 'Create account'}
                  </LiquidButton>
                </form>

                <div className="relative flex items-center py-0.5">
                  <div className="flex-grow border-t border-[var(--hairline)]" />
                  <span className="mx-3 shrink text-xs text-ink-3">or</span>
                  <div className="flex-grow border-t border-[var(--hairline)]" />
                </div>

                {/* Google Sign-In well (loading sibling kept outside googleBtnRef) */}
                {googleClientId ? (
                  <div className="space-y-2">
                    <div className="relative w-full min-h-[46px] rounded-[12px] border border-[var(--hairline)] bg-[var(--sunken)]/45 px-2 py-1 flex items-center justify-center">
                      {!gsiReady && !gsiLoadError && (
                        <div className="w-full h-10 flex items-center justify-center text-xs text-ink-2 gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          Checking Google Sign-In...
                        </div>
                      )}
                      <div
                        ref={googleBtnRef}
                        className={
                          gsiReady
                            ? 'w-full min-h-[40px] flex items-center justify-center'
                            : 'hidden'
                        }
                      />
                    </div>
                    {gsiLoadError && (
                      <Banner variant="info" title="Google Sign-In unavailable">
                        {COPY.auth.googleBlocked}
                      </Banner>
                    )}
                  </div>
                ) : (
                  configResolved && (
                    <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--sunken)]/70 px-3.5 py-2.5 text-xs text-ink-2">
                      {COPY.auth.googleUnavailable}
                    </div>
                  )
                )}

                <div className="space-y-1.5">
                  <p className="text-xs text-ink-3">Try without an account</p>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={handleGuestContinue}
                    className="w-full min-h-[44px] rounded-[12px]"
                  >
                    <UserRound className="h-4 w-4 text-[var(--brand-text)]" aria-hidden="true" />
                    Continue as guest
                  </Button>
                </div>

                {displayError && (
                  <Banner variant="error" title="Sign-in issue">
                    {displayError}
                  </Banner>
                )}

                {!IS_PRODUCTION && (
                  <details className="group rounded-[12px] border border-[var(--hairline)] bg-[var(--sunken)]/60 px-3.5 py-2">
                    <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-medium text-ink-2 hover:text-ink min-h-[36px]">
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-[var(--brand-text)]" aria-hidden="true" />
                        Developer only: local sign-in (/local-auth)
                      </span>
                      <ChevronDown
                        className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </summary>
                    <form
                      onSubmit={handleQuickLocalSignIn}
                      className="mt-2.5 space-y-2.5 pt-2.5 border-t border-[var(--hairline)]"
                    >
                      <p className="text-xs text-ink-3 leading-relaxed">
                        Available in local development only (returns 404 in production). Signs into or creates a local test account.
                      </p>
                      <div className="space-y-1">
                        <Label htmlFor="quick-email" className="text-xs text-ink-2">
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
                      </div>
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

                <div className="pt-3 border-t border-[var(--hairline)] grid grid-cols-2 gap-2.5">
                  <Button
                    asChild
                    variant="outline"
                    className="w-full min-h-[44px] rounded-[12px] text-xs"
                  >
                    <Link href="/sandbox">
                      <FlaskConical className="h-3.5 w-3.5 text-[var(--brand-text)]" aria-hidden="true" />
                      Try practice mode
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="ghost"
                    className="w-full min-h-[44px] rounded-[12px] text-xs text-ink-2"
                  >
                    <Link href="/">
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      Back to home
                    </Link>
                  </Button>
                </div>
              </Card>
            </div>
          </motion.div>
        </main>

        <footer className="relative z-10 border-t border-[var(--hairline)] bg-[var(--panel)]/60 pb-24 md:pb-6">
          <div className="mx-auto max-w-[1200px] w-full px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-3">
            <span className="font-display font-bold text-ink">CLAR</span>
            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-4">
              <Link href="/" className="hover:text-ink transition-colors">
                Home
              </Link>
              <Link href="/check" className="hover:text-ink transition-colors">
                Check a spend
              </Link>
              <Link href="/data-sources" className="hover:text-ink transition-colors">
                Data sources
              </Link>
            </nav>
          </div>
        </footer>
      </div>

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
