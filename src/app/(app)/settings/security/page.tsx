import type { Metadata } from "next";
import { SecurityPanel } from "@/components/app/settings-forms";

export const metadata: Metadata = { title: "Security" };

export default function Page() {
  return <SecurityPanel />;
}
