import Link from "next/link";
import type { Metadata } from "next";
import { Download, Library } from "lucide-react";
import { DeliverableActions } from "@/components/app/order-interactions";
import { EmptyState, PageContainer, PageHeader } from "@/components/app/page";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ContentTypeIcon, StatusBadge, longDate } from "@/components/app/order-bits";
import { listDeliveredContent } from "@/lib/data";
import { contentType } from "@/lib/catalog";
import { formatNumber } from "@/lib/utils";
import { streamed } from "@/components/app/streamed";

export const metadata: Metadata = { title: "Content library" };

async function ContentPage() {
  const items = await listDeliveredContent();
  const totalWords = items.reduce((s, i) => s + i.wordCount, 0);

  return (
    <PageContainer>
      <PageHeader
        title="Content library"
        crumbs={[{ label: "Content library" }]}
        description={`${items.length} delivered pieces · ${formatNumber(totalWords)} words`}
        actions={
          items.length > 0 && (
            <Button asChild>
              <a href="/api/content/export" download>
                <Download /> Export all
              </a>
            </Button>
          )
        }
      />
      {items.length === 0 ? (
        <Card>
          <EmptyState icon={<Library />} title="No content yet" description="Delivered pieces will appear here, ready to download." />
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((d) => (
            <li key={d.id}>
              <Card className="flex h-full flex-col p-5 transition hover:border-border-strong">
                <div className="flex items-start justify-between gap-3">
                  <ContentTypeIcon type={d.order.contentType} />
                  <StatusBadge status={d.order.status} />
                </div>
                <Link href={`/orders/${d.orderId}`} className="mt-4 line-clamp-2 text-[15px] font-semibold leading-snug tracking-tight hover:underline">
                  {d.title}
                </Link>
                <p className="mt-1 text-xs text-muted-foreground">
                  {contentType(d.order.contentType).label} · {formatNumber(d.wordCount)} words · v{d.version}
                </p>
                <p className="mt-3 line-clamp-3 flex-1 text-[13px] leading-relaxed text-muted-foreground">{d.excerpt}</p>
                <div className="mt-5 flex items-center gap-1 border-t border-border pt-4">
                  <span className="mr-auto text-xs text-subtle-foreground">{longDate(d.deliveredAt)}</span>
                  <DeliverableActions id={d.id} title={d.title} body={d.body} />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}

export default streamed(ContentPage);
