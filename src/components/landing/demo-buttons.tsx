"use client";

import { useFormStatus } from "react-dom";
import { ArrowRight, Loader2, ShieldCheck, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { demoSignInAction } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";

function Submit({ role, dark }: { role: "client" | "admin"; dark?: boolean }) {
  const { pending } = useFormStatus();
  const Icon = role === "client" ? User : ShieldCheck;
  return (
    <Button
      type="submit"
      size="lg"
      variant={role === "client" ? "primary" : dark ? "secondary" : "dark"}
      disabled={pending}
      className={cn("min-w-[200px] justify-center", dark && role === "admin" && "border-white/15 bg-white/10 text-white hover:bg-white/15")}
    >
      {pending ? <Loader2 className="animate-spin" /> : <Icon />}
      {pending ? "Starting demo…" : role === "client" ? "Try it as a client" : "Try it as an admin"}
      {!pending && <ArrowRight />}
    </Button>
  );
}

/** One-click demo sign-in. No password: the server mints a one-time token. */
export function DemoButtons({ dark, className }: { dark?: boolean; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-3", className)}>
      <form action={demoSignInAction.bind(null, "client")}>
        <Submit role="client" dark={dark} />
      </form>
      <form action={demoSignInAction.bind(null, "admin")}>
        <Submit role="admin" dark={dark} />
      </form>
    </div>
  );
}
