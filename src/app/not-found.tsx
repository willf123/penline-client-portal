import Link from "next/link";
import { LogoMark } from "@/components/app/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <LogoMark size={40} />
      <p className="mt-8 text-sm font-medium text-primary">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">This page doesn’t exist</h1>
      <p className="mt-2 max-w-sm text-[13px] text-muted-foreground">The link may be broken, or the page may have moved.</p>
      <Button asChild variant="primary" className="mt-6">
        <Link href="/dashboard">Back to dashboard</Link>
      </Button>
    </main>
  );
}
