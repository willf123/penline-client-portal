import type { Metadata } from "next";
import { AppearanceForm } from "@/components/app/settings-forms";

export const metadata: Metadata = { title: "Appearance" };

export default function Page() {
  return <AppearanceForm />;
}
