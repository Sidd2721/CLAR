'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Script from 'next/script';
import { useTheme } from 'next-themes';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  ShieldCheck,
  Loader2,
  Shield,
  ArrowLeft,
  Sparkles,
  FlaskConical,
  KeyRound,
  ChevronDown,
  Lock,
} from 'lucide-react';
import { useAuthActions } from '@/hooks/use-auth';
import { Navbar } from '@/components/clar/navbar';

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

export default function LoginPage() {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const { isLoading, error: authError, login, loginWithGoogle } =
    useAuthActions();

  const [email, setEmail] = useState('demo@clar.local');
  const [token, setToken] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [quickLoading, setQuickLoading] = useState(false);
  const [gsiReady, setGsiReady] = useState(false);
  const [gsiLoadError, setGsiLoadError] = useState(false);

  const displayError = localError || authError;
  const busy = isLoading || quickLoading;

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
          setLocalError('Google did not return a credential token.');
          return;
        }
        setLocalError(null);
        const ok = await loginWithGoogle(response.credential);
        if (ok) {
          router.push('/dashboard');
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
  }, [gsiReady, loginWithGoogle, resolvedTheme, router]);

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
        setLocalError(
          data.detail || 'Quick sign-in is unavailable. Paste a JWT below.'
        );
        return;
      }
      const ok = await login(data.access_token);
      if (ok) {
        router.push('/dashboard');
      }
    } catch {
      setLocalError('Unable to reach local auth service. Please try again.');
    } finally {
      setQuickLoading(false);
    }
  };

  const handleDevTokenLogin = async () => {
    if (!token.trim()) {
      setLocalError('Please paste a token');
      return;
    }
    setLocalError(null);
    const ok = await login(token.trim());
    if (ok) {
      router.push('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col clar-grid-bg">
      <Navbar showLogout={false} />

      <main className="flex-1 flex items-center justify-center px-4 py-10">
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

        <div className="w-full max-w-md space-y-4 clar-fade-up">
          <div className="flex justify-center">
            <Badge
              variant="secondary"
              className="gap-1.5 px-3 py-1 text-xs font-medium border border-border bg-card/80 backdrop-blur-sm"
            >
              <Lock className="h-3 w-3 text-accent" aria-hidden="true" />
              No bank access · No payments · No tracking
            </Badge>
          </div>

          <Card className="border border-border/80 shadow-xl bg-card/95 backdrop-blur-sm">
            <CardHeader className="space-y-2 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-sm">
                  <ShieldCheck className="h-5 w-5 text-accent" aria-hidden="true" />
                </div>
                <div>
                  <CardTitle className="text-xl">Sign in to CLAR</CardTitle>
                  <CardDescription className="text-xs">
                    Deterministic pre-spend clarity in seconds
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-5">
              {/* Google Sign-In when configured */}
              {GOOGLE_CLIENT_ID ? (
                <div className="space-y-2">
                  <div
                    ref={googleBtnRef}
                    className="w-full min-h-[44px] flex items-center justify-center"
                  >
                    {!gsiReady && !gsiLoadError && (
                      <div className="w-full h-10 rounded-md border border-border bg-muted/30 flex items-center justify-center text-xs text-muted-foreground gap-2">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Loading Google Sign-In…
                      </div>
                    )}
                  </div>
                  {gsiLoadError && (
                    <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                      Could not load Google Sign-In script. Check your network or use Quick Sign-In below.
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
                  Google OAuth is not configured in this environment. Use{' '}
                  <span className="font-medium text-foreground">Quick Sign-In</span>{' '}
                  below to get started immediately.
                </div>
              )}

              {GOOGLE_CLIENT_ID && !IS_PRODUCTION && (
                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-border" />
                  <span className="mx-3 shrink text-[11px] uppercase tracking-wider text-muted-foreground">
                    or quick local sign-in
                  </span>
                  <div className="flex-grow border-t border-border" />
                </div>
              )}

              {/* One-Click Quick Sign-In (non-production) */}
              {!IS_PRODUCTION && (
                <form onSubmit={handleQuickSignIn} className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="quick-email" className="text-xs font-medium">
                      Workspace Email (Quick Sign-In)
                    </Label>
                    <Input
                      id="quick-email"
                      type="email"
                      placeholder="demo@clar.local"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={busy}
                      autoComplete="email"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full bg-accent text-accent-foreground hover:bg-accent/90 shadow-sm transition-all"
                    disabled={busy}
                  >
                    {quickLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Signing in…
                      </>
                    ) : (
                      <>
                        <Sparkles className="mr-2 h-4 w-4" />
                        Continue in 1 Click
                      </>
                    )}
                  </Button>
                </form>
              )}

              {displayError && (
                <div
                  role="alert"
                  className="rounded-lg border border-[var(--verdict-reflect-border)] bg-[var(--verdict-reflect-bg)] px-3 py-2.5 text-xs font-medium text-[var(--verdict-reflect)]"
                >
                  {displayError}
                </div>
              )}

              {/* Collapsible Developer JWT Paste */}
              {!IS_PRODUCTION && (
                <details className="group rounded-lg border border-border bg-muted/20 px-3 py-2">
                  <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-medium text-muted-foreground hover:text-foreground">
                    <span className="flex items-center gap-1.5">
                      <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                      Developer: Paste a test JWT token
                    </span>
                    <ChevronDown
                      className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="mt-3 space-y-2.5 pt-2 border-t border-border">
                    <Label htmlFor="dev-jwt" className="sr-only">
                      Dev mode: paste a test CLAR JWT token
                    </Label>
                    <Input
                      id="dev-jwt"
                      placeholder="Paste test JWT token here"
                      value={token}
                      onChange={(e) => setToken(e.target.value)}
                      className="font-mono text-xs"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      className="w-full"
                      onClick={handleDevTokenLogin}
                      disabled={busy}
                    >
                      {isLoading && !quickLoading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Logging in…
                        </>
                      ) : (
                        <>
                          <Shield className="mr-2 h-4 w-4" />
                          Login with Test Token
                        </>
                      )}
                    </Button>
                  </div>
                </details>
              )}

              {/* Secondary actions */}
              <div className="pt-2 border-t border-border grid grid-cols-2 gap-2">
                <Link href="/sandbox" className="w-full">
                  <Button type="button" variant="outline" className="w-full text-xs">
                    <FlaskConical className="mr-1.5 h-3.5 w-3.5 text-accent" />
                    Try Sandbox
                  </Button>
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full text-xs"
                  onClick={() => router.push('/')}
                >
                  <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                  Back to Home
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
