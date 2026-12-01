import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, MailCheck } from "lucide-react";
import { AuthHeading, ResendVerificationButton } from "@/components/auth/auth-forms";
import { streamed } from "@/components/app/streamed";

export const metadata: Metadata = { title: "Check your email" };

async function VerifyEmailPage(props: PageProps<"/verify-email">) {
  const sp = await props.searchParams;
  const email = typeof sp.email === "string" ? sp.email.slice(0, 200) : "";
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
            {magic ? "If an account exists for " : "We sent a verification link to "}
            <span className="font-medium text-foreground">{email || "your inbox"}</span>
            {magic ? ", we sent it a sign-in link." : "."} Open it on this device to continue.
          </>
        }
      />
      <div className="flex flex-col gap-3">
        {!magic && <ResendVerificationButton email={email} />}
        <Link href="/sign-in" className="mt-2 inline-flex items-center justify-center gap-2 text-[13px] font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Back to sign in
        </Link>
      </div>
    </>
  );
}

export default streamed(VerifyEmailPage, <div className="h-64" aria-busy="true" />);
