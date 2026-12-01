import type { Metadata } from "next";
import { BookOpen, Mail, Sparkles } from "lucide-react";
import { SupportDialog } from "@/components/app/support-dialog";
import { PageContainer, PageHeader } from "@/components/app/page";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Help & support" };

const faqs = [
  ["How is pricing calculated?", "You pay per word. Each content type has a base rate; Express (+25%), Rush (+50%) and Expert writers (+35%) are optional. Add-ons are priced per word or per piece. The live total is shown before you order."],
  ["How many revisions are included?", "Two revision rounds are included free within 14 days of delivery. Request one from the order page with specific notes."],
  ["Can I choose or keep the same writer?", "Yes. Once you’ve worked with a writer you like, mention them in your brief and we’ll prioritise them for future orders."],
  ["What if I need to cancel?", "Orders can be cancelled free of charge before a writer is assigned. After that, contact support and we’ll work it out."],
  ["Who owns the content?", "You do. Full rights transfer to you on approval. All content is original and checked for plagiarism."],
];

export default function HelpPage() {
  return (
    <PageContainer>
      <PageHeader title="Help & support" crumbs={[{ label: "Help & support" }]} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <CardHeader title="Frequently asked questions" />
          <div className="flex flex-col gap-2 p-5">
            {faqs.map(([q, a]) => (
              <details key={q} className="group rounded-lg border border-border px-4 py-3 open:bg-muted/40">
                <summary className="flex cursor-pointer list-none items-center justify-between text-[13px] font-semibold">
                  {q}
                  <span className="text-muted-foreground transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </Card>
        <div className="flex flex-col gap-6">
          <Card>
            <CardBody className="flex flex-col gap-3">
              <p className="text-[15px] font-semibold">Talk to us</p>
              <p className="text-[13px] text-muted-foreground">Typical reply time: under 2 hours, Mon–Fri.</p>
              <SupportDialog />
              <Button asChild>
                <a href={`mailto:${site.supportEmail}`}>
                  <Mail /> {site.supportEmail}
                </a>
              </Button>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <BookOpen className="mt-0.5 size-4" />
                <div>
                  <p className="text-[13px] font-semibold">Writing a great brief</p>
                  <p className="text-xs text-muted-foreground">A 5-minute guide to getting perfect first drafts.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 size-4" />
                <div>
                  <p className="text-[13px] font-semibold">What’s new</p>
                  <p className="text-xs text-muted-foreground">Content calendar and brand voice profiles are live.</p>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
