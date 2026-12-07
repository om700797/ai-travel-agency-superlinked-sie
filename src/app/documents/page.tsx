import type { Metadata } from "next";
import Link from "next/link";
import { DocumentsClient } from "@/components/DocumentsClient";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = {
  title: "Documents vault",
  description:
    "Keep Aadhaar, PAN, passport, visa, bank details and a live selfie for every traveller in one place and reuse them on every booking.",
};

export default function DocumentsPage() {
  return (
    <>
      <section className="page-head">
        <div className="shell">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <Icon name="chevron" size={14} style={{ transform: "rotate(-90deg)" }} />
            <span>Documents</span>
          </nav>
          <p className="eyebrow" style={{ marginTop: "var(--s-4)" }}>
            Aadhaar · PAN · Passport · Visa · Bank · Selfie
          </p>
          <h1>Documents once, for every trip.</h1>
          <p className="lede">
            Aadhaar for hill permits, PAN for GST invoices, passport and visa for international trips, bank details for refunds. Take the selfie here with the camera and keep one set per traveller.
          </p>
        </div>
      </section>

      <div className="shell">
        <DocumentsClient />
      </div>
    </>
  );
}
