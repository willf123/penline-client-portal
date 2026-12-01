"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowLeft, Building2, Eye, EyeOff, Lock, Mail, User, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/controls";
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
import { cn } from "@/lib/utils";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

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

function OAuthButtons() {
  return (
    <>
      <div className="grid grid-cols-1 gap-2.5">
        <Button type="button" size="lg" className="w-full" onClick={() => toast("Google sign-in connects in Phase 3")}>
          <GoogleIcon /> Continue with Google
        </Button>
      </div>
      <div className="my-6 flex items-center gap-3 text-xs text-subtle-foreground">
        <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
      </div>
    </>
  );
}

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

export function SignInForm() {
  const router = useRouter();
  const [magic, setMagic] = React.useState(false);
  const { register, handleSubmit, formState, getValues, trigger } = useForm<SignInInput>({ resolver: zodResolver(signInSchema) });
  const e = formState.errors;

  const onSubmit = handleSubmit(async () => {
    await wait(500);
    router.push("/dashboard");
  });

  const sendMagic = async () => {
    if (!(await trigger("email"))) return;
    await wait(400);
    router.push(`/verify-email?email=${encodeURIComponent(getValues("email"))}&type=magic`);
  };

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
      <OAuthButtons />
      <form onSubmit={magic ? (ev) => (ev.preventDefault(), sendMagic()) : onSubmit} noValidate className="flex flex-col gap-5">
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
        {!magic && (
          <label className="flex items-center gap-2.5 text-[13px]">
            <Checkbox defaultChecked /> Keep me signed in
          </label>
        )}
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? "Signing in…" : magic ? "Email me a sign-in link" : "Sign in"}
        </Button>
        <button type="button" onClick={() => setMagic((m) => !m)} className="inline-flex items-center justify-center gap-2 text-[13px] font-medium text-muted-foreground hover:text-foreground">
          <Wand2 className="size-4" /> {magic ? "Use a password instead" : "Sign in with a magic link"}
        </button>
      </form>
    </>
  );
}

/* ---------------- Sign up ---------------- */

export function SignUpForm() {
  const router = useRouter();
  const { register, handleSubmit, formState, control } = useForm<SignUpInput>({ resolver: zodResolver(signUpSchema), mode: "onTouched" });
  const e = formState.errors;
  const strength = passwordStrength(useWatch({ control, name: "password" }) ?? "");

  const onSubmit = handleSubmit(async (v) => {
    await wait(600);
    router.push(`/verify-email?email=${encodeURIComponent(v.email)}`);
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
      <OAuthButtons />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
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
  const { register, handleSubmit, formState } = useForm<ForgotInput>({ resolver: zodResolver(forgotSchema) });

  const onSubmit = handleSubmit(async (v) => {
    await wait(500);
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

export function ResetPasswordForm() {
  const router = useRouter();
  const { register, handleSubmit, formState } = useForm<ResetInput>({ resolver: zodResolver(resetSchema), mode: "onTouched" });
  const e = formState.errors;
  const onSubmit = handleSubmit(async () => {
    await wait(500);
    toast.success("Password updated", { description: "You're now signed in." });
    router.push("/dashboard");
  });
  return (
    <>
      <AuthHeading title="Choose a new password" description="At least 12 characters, with a letter and a number." />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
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
