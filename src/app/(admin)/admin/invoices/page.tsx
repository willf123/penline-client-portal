import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { InvoiceMenu, NewInvoiceDialog } from "@/components/admin/admin-forms";
import { PageContainer, PageHeader } from "@/components/app/page";
import { Card } from "@/components/ui/card";
import { Badge, OrgLogo } from "@/components/ui/misc";
import { Table, TBody, THead, Td, Th, Tr } from "@/components/ui/table";
import { listAllInvoices, listOrganizations } from "@/lib/data";
import { longDate } from "@/components/app/order-bits";
import { formatCurrency } from "@/lib/utils";
import { streamed } from "@/components/app/streamed";

export const metadata: Metadata = { title: "Invoices" };

const tone = { paid: "success", open: "warning", overdue: "danger", void: "neutral" } as const;

async function AdminInvoicesPage() {
  const [invoices, orgs] = await Promise.all([listAllInvoices(), listOrganizations()]);
  const outstanding = invoices.filter((i) => i.status === "open" || i.status === "overdue").reduce((s, i) => s + i.amountCents, 0);
  return (
    <PageContainer>
      <PageHeader
        title="Invoices"
        crumbs={[{ label: "Admin", href: "/admin" }, { label: "Invoices" }]}
        description={`${formatCurrency(outstanding)} outstanding · billing is in mock mode`}
        actions={<NewInvoiceDialog orgs={orgs.map((o) => ({ id: o.id, name: o.name, logoColor: o.logoColor }))} />}
      />
      <Card className="overflow-hidden">
        <Table>
          <THead>
            <tr>
              <Th>Invoice</Th>
              <Th>Client</Th>
              <Th className="hidden sm:table-cell">Issued</Th>
              <Th>Status</Th>
              <Th className="text-right">Amount</Th>
              <Th className="w-12">
                <span className="sr-only">Actions</span>
              </Th>
            </tr>
          </THead>
          <TBody>
            {invoices.map((inv) => {
              const org = orgs.find((o) => o.id === inv.orgId)!;
              return (
                <Tr key={inv.id}>
                  <Td>
                    <span className="flex items-center gap-2.5 font-medium">
                      <FileText className="size-4 text-muted-foreground" /> {inv.number}
                    </span>
                  </Td>
                  <Td>
                    <span className="flex items-center gap-2">
                      <OrgLogo name={org.name} color={org.logoColor} size={20} /> {org.name}
                    </span>
                  </Td>
                  <Td className="hidden text-muted-foreground sm:table-cell">{longDate(inv.issuedAt)}</Td>
                  <Td>
                    <Badge tone={tone[inv.status]} dot className="capitalize">
                      {inv.status}
                    </Badge>
                  </Td>
                  <Td className="text-right font-medium tabular-nums">{formatCurrency(inv.amountCents)}</Td>
                  <Td>
                    <InvoiceMenu id={inv.id} number={inv.number} status={inv.status} />
                  </Td>
                </Tr>
              );
            })}
          </TBody>
        </Table>
      </Card>
    </PageContainer>
  );
}

export default streamed(AdminInvoicesPage);
