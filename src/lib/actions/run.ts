import "server-only";
import { refresh } from "next/cache";
import { z } from "zod";
import { DataError, getAuth, guardWrite } from "../data";

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/**
 * Standard Server Action pipeline: validate → authorize → mutate → refresh.
 * Expected failures (validation, DataError) become typed results; anything
 * else is a real bug and is rethrown to the error boundary.
 */
export async function run<S extends z.ZodType, R>(
  schema: S,
  raw: unknown,
  fn: (input: z.output<S>) => Promise<R>,
  opts: { authorize?: () => Promise<void> } = {},
): Promise<ActionResult<R>> {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "_form";
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, error: Object.values(fieldErrors)[0] ?? "Please check the form", fieldErrors };
  }
  try {
    await opts.authorize?.();
    const who = await getAuth();
    if (who) await guardWrite(who.userId);
    const data = await fn(parsed.data);
    refresh();
    return { ok: true, data };
  } catch (e) {
    if (e instanceof DataError) return { ok: false, error: e.message };
    if (e instanceof AuthError) return { ok: false, error: e.message };
    throw e;
  }
}

export class AuthError extends Error {}
