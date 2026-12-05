'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Brain, LayoutDashboard, LogOut, Home, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface NavbarProps {
  showLogout?: boolean;
  onLogout?: () => void;
}

export function Navbar({ showLogout = false, onLogout }: NavbarProps) {
  const pathname = usePathname();
  
  const isAppPage = pathname === '/app';
  const isDashboard = pathname === '/dashboard';

  return (
    <header className="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-foreground flex items-center justify-center">
            <Brain className="h-5 w-5 text-background" />
          </div>
          <span className="text-xl font-semibold tracking-tight">CLAR</span>
        </Link>

        {/* Navigation */}
        <nav className="flex items-center gap-2">
          {pathname !== '/' && (
            <Link href="/">
              <Button variant="ghost" size="sm" className={cn(pathname === '/' && 'bg-accent')}>
                <Home className="h-4 w-4 mr-2" />
                Home
              </Button>
            </Link>
          )}
          
          {!isAppPage && (
            <Link href="/app">
              <Button variant={isDashboard ? 'ghost' : 'default'} size="sm">
                <Plus className="h-4 w-4 mr-2" />
                New Decision
              </Button>
            </Link>
          )}

          {isAppPage && (
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">
                <LayoutDashboard className="h-4 w-4 mr-2" />
                Dashboard
              </Button>
            </Link>
          )}

          {showLogout && onLogout && (
            <Button variant="ghost" size="sm" onClick={onLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
