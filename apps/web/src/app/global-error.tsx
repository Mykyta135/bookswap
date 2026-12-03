'use client';

import { Button } from '@/components/ui/button';
import './globals.css';

// Replaces the root layout when it fails (the header needs the API), so it brings its own <html>.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="text-muted-foreground">BookSwap isn’t responding. Try again in a moment.</p>
        <Button onClick={reset}>Try again</Button>
      </body>
    </html>
  );
}
