import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Terms of service" };

export default function TermsPage() {
  return (
    <article>
      <p className="text-xs font-medium uppercase tracking-wider text-warning">Template: review with legal counsel before launch</p>
      <h1 className="mt-2">Terms of service</h1>
      <h2>1. Services</h2>
      <p>{site.name} provides professionally written content ordered through this portal. Each order’s scope (content type, length, turnaround and add-ons) is shown before you place it.</p>
      <h2>2. Pricing & payment</h2>
      <p>Orders are priced per word. The total shown at checkout is the amount charged against your prepaid balance or invoiced to your account.</p>
      <h2>3. Revisions</h2>
      <p>Two revision rounds are included free within 14 days of delivery. Revisions must stay within the original brief.</p>
      <h2>4. Ownership</h2>
      <p>Full rights to delivered content transfer to you on approval. All content is original and checked for plagiarism.</p>
      <h2>5. Cancellation</h2>
      <p>Orders can be cancelled at no charge before a writer is assigned. After that, contact support.</p>
    </article>
  );
}
