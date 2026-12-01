/** Public demo accounts. Mirrored in SQL by public.is_demo_user() (migration demo_isolation). */
export const DEMO = {
  client: { email: "demo.client@example.com", name: "Alex Morgan" },
  admin: { email: "demo.admin@example.com", name: "Jordan Lee" },
} as const;
export type DemoRole = keyof typeof DEMO;

export const isDemoEmail = (email?: string | null) => !!email && Object.values(DEMO).some((d) => d.email === email.toLowerCase());
