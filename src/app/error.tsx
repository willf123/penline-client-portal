"use client";

import { useEffect } from "react";
import { LogoMark } from "@/components/app/logo";
import { Button } from "@/components/ui/button";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="flex min-h-[70dvh] flex-col items-center justify-center px-6 text-center">
      <LogoMark size={40} />
      <h1 className="mt-8 text-2xl font-semibold tracking-tight">Something went wrong</h1>
      <p className="mt-2 max-w-sm text-[13px] text-muted-foreground">
        An unexpected error occurred. {error.digest && <span className="font-mono text-xs">Ref: {error.digest}</span>}
      </p>
      <Button variant="primary" className="mt-6" onClick={reset}>
        Try again
      </Button>
    </main>
  );
}
