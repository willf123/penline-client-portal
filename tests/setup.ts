import { vi } from "vitest";

// Outside a request there is no prerender to opt out of.
vi.mock("next/server", () => ({ connection: async () => {} }));
// Server Actions call refresh(); it's a no-op in unit tests.
vi.mock("next/cache", () => ({ refresh: () => {}, revalidatePath: () => {} }));
