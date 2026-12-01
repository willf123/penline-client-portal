import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <article>
      <p className="text-xs font-medium uppercase tracking-wider text-warning">Template: review with legal counsel before launch</p>
      <h1 className="mt-2">Privacy policy</h1>
      <h2>What we collect</h2>
      <ul>
        <li>Account details: name, email, company and role.</li>
        <li>Order content: briefs, messages, files and delivered work.</li>
        <li>Billing records: invoices and balance history.</li>
      </ul>
      <h2>How we use it</h2>
      <p>Only to deliver and support the services you order. We never sell your data. Writers see only the briefs and files for orders assigned to them.</p>
      <h2>Storage & security</h2>
      <p>Data is stored with our infrastructure provider (Supabase) with row-level access controls and encryption in transit and at rest.</p>
      <h2>Your rights</h2>
      <p>You can export or delete your data at any time. Contact {site.supportEmail}.</p>
    </article>
  );
}
