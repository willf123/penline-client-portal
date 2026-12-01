import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { afterSignIn } from "@/lib/data";

/**
 * Landing point for every email link and OAuth redirect:
 *  - ?code=…                 PKCE flow (default Supabase templates, Google OAuth)
 *  - ?token_hash=…&type=…    token-hash flow (custom templates; works across browsers)
 * Exchanges it for a session cookie, runs post-sign-in linking, then redirects.
 */
const OTP_TYPES: EmailOtpType[] = ["signup", "magiclink", "recovery", "invite", "email_change", "email"];

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const rawNext = url.searchParams.get("next") ?? "";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") && !rawNext.startsWith("/\\") ? rawNext : null;
  const fail = (reason: string) => NextResponse.redirect(new URL(`/sign-in?error=${reason}`, url.origin));

  const sb = await createClient();
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  let user;
  if (code) {
    const { data, error } = await sb.auth.exchangeCodeForSession(code);
    if (error) return fail("link");
    user = data.user;
  } else if (tokenHash && type && OTP_TYPES.includes(type)) {
    const { data, error } = await sb.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) return fail("link");
    user = data.user;
  } else {
    return fail(url.searchParams.get("error") ? "oauth" : "link");
  }
  if (!user) return fail("link");

  if (type === "recovery" || next === "/reset-password") {
    return NextResponse.redirect(new URL("/reset-password", url.origin));
  }
  const home = await afterSignIn(user);
  const dest = home === "/onboarding" ? home : (next && next !== "/onboarding" ? next : home);
  return NextResponse.redirect(new URL(dest, url.origin));
}
