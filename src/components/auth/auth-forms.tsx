"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch, type FieldValues, type Path, type UseFormSetError } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowLeft, Building2, Eye, EyeOff, Lock, Mail, User, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import {
  forgotSchema,
  passwordStrength,
  resetSchema,
  signInSchema,
  signUpSchema,
  type ForgotInput,
  type ResetInput,
  type SignInInput,
  type SignUpInput,
} from "@/lib/validation/auth";
import {
  forgotPasswordAction,
  googleSignInAction,
  magicLinkAction,
  resendVerificationAction,
  resetPasswordAction,
  signInAction,
  signUpAction,
} from "@/lib/actions/auth";
import { cn } from "@/lib/utils";

export function AuthHeading({ title, description }: { title: string; description: React.ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="text-[28px] font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-[13px] text-muted-foreground">{description}</p>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z" />
    </svg>
  );
}

const GOOGLE_ENABLED = process.env.NEXT_PUBLIC_GOOGLE_AUTH === "true";

/** Google sign-in, shown once the provider is enabled in Supabase (NEXT_PUBLIC_GOOGLE_AUTH=true). */
function OAuthButtons({ next }: { next?: string }) {
  if (!GOOGLE_ENABLED) return null;
  return (
    <>
      <form action={googleSignInAction.bind(null, next)} className="grid grid-cols-1 gap-2.5">
        <Button type="submit" size="lg" className="w-full">
          <GoogleIcon /> Continue with Google
        </Button>
      </form>
      <div className="my-6 flex items-center gap-3 text-xs text-subtle-foreground">
        <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
      </div>
    </>
  );
}

/** Copy server-side field errors onto react-hook-form fields. */
function applyFieldErrors<T extends FieldValues>(setError: UseFormSetError<T>, errors?: Record<string, string>) {
  for (const [k, v] of Object.entries(errors ?? {})) if (k !== "_form") setError(k as Path<T>, { message: v });
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2.5 text-[13px] text-danger">
      {message}
    </p>
  );
}

const LINK_ERRORS: Record<string, string> = {
  link: "That link is invalid or has expired. Sign in or request a new one.",
  oauth: "Google sign-in didn’t complete. Please try again.",
  demo: "The demo couldn’t start just now. Please try again in a moment.",
  demo_busy: "Lots of demo sign-ins from your network just now. Please try again in a few minutes.",
};

function PasswordInput({ id, invalid, autoComplete, ...rest }: React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  const [show, setShow] = React.useState(false);
  return (
    <Input
      id={id}
      type={show ? "text" : "password"}
      icon={<Lock />}
      autoComplete={autoComplete}
      aria-invalid={invalid}
      trailing={
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          className="rounded p-1 text-muted-foreground hover:text-foreground"
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      }
      {...rest}
    />
  );
}

/* ---------------- Sign in ---------------- */

export function SignInForm({ next, error }: { next?: string; error?: string }) {
  const router = useRouter();
  const [magic, setMagic] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(error ? (LINK_ERRORS[error] ?? null) : null);
  const { register, handleSubmit, formState, getValues, trigger, setError } = useForm<SignInInput>({ resolver: zodResolver(signInSchema) });
  const e = formState.errors;

  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    const res = await signInAction(v, next);
    if (!res.ok) {
      applyFieldErrors(setError, res.fieldErrors);
      setFormError(res.error);
      return;
    }
    router.replace(res.data.redirectTo);
    router.refresh();
  });

  const sendMagic = async () => {
    if (!(await trigger("email"))) return;
    setSending(true);
    const email = getValues("email");
    const res = await magicLinkAction(email, next);
    setSending(false);
    if (!res.ok) return setFormError(res.error);
    router.push(`/verify-email?email=${encodeURIComponent(email)}&type=magic`);
  };

  const busy = formState.isSubmitting || sending;
  return (
    <>
      <AuthHeading
        title="Welcome back"
        description={
          <>
            New here?{" "}
            <Link href="/sign-up" className="font-medium text-foreground underline-offset-4 hover:underline">
              Create an account
            </Link>
          </>
        }
      />
      <OAuthButtons next={next} />
      <form
        onSubmit={
          magic
            ? (ev) => {
                ev.preventDefault();
                void sendMagic();
              }
            : onSubmit
        }
        noValidate
        className="flex flex-col gap-5"
      >
        <FormError message={formError} />
        <Field label="Email Address" htmlFor="email" error={e.email?.message}>
          <Input id="email" type="email" icon={<Mail />} autoComplete="email" placeholder="you@company.com" aria-invalid={!!e.email} {...register("email")} />
        </Field>
        {!magic && (
          <Field
            label={
              <span className="flex items-center justify-between">
                Password
                <Link href="/forgot-password" className="font-medium text-muted-foreground hover:text-foreground">
                  Forgot password?
                </Link>
              </span>
            }
            htmlFor="password"
            error={e.password?.message}
          >
            <PasswordInput id="password" autoComplete="current-password" invalid={!!e.password} {...register("password")} />
          </Field>
        )}
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy}>
          {busy ? (magic ? "Sending…" : "Signing in…") : magic ? "Email me a sign-in link" : "Sign in"}
        </Button>
        <button
          type="button"
          onClick={() => {
            setMagic((m) => !m);
            setFormError(null);
          }}
          className="inline-flex items-center justify-center gap-2 text-[13px] font-medium text-muted-foreground hover:text-foreground"
        >
          <Wand2 className="size-4" /> {magic ? "Use a password instead" : "Sign in with a magic link"}
        </button>
      </form>
    </>
  );
}

/* ---------------- Sign up ---------------- */

export function SignUpForm() {
  const router = useRouter();
  const [formError, setFormError] = React.useState<string | null>(null);
  const { register, handleSubmit, formState, control, setError } = useForm<SignUpInput>({ resolver: zodResolver(signUpSchema), mode: "onTouched" });
  const e = formState.errors;
  const strength = passwordStrength(useWatch({ control, name: "password" }) ?? "");

  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    const res = await signUpAction(v);
    if (!res.ok) {
      applyFieldErrors(setError, res.fieldErrors);
      setFormError(res.error);
      return;
    }
    router.push(`/verify-email?email=${encodeURIComponent(res.data.email)}`);
  });

  return (
    <>
      <AuthHeading
        title="Create your account"
        description={
          <>
            Already have one?{" "}
            <Link href="/sign-in" className="font-medium text-foreground underline-offset-4 hover:underline">
              Sign in
            </Link>
          </>
        }
      />
      <OAuthButtons next="/onboarding" />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <FormError message={formError} />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Full Name" htmlFor="name" error={e.name?.message}>
            <Input id="name" icon={<User />} autoComplete="name" placeholder="Alex Morgan" aria-invalid={!!e.name} {...register("name")} />
          </Field>
          <Field label="Company Name" htmlFor="company" error={e.company?.message}>
            <Input id="company" icon={<Building2 />} autoComplete="organization" placeholder="Wavespace" aria-invalid={!!e.company} {...register("company")} />
          </Field>
        </div>
        <Field label="Work Email" htmlFor="email" error={e.email?.message}>
          <Input id="email" type="email" icon={<Mail />} autoComplete="email" placeholder="you@company.com" aria-invalid={!!e.email} {...register("email")} />
        </Field>
        <Field label="Password" htmlFor="password" error={e.password?.message}>
          <PasswordInput id="password" autoComplete="new-password" invalid={!!e.password} {...register("password")} />
          <div className="flex gap-1" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={cn(
                  "h-1 flex-1 rounded-full bg-muted transition-colors",
                  i < strength && (strength <= 1 ? "bg-danger" : strength === 2 ? "bg-warning" : "bg-success"),
                )}
              />
            ))}
          </div>
        </Field>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? "Creating account…" : "Create account"}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          By continuing you agree to our{" "}
          <a href="/legal/terms" target="_blank" className="underline underline-offset-4">
            Terms
          </a>{" "}
          and{" "}
          <a href="/legal/privacy" target="_blank" className="underline underline-offset-4">
            Privacy Policy
          </a>
          .
        </p>
      </form>
    </>
  );
}

/* ---------------- Forgot ---------------- */

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = React.useState<string | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<ForgotInput>({ resolver: zodResolver(forgotSchema) });

  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    const res = await forgotPasswordAction(v);
    if (!res.ok) return setFormError(res.error);
    setSentTo(v.email);
  });

  if (sentTo) {
    return (
      <>
        <AuthHeading title="Check your email" description={<>If an account exists for <span className="font-medium text-foreground">{sentTo}</span>, you’ll receive a reset link in a minute.</>} />
        <Button asChild size="lg" className="w-full">
          <Link href="/sign-in">
            <ArrowLeft /> Back to sign in
          </Link>
        </Button>
      </>
    );
  }

  return (
    <>
      <AuthHeading title="Reset your password" description="Enter your email and we’ll send you a secure reset link." />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <FormError message={formError} />
        <Field label="Email Address" htmlFor="email" error={formState.errors.email?.message}>
          <Input id="email" type="email" icon={<Mail />} autoComplete="email" placeholder="you@company.com" aria-invalid={!!formState.errors.email} {...register("email")} />
        </Field>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? "Sending…" : "Send reset link"}
        </Button>
        <Link href="/sign-in" className="inline-flex items-center justify-center gap-2 text-[13px] font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Back to sign in
        </Link>
      </form>
    </>
  );
}

/* ---------------- Reset ---------------- */

export function ResetPasswordForm({ hasSession }: { hasSession: boolean }) {
  const router = useRouter();
  const [formError, setFormError] = React.useState<string | null>(null);
  const { register, handleSubmit, formState, setError } = useForm<ResetInput>({ resolver: zodResolver(resetSchema), mode: "onTouched" });
  const e = formState.errors;
  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    const res = await resetPasswordAction(v);
    if (!res.ok) {
      applyFieldErrors(setError, res.fieldErrors);
      return setFormError(res.error);
    }
    toast.success("Password updated", { description: "You’re now signed in." });
    router.replace("/dashboard");
    router.refresh();
  });

  if (!hasSession) {
    return (
      <>
        <AuthHeading title="Link expired" description="This password reset link is invalid or has expired. Request a new one." />
        <Button asChild variant="primary" size="lg" className="w-full">
          <Link href="/forgot-password">Request a new link</Link>
        </Button>
      </>
    );
  }

  return (
    <>
      <AuthHeading title="Choose a new password" description="At least 12 characters, with a letter and a number." />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <FormError message={formError} />
        <Field label="New password" htmlFor="password" error={e.password?.message}>
          <PasswordInput id="password" autoComplete="new-password" invalid={!!e.password} {...register("password")} />
        </Field>
        <Field label="Confirm password" htmlFor="confirm" error={e.confirm?.message}>
          <PasswordInput id="confirm" autoComplete="new-password" invalid={!!e.confirm} {...register("confirm")} />
        </Field>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? "Updating…" : "Update password"}
        </Button>
      </form>
    </>
  );
}

/* ---------------- Verify email: resend ---------------- */

export function ResendVerificationButton({ email }: { email: string }) {
  const [state, setState] = React.useState<"idle" | "sending" | "sent">("idle");
  return (
    <Button
      size="lg"
      className="w-full"
      disabled={state !== "idle" || !email.includes("@")}
      onClick={async () => {
        setState("sending");
        const res = await resendVerificationAction(email);
        if (!res.ok) {
          toast.error(res.error);
          return setState("idle");
        }
        toast.success("Email sent", { description: `Check ${email} for a new link.` });
        setState("sent");
      }}
    >
      {state === "sending" ? "Sending…" : state === "sent" ? "Email sent" : "Resend email"}
    </Button>
  );
}
