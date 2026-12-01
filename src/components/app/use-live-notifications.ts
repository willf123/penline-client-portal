"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { browserClient } from "@/lib/supabase/client";

/**
 * Live notifications via Supabase Realtime. Subscribes to INSERTs on the
 * signed-in user's notification rows (Realtime enforces RLS, so a user only
 * ever receives their own). On arrival: toast + refresh the server-rendered
 * list so the bell badge and popover update without a reload.
 */
export function useLiveNotifications(audience: "client" | "staff") {
  const router = useRouter();

  React.useEffect(() => {
    const sb = browserClient();
    let channel: ReturnType<typeof sb.channel> | null = null;
    let cancelled = false;

    (async () => {
      const { data } = await sb.auth.getSession();
      const session = data.session;
      if (!session || cancelled) return;
      await sb.realtime.setAuth(session.access_token);
      channel = sb
        .channel(`notifications:${session.user.id}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${session.user.id}` },
          (payload) => {
            const n = payload.new as { title?: string; body?: string; audience?: string };
            if (n.audience !== audience) return;
            toast(n.title ?? "New notification", { description: n.body });
            router.refresh();
          },
        )
        .subscribe();
    })();

    return () => {
      cancelled = true;
      if (channel) void sb.removeChannel(channel);
    };
  }, [audience, router]);
}
