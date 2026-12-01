import type { Metadata } from "next";
import { PageContainer, PageHeader } from "@/components/app/page";
import { PricingEditor } from "@/components/admin/pricing-editor";
import { getRates } from "@/lib/data";
import { streamed } from "@/components/app/streamed";

export const metadata: Metadata = { title: "Pricing" };

async function PricingPage() {
  const rates = await getRates();
  return (
    <PageContainer>
      <PageHeader title="Pricing" crumbs={[{ label: "Admin", href: "/admin" }, { label: "Per-word rates" }]} description="Rates apply to new orders only. Existing orders keep the price they were placed at." />
      <PricingEditor rates={rates} />
    </PageContainer>
  );
}

export default streamed(PricingPage);
