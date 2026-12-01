import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Onboarding } from "@/components/auth/onboarding";
import { streamed } from "@/components/app/streamed";
import { acceptPendingInvites, getAuth } from "@/lib/data";

export const metadata: Metadata = { title: "Welcome" };

async function OnboardingPage() {
  const auth = await getAuth();
  if (!auth) redirect("/sign-in");
  if (auth.org) redirect("/dashboard");
  // Invited after their last sign-in? Join that workspace instead of creating one.
  if (await acceptPendingInvites()) redirect("/dashboard");
  return <Onboarding defaultCompany={auth.company} isStaff={auth.isStaff} />;
}

export default streamed(OnboardingPage, <div className="h-96" aria-busy="true" />);
