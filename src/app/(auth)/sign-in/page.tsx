import type { Metadata } from "next";
import { SignInForm } from "@/components/auth/auth-forms";
import { streamed } from "@/components/app/streamed";

export const metadata: Metadata = { title: "Sign in" };

async function SignInPage(props: PageProps<"/sign-in">) {
  const sp = await props.searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  const error = typeof sp.error === "string" ? sp.error : undefined;
  return <SignInForm next={next} error={error} />;
}

export default streamed(SignInPage, <div className="h-96" aria-busy="true" />);
