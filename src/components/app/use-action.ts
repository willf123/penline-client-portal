"use client";

import * as React from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/actions/run";

/**
 * Calls a Server Action inside a transition, with pending state and toasts.
 * Returns the result so callers can map fieldErrors onto their form.
 */
export function useAction<A extends unknown[], R>(
  action: (...args: A) => Promise<ActionResult<R>>,
  opts: {
    success?: string | ((data: R) => string);
    successDescription?: string;
    onSuccess?: (data: R) => void;
    onError?: (res: Extract<ActionResult<R>, { ok: false }>) => void;
    silentErrors?: boolean;
  } = {},
) {
  const [pending, startTransition] = React.useTransition();
  const optsRef = React.useRef(opts);
  React.useEffect(() => {
    optsRef.current = opts;
  });

  const execute = React.useCallback(
    (...args: A) =>
      new Promise<ActionResult<R>>((resolve) => {
        startTransition(async () => {
          const o = optsRef.current;
          try {
            const res = await action(...args);
            if (res.ok) {
              if (o.success) toast.success(typeof o.success === "function" ? o.success(res.data) : o.success, { description: o.successDescription });
              o.onSuccess?.(res.data);
            } else {
              if (!o.silentErrors) toast.error(res.error);
              o.onError?.(res);
            }
            resolve(res);
          } catch {
            toast.error("Something went wrong", { description: "Please try again." });
            resolve({ ok: false, error: "Something went wrong" });
          }
        });
      }),
    [action],
  );

  return { execute, pending };
}
