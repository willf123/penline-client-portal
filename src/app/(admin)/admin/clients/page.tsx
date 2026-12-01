import Link from "next/link";
import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/app/page";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, OrgLogo } from "@/components/ui/misc";
import { Table, TBody, THead, Td, Th, Tr } from "@/components/ui/table";
import { listAllOrders, listOrganizations } from "@/lib/data";
import { longDate } from "@/components/app/order-bits";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { streamed } from "@/components/app/streamed";

export const metadata: Metadata = { title: "Clients" };

async function ClientsPage() {
  const [orgs, orders] = await Promise.all([listOrganizations(), listAllOrders()]);
  return (
    <PageContainer>
      <PageHeader
        title="Clients"
        crumbs={[{ label: "Clients" }]}
        actions={
          <Button asChild variant="primary">
            <Link href="/admin/clients/new">
              <Plus /> New client
            </Link>
          </Button>
        }
      />
      <Card className="overflow-hidden">
        <Table>
          <THead>
            <tr>
              <Th>Client</Th>
              <Th className="hidden md:table-cell">Contact</Th>
              <Th>Plan</Th>
              <Th className="hidden lg:table-cell">Orders</Th>
              <Th className="hidden lg:table-cell">Words</Th>
              <Th className="text-right">Balance</Th>
            </tr>
          </THead>
          <TBody>
            {orgs.map((org) => {
              const mine = orders.filter((o) => o.orgId === org.id);
              return (
                <Tr key={org.id} className="relative">
                  <Td>
                    <Link href={`/admin/clients/${org.id}`} className="flex items-center gap-3 after:absolute after:inset-0">
                      <OrgLogo name={org.name} color={org.logoColor} size={32} />
                      <span>
                        <span className="flex items-center gap-2 font-medium">
                          {org.name}
                          {org.status !== "active" && (
                            <Badge tone="warning" className="capitalize">
                              {org.status}
                            </Badge>
                          )}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {org.industry} · since {longDate(org.createdAt)}
                        </span>
                      </span>
                    </Link>
                  </Td>
                  <Td className="hidden md:table-cell">
                    <span className="block">{org.contact.name}</span>
                    <span className="block text-xs text-muted-foreground">{org.contact.email}</span>
                  </Td>
                  <Td>
                    <Badge className="capitalize">{org.plan}</Badge>
                  </Td>
                  <Td className="hidden tabular-nums lg:table-cell">{mine.length}</Td>
                  <Td className="hidden tabular-nums lg:table-cell">{formatNumber(mine.reduce((s, o) => s + o.wordCount * o.quantity, 0))}</Td>
                  <Td className="text-right font-medium tabular-nums">{formatCurrency(org.balanceCents)}</Td>
                </Tr>
              );
            })}
          </TBody>
        </Table>
      </Card>
    </PageContainer>
  );
}

export default streamed(ClientsPage);
