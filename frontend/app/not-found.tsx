import Link from 'next/link';
import { LayoutDashboard, PlusCircle, FileQuestion } from 'lucide-react';
import { Navbar } from '@/components/clar/navbar';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-16 flex items-center justify-center">
        <Card className="w-full max-w-md border border-border shadow-sm text-center">
          <CardHeader className="pb-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
              <FileQuestion className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
            </div>
            <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-1">
              404
            </p>
            <CardTitle className="text-xl font-bold">
              That page doesn&apos;t exist.
            </CardTitle>
            <CardDescription className="text-sm">
              The link may be outdated or the page may have moved.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row gap-3">
            <Link href="/overview" className="flex-1">
              <Button variant="outline" className="w-full gap-2">
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                Overview
              </Button>
            </Link>
            <Link href="/app" className="flex-1">
              <Button className="w-full gap-2">
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                Check
              </Button>
            </Link>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
