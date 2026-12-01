import type { Metadata } from "next";
import { Star } from "lucide-react";
import { AddStaffDialog } from "@/components/admin/admin-forms";
import { PageContainer, PageHeader } from "@/components/app/page";
import { Card } from "@/components/ui/card";
import { Avatar, Badge, Progress } from "@/components/ui/misc";
import { listStaff } from "@/lib/data";
import { contentType } from "@/lib/catalog";
import { formatNumber } from "@/lib/utils";
import { streamed } from "@/components/app/streamed";

export const metadata: Metadata = { title: "Writers" };

async function WritersPage() {
  const staff = await listStaff();
  return (
    <PageContainer>
      <PageHeader
        title="Writers"
        crumbs={[{ label: "Admin", href: "/admin" }, { label: "Writers & editors" }]}
        actions={<AddStaffDialog />}
      />
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {staff.map((s) => {
          const load = Math.min(100, Math.round((s.activeOrders / 6) * 100));
          return (
            <li key={s.id}>
              <Card className="p-5">
                <div className="flex items-center gap-3">
                  <Avatar name={s.name} color={s.avatarColor} size={44} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.email}</p>
                  </div>
                  <Badge className="capitalize">{s.role}</Badge>
                </div>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {s.specialties.map((t) => (
                    <Badge key={t} tone="neutral">
                      {contentType(t).label}
                    </Badge>
                  ))}
                </div>
                <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4 text-center">
                  <div>
                    <dt className="text-[11px] text-muted-foreground">Active</dt>
                    <dd className="text-[15px] font-semibold tabular-nums">{s.activeOrders}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-muted-foreground">Words / wk</dt>
                    <dd className="text-[15px] font-semibold tabular-nums">{formatNumber(s.capacityWords)}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-muted-foreground">Rating</dt>
                    <dd className="flex items-center justify-center gap-1 text-[15px] font-semibold tabular-nums">
                      <Star className="size-3.5 fill-current text-warning" /> {s.rating.toFixed(1)}
                    </dd>
                  </div>
                </dl>
                <div className="mt-4">
                  <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
                    <span>Workload</span>
                    <span>{load}%</span>
                  </div>
                  <Progress value={load} tone={load > 80 ? "primary" : "dark"} />
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </PageContainer>
  );
}

export default streamed(WritersPage);
