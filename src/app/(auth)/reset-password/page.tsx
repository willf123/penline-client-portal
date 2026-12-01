import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { streamed } from "@/components/app/streamed";
import { getAuth } from "@/lib/data";

export const metadata: Metadata = { title: "Reset password" };

/** Reached from the recovery email via /auth/callback, which signs the user in first. */
async function ResetPasswordPage() {
  const auth = await getAuth();
  return <ResetPasswordForm hasSession={Boolean(auth)} />;
}

export default streamed(ResetPasswordPage, <div className="h-80" aria-busy="true" />);
