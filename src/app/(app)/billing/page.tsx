import type { Metadata } from "next";
import { CreditCard, Download, FileText, Globe, Receipt, Wallet } from "lucide-react";
import { AddFundsDialog, BillingToggles } from "@/components/app/billing-forms";
import { PageContainer, PageHeader, SettingRow } from "@/components/app/page";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, Progress } from "@/components/ui/misc";
import { Table, TBody, THead, Td, Th, Tr } from "@/components/ui/table";
import { getBillingSummary, getSession, getSettings, listInvoices } from "@/lib/data";
import { longDate } from "@/components/app/order-bits";
import { formatCurrency } from "@/lib/utils";
import type { Invoice } from "@/lib/types";
import { streamed } from "@/components/app/streamed";

export const metadata: Metadata = { title: "Billing" };

const invoiceTone: Record<Invoice["status"], "success" | "warning" | "danger" | "neutral"> = {
  paid: "success",
  open: "warning",
  overdue: "danger",
  void: "neutral",
};

async function BillingPage() {
  const [{ org }, invoices, { spentCents: spentThisMonth, budgetCents: budget }, { billing, workspace }] = await Promise.all([
    getSession(),
    listInvoices(),
    getBillingSummary(),
    getSettings(),
  ]);

  return (
    <PageContainer>
      <PageHeader title="Billing" crumbs={[{ label: "Billing" }]} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card className="bg-rail p-5 text-white">
              <div className="flex items-center justify-between">
                <p className="text-[13px] text-white/60">Prepaid balance</p>
                <Wallet className="size-4 text-white/60" />
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">{formatCurrency(org.balanceCents)}</p>
              <p className="mt-1 text-xs text-white/50">≈ {Math.round(org.balanceCents / 12).toLocaleString()} blog words at $0.12/word</p>
              <div className="mt-5 flex gap-2">
                <AddFundsDialog />
                {billing.autoTopUp && <span className="inline-flex items-center rounded-md bg-white/10 px-2.5 text-xs text-white/70">Auto top-up on</span>}
              </div>
            </Card>
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-[13px] text-muted-foreground">Spend this month</p>
                <Badge tone="neutral" className="capitalize">
                  {org.plan} plan
                </Badge>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">{formatCurrency(spentThisMonth, { whole: true })}</p>
              <p className="mt-1 text-xs text-muted-foreground">of {formatCurrency(budget, { whole: true })} monthly budget</p>
              <Progress value={Math.min(100, (spentThisMonth / budget) * 100)} tone={spentThisMonth > budget ? "primary" : "dark"} className="mt-5" />
            </Card>
          </div>

          <Card className="overflow-hidden">
            <CardHeader title="Invoices" description="Download receipts for your records." />
            <div className="mt-4">
              <Table>
                <THead>
                  <tr>
                    <Th>Invoice</Th>
                    <Th>Issued</Th>
                    <Th className="hidden sm:table-cell">Due</Th>
                    <Th>Status</Th>
                    <Th className="text-right">Amount</Th>
                    <Th className="w-12">
                      <span className="sr-only">Download</span>
                    </Th>
                  </tr>
                </THead>
                <TBody>
                  {invoices.map((inv) => (
                    <Tr key={inv.id}>
                      <Td>
                        <span className="flex items-center gap-2.5 font-medium">
                          <FileText className="size-4 text-muted-foreground" />
                          {inv.number}
                        </span>
                      </Td>
                      <Td className="text-muted-foreground">{longDate(inv.issuedAt)}</Td>
                      <Td className="hidden text-muted-foreground sm:table-cell">{longDate(inv.dueAt)}</Td>
                      <Td>
                        <Badge tone={invoiceTone[inv.status]} dot className="capitalize">
                          {inv.status}
                        </Badge>
                      </Td>
                      <Td className="text-right font-medium tabular-nums">{formatCurrency(inv.amountCents)}</Td>
                      <Td>
                        <Button asChild variant="ghost" size="icon-sm" aria-label={`Open ${inv.number}`}>
                          <a href={`/api/invoices/${inv.id}`} target="_blank" rel="noopener">
                            <Download />
                          </a>
                        </Button>
                      </Td>
                    </Tr>
                  ))}
                </TBody>
              </Table>
            </div>
          </Card>
        </div>

        <aside className="flex flex-col gap-6">
          <Card className="p-5">
            <h2 className="mb-4 text-lg font-semibold tracking-tight">Billing settings</h2>
            <div className="flex flex-col gap-3">
              <SettingRow icon={<CreditCard />} title="Payment method" description="Demo mode, no card on file" value="Mock" />
              <BillingToggles settings={billing} />
              <SettingRow icon={<Globe />} title="Currency & Language" description="USD, English" value="USD" />
              <SettingRow icon={<Receipt />} title="Billing details" description={`${org.name} · ${workspace.address || "No address on file"}`} value="Edit" href="/settings/workspace" />
            </div>
          </Card>
          <Card>
            <CardBody>
              <p className="text-[13px] font-semibold">Per-word pricing</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                You pay only for words ordered. Rates start at $0.10/word, with rush and expert-writer options available at checkout.
              </p>
            </CardBody>
          </Card>
        </aside>
      </div>
    </PageContainer>
  );
}

export default streamed(BillingPage);
