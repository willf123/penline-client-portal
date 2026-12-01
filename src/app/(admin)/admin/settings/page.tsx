import type { Metadata } from "next";
import { Building2, Clock, CreditCard, Mail } from "lucide-react";
import { PageContainer, PageHeader, SettingRow } from "@/components/app/page";
import { Card } from "@/components/ui/card";
import { AdminSettingsPanel, SampleDataButtons } from "@/components/admin/admin-forms";
import { getSettings } from "@/lib/data";
import { site } from "@/lib/site";
import { streamed } from "@/components/app/streamed";

export const metadata: Metadata = { title: "Admin settings" };

async function AdminSettingsPage() {
  const { admin } = await getSettings();
  return (
    <PageContainer>
      <PageHeader title="Settings" crumbs={[{ label: "Admin", href: "/admin" }, { label: "Settings" }]} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 text-lg font-semibold tracking-tight">Business</h2>
          <div className="flex flex-col gap-3">
            <SettingRow icon={<Building2 />} title="Business profile" description={`${site.name} · Content studio`} value={site.name} />
            <SettingRow icon={<Mail />} title="Email sender" description="Order and billing emails" value={site.supportEmail} />
            <SettingRow icon={<Clock />} title="Business hours" description="Used for turnaround estimates" value="Mon–Fri" />
            <SettingRow icon={<CreditCard />} title="Payments" description="Stripe, not connected (mock mode)" value="Mock" />
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Business details are configured in code (src/lib/site.ts).</p>
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 text-lg font-semibold tracking-tight">Operations</h2>
          <AdminSettingsPanel settings={admin} />
        </Card>
        <Card className="p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Sample data</h2>
              <p className="mt-1 text-[13px] text-muted-foreground">Powers the public demo: sample clients, writers and orders, plus the demo client’s Wavespace workspace. Reset rebuilds it from scratch (also undoes pricing and settings changes); remove deletes every sample row.</p>
            </div>
            <SampleDataButtons />
          </div>
        </Card>
      </div>
    </PageContainer>
  );
}

export default streamed(AdminSettingsPage);
