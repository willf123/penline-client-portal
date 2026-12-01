import type { Metadata } from "next";
import { ProfileForm } from "@/components/app/settings-forms";
import { getSession, getSettings } from "@/lib/data";
import { streamed } from "@/components/app/streamed";
import { Skeleton } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Profile settings" };

async function Page() {
  const [{ user }, { profile }] = await Promise.all([getSession(), getSettings()]);
  return <ProfileForm user={{ name: user.name, email: user.email, avatarColor: user.avatarColor }} profile={profile} />;
}

export default streamed(Page, <Skeleton className="h-[420px] w-full" />);
