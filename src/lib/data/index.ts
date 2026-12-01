/**
 * Data access layer: the ONLY module pages and actions use for data.
 * Backed by Supabase. Reads run through the user's RLS-scoped client; writes
 * run server-side with the secret key after authorization (see mutations.ts).
 * Business rules (status transitions, pricing, events, notifications) live here.
 */
import "server-only";

export { DataError, getAuth, getSession, getRates, guardWrite, rateLimit, type Auth } from "./core";
export * from "./reads";
export * from "./mutations";
export * from "./admin";
export { afterSignIn, createWorkspace, acceptPendingInvites } from "./account";
export { loadSampleData, removeSampleData } from "./demo";
export { DEMO, isDemoEmail, demoLoginToken, resetDemo, type DemoRole } from "./demo-accounts";
export { toExcerpt } from "./text";
