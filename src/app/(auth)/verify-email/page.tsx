import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthHeading } from "@/components/auth/auth-forms";
import { streamed } from "@/components/app/streamed";

export const metadata: Metadata = { title: "Check your email" };

async function VerifyEmailPage(props: PageProps<"/verify-email">) {
  const sp = await props.searchParams;
  const email = typeof sp.email === "string" ? sp.email : "your inbox";
  const magic = sp.type === "magic";
  return (
    <>
      <span className="mb-6 inline-flex size-12 items-center justify-center rounded-lg border border-border bg-card shadow-card">
        <MailCheck className="size-5" />
      </span>
      <AuthHeading
        title="Check your email"
        description={
          <>
            We sent a {magic ? "sign-in" : "verification"} link to <span className="font-medium text-foreground">{email}</span>. It expires in 1 hour.
          </>
        }
      />
      <div className="flex flex-col gap-3">
        <Button asChild variant="primary" size="lg" className="w-full">
          <Link href={magic ? "/dashboard" : "/onboarding"}>{magic ? "Continue (demo)" : "I’ve verified — continue"}</Link>
        </Button>
        <Button size="lg" className="w-full">
          Resend email
        </Button>
        <Link href="/sign-in" className="mt-2 inline-flex items-center justify-center gap-2 text-[13px] font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Back to sign in
        </Link>
      </div>
    </>
  );
}

export default streamed(VerifyEmailPage, <div className="h-64" aria-busy="true" />);
