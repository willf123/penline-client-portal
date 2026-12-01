import type { Metadata } from "next";
import { NotificationsForm } from "@/components/app/settings-forms";
import { getSettings } from "@/lib/data";
import { streamed } from "@/components/app/streamed";
import { Skeleton } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Notification settings" };

async function Page() {
  const { notificationPrefs } = await getSettings();
  return <NotificationsForm prefs={notificationPrefs} />;
}

export default streamed(Page, <Skeleton className="h-[420px] w-full" />);
