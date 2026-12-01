import { redirect } from "next/navigation";

// Landing page arrives in Phase 4.
export default function Home() {
  redirect("/dashboard");
}
