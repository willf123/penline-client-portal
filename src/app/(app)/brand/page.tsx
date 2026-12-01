import type { Metadata } from "next";
import { Ban, CheckCircle2, Globe, Palette, Users } from "lucide-react";
import { BrandProfileActions, NewBrandProfileButton } from "@/components/app/brand-forms";
import { EmptyState, PageContainer, PageHeader } from "@/components/app/page";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/misc";
import { listBrandProfiles } from "@/lib/data";
import { longDate } from "@/components/app/order-bits";
import { streamed } from "@/components/app/streamed";

export const metadata: Metadata = { title: "Brand voice" };

async function BrandPage() {
  const profiles = await listBrandProfiles();
  return (
    <PageContainer>
      <PageHeader
        title="Brand voice"
        crumbs={[{ label: "Brand voice" }]}
        description="Profiles your writers follow on every order. Pick one when you place an order."
        actions={<NewBrandProfileButton />}
      />
      <div className="flex flex-col gap-6">
        {profiles.length === 0 && (
          <Card>
            <EmptyState icon={<Palette />} title="No brand profiles yet" description="Create one so every writer matches your voice." />
          </Card>
        )}
        {profiles.map((p) => (
          <Card key={p.id}>
            <CardBody>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-[17px] font-semibold tracking-tight">{p.name}</h2>
                    {p.isDefault && <Badge tone="primary">Default</Badge>}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">Updated {longDate(p.updatedAt)}</p>
                </div>
                <BrandProfileActions profile={p} />
              </div>
              <p className="mt-5 max-w-3xl text-[15px] leading-relaxed">“{p.voice}”</p>
              <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                <Block title="Tone" icon={null}>
                  <div className="flex flex-wrap gap-1.5">
                    {p.tone.map((t) => (
                      <Badge key={t}>{t}</Badge>
                    ))}
                  </div>
                </Block>
                <Block title="Audience" icon={<Users className="size-3.5" />}>
                  <p className="text-[13px] leading-relaxed">{p.audience}</p>
                </Block>
                <Block title="Do" icon={<CheckCircle2 className="size-3.5 text-success" />}>
                  <ul className="flex flex-col gap-1 text-[13px]">
                    {p.dos.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </Block>
                <Block title="Don’t" icon={<Ban className="size-3.5 text-danger" />}>
                  <ul className="flex flex-col gap-1 text-[13px]">
                    {p.donts.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </Block>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <Globe className="size-3.5" /> References:
                {p.references.map((r) => (
                  <span key={r} className="rounded bg-muted px-2 py-0.5 font-medium text-foreground">
                    {r}
                  </span>
                ))}
              </div>
            </CardBody>
          </Card>
        ))}
      </div>
    </PageContainer>
  );
}

function Block({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border p-4">
      <p className="mb-2.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {icon}
        {title}
      </p>
      {children}
    </div>
  );
}

export default streamed(BrandPage);
