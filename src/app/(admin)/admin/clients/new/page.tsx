import type { Metadata } from "next";
import { PageContainer, PageHeader } from "@/components/app/page";
import { NewClientForm } from "@/components/admin/new-client-form";
import { listOrganizations } from "@/lib/data";
import { streamed } from "@/components/app/streamed";

export const metadata: Metadata = { title: "New client" };

async function NewClientPage() {
  const orgs = await listOrganizations();
  return (
    <PageContainer>
      <PageHeader title="Clients" crumbs={[{ label: "Clients", href: "/admin/clients" }, { label: "New Client" }]} />
      <NewClientForm companies={orgs.map((o) => ({ id: o.id, name: o.name, logoColor: o.logoColor }))} />
    </PageContainer>
  );
}

export default streamed(NewClientPage);
