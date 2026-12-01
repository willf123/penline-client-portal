import type { Metadata } from "next";
import { WorkspaceForm } from "@/components/app/settings-forms";
import { getSession, getSettings } from "@/lib/data";
import { streamed } from "@/components/app/streamed";
import { Skeleton } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Workspace settings" };

async function Page() {
  const [{ org }, { workspace }] = await Promise.all([getSession(), getSettings()]);
  return <WorkspaceForm orgName={org.name} workspace={workspace} />;
}

export default streamed(Page, <Skeleton className="h-[420px] w-full" />);
