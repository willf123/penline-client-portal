"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "../supabase/server";
import { afterSignIn, demoLoginToken, rateLimit } from "../data";
import { forgotSchema, resetSchema, signInSchema, signUpSchema } from "../validation/auth";
import type { ActionResult } from "./run";

/** Absolute origin for email/OAuth redirect links (env first, then the request host). */
async function origin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * Caller IP for per-IP rate limits. Netlify sets x-nf-client-connection-ip itself
 * (clients can't spoof it); x-forwarded-for is the fallback for other hosts.
 */
async function clientIp() {
  const h = await headers();
  return h.get("x-nf-client-connection-ip") ?? h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
}

/** Per-IP throttle for auth endpoints: Supabase sees every request coming from our server, so its own per-IP limits can't tell users apart. */
async function throttled(scope: string, limit: number, windowSeconds: number) {
  return !(await rateLimit(`${scope}:${await clientIp()}`, limit, windowSeconds));
}

const SLOW_DOWN: ActionResult<never> = { ok: false, error: "Too many attempts. Wait a few minutes and try again." };

/** Only allow same-site relative paths as post-login destinations (no open redirects). */
function safeNext(next: unknown) {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : null;
}

function invalid(err: z.ZodError): ActionResult<never> {
  const fieldErrors: Record<string, string> = {};
  for (const i of err.issues) fieldErrors[i.path.join(".") || "_form"] ??= i.message;
  return { ok: false, error: Object.values(fieldErrors)[0] ?? "Please check the form", fieldErrors };
}

export async function signInAction(input: unknown, next?: string): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (await throttled("signin", 20, 300)) return SLOW_DOWN;
  const sb = await createClient();
  const { data, error } = await sb.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    if (error?.code === "email_not_confirmed") return { ok: false, error: "Please confirm your email first. Check your inbox for the link." };
    return { ok: false, error: "Incorrect email or password" };
  }
  const home = await afterSignIn(data.user);
  return { ok: true, data: { redirectTo: (home !== "/onboarding" && safeNext(next)) || home } };
}

export async function signUpAction(input: unknown): Promise<ActionResult<{ email: string }>> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (await throttled("signup", 5, 3600)) return SLOW_DOWN;
  const { email, password, name, company } = parsed.data;
  const sb = await createClient();
  const { error } = await sb.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${await origin()}/auth/callback?next=/onboarding`, data: { full_name: name, company } },
  });
  // Supabase deliberately doesn't reveal whether the email is already registered.
  if (error) return { ok: false, error: error.code === "weak_password" ? "Choose a stronger password" : error.message };
  return { ok: true, data: { email } };
}

export async function magicLinkAction(email: string, next?: string): Promise<ActionResult> {
  const parsed = forgotSchema.safeParse({ email });
  if (!parsed.success) return invalid(parsed.error);
  if (await throttled("email", 5, 900)) return SLOW_DOWN;
  const sb = await createClient();
  const dest = encodeURIComponent(safeNext(next) ?? "/dashboard");
  const { error } = await sb.auth.signInWithOtp({
    email: parsed.data.email,
    options: { shouldCreateUser: false, emailRedirectTo: `${await origin()}/auth/callback?next=${dest}` },
  });
  // Don't reveal whether an account exists; only surface rate limits.
  if (error && error.status === 429) return { ok: false, error: "Too many requests. Try again in a minute." };
  return { ok: true, data: undefined };
}

export async function googleSignInAction(next?: string) {
  const sb = await createClient();
  const dest = encodeURIComponent(safeNext(next) ?? "/dashboard");
  const { data, error } = await sb.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await origin()}/auth/callback?next=${dest}` },
  });
  if (error || !data.url) redirect("/sign-in?error=oauth");
  redirect(data.url);
}

export async function forgotPasswordAction(input: unknown): Promise<ActionResult> {
  const parsed = forgotSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (await throttled("email", 5, 900)) return SLOW_DOWN;
  const sb = await createClient();
  const { error } = await sb.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await origin()}/auth/callback?next=/reset-password`,
  });
  if (error && error.status === 429) return { ok: false, error: "Too many requests. Try again in a minute." };
  return { ok: true, data: undefined };
}

export async function resetPasswordAction(input: unknown): Promise<ActionResult> {
  const parsed = resetSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const sb = await createClient();
  const { data } = await sb.auth.getClaims();
  if (!data?.claims) return { ok: false, error: "Your reset link has expired. Request a new one." };
  const { error } = await sb.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false, error: error.code === "same_password" ? "Choose a different password" : error.message };
  return { ok: true, data: undefined };
}

export async function resendVerificationAction(email: string): Promise<ActionResult> {
  const parsed = forgotSchema.safeParse({ email });
  if (!parsed.success) return invalid(parsed.error);
  if (await throttled("email", 5, 900)) return SLOW_DOWN;
  const sb = await createClient();
  const { error } = await sb.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: { emailRedirectTo: `${await origin()}/auth/callback?next=/onboarding` },
  });
  if (error && error.status === 429) return { ok: false, error: "Please wait a minute before resending." };
  return { ok: true, data: undefined };
}

/** One-click demo sign-in (no password): verify a server-minted one-time token into a session cookie. */
export async function demoSignInAction(role: "client" | "admin") {
  if (role !== "client" && role !== "admin") redirect("/");
  if (await throttled("demo", 10, 600)) redirect("/sign-in?error=demo_busy");
  let ok = false;
  try {
    const tokenHash = await demoLoginToken(role);
    const sb = await createClient();
    const { data, error } = await sb.auth.verifyOtp({ token_hash: tokenHash, type: "magiclink" });
    if (!error && data.user) {
      await afterSignIn(data.user);
      ok = true;
    }
  } catch (e) {
    console.error("demo sign-in failed", e);
  }
  redirect(ok ? (role === "admin" ? "/admin" : "/dashboard") : "/sign-in?error=demo");
}

export async function signOutAction() {
  const sb = await createClient();
  await sb.auth.signOut();
  redirect("/sign-in");
}
