import type { Metadata } from "next";
import { PageContainer, PageHeader } from "@/components/app/page";
import { NewOrderForm } from "@/components/app/new-order-form";
import { getRates, listBrandProfiles } from "@/lib/data";
import type { Turnaround } from "@/lib/types";
import { streamed } from "@/components/app/streamed";

export const metadata: Metadata = { title: "New order" };

async function NewOrderPage(props: PageProps<"/orders/new">) {
  const [sp, brandProfiles, rates] = await Promise.all([props.searchParams, listBrandProfiles(), getRates()]);
  const t = typeof sp.turnaround === "string" && ["standard", "express", "rush"].includes(sp.turnaround) ? (sp.turnaround as Turnaround) : undefined;
  return (
    <PageContainer>
      <PageHeader title="Orders" crumbs={[{ label: "Orders", href: "/orders" }, { label: "New Order" }]} />
      <NewOrderForm brandProfiles={brandProfiles} initialTurnaround={t} rates={rates} />
    </PageContainer>
  );
}

export default streamed(NewOrderPage);
