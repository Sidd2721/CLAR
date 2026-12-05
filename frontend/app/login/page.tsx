'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Script from 'next/script';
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
import { ShieldCheck, Loader2, Shield, ArrowLeft } from 'lucide-react';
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
const IS_PRODUCTION =
  process.env.NEXT_PUBLIC_APP_ENV === 'production' ||
  process.env.NODE_ENV === 'production';

export default function LoginPage() {
  const router = useRouter();
  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const { isLoading, error: authError, login, loginWithGoogle } =
    useAuthActions();

  const [token, setToken] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [gsiReady, setGsiReady] = useState(false);

  const displayError = localError || authError;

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

    googleBtnRef.current.innerHTML = '';
    window.google.accounts.id.renderButton(googleBtnRef.current, {
      theme: 'outline',
      size: 'large',
      width: '100%',
      text: 'signin_with',
    });
  }, [gsiReady, loginWithGoogle, router]);

  const handleGoogleFallbackClick = () => {
    if (!GOOGLE_CLIENT_ID) {
      setLocalError(
        'Google Sign-In is not configured (NEXT_PUBLIC_GOOGLE_CLIENT_ID is missing).'
      );
      return;
    }
    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt();
    } else {
      setLocalError('Google Sign-In script is still loading. Please try again.');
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
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar showLogout={false} />

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        {GOOGLE_CLIENT_ID && (
          <Script
            src="https://accounts.google.com/gsi/client"
            strategy="afterInteractive"
            onLoad={() => setGsiReady(true)}
          />
        )}

        <Card className="w-full max-w-md border border-border shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <ShieldCheck className="h-6 w-6 text-accent" aria-hidden="true" />
              Sign in to CLAR
            </CardTitle>
            <CardDescription>
              Sign in with your Google account to save your decisions. CLAR never accesses your bank or tracks transactions.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {GOOGLE_CLIENT_ID ? (
              <div ref={googleBtnRef} className="w-full flex justify-center" />
            ) : (
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handleGoogleFallbackClick}
                disabled={isLoading}
              >
                Sign in with Google
              </Button>
            )}

            {!IS_PRODUCTION && (
              <div className="pt-4 border-t border-border space-y-3">
                <Label htmlFor="dev-jwt" className="text-xs text-muted-foreground">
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
                  className="w-full"
                  onClick={handleDevTokenLogin}
                  disabled={isLoading}
                >
                  {isLoading ? (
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
            )}

            {displayError && (
              <p role="alert" className="text-sm text-destructive font-medium">
                {displayError}
              </p>
            )}

            <Button
              variant="ghost"
              className="w-full"
              onClick={() => router.push('/')}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
