import { translations } from "@/lib/i18n/translations";
import { SITE_URL } from "@/lib/seo/metadata";
import { featurePath } from "@/lib/features";
import { company } from "@/lib/company";

// /llms-full.txt — the full plain-text corpus for LLM ingestion (description +
// complete FAQ Q&A). English by convention.
export const dynamic = "force-static";

export function GET() {
  const t = translations.en;
  const faq = t.faq as unknown as Record<string, string>;

  const lines: string[] = [
    "# Logistiq — full reference",
    "",
    `> ${t.seo.description}`,
    "",
    "## About",
    "Logistiq is a multi-tenant logistics management platform for warehouse check-in",
    "operations. Truck drivers check in digitally via QR codes; warehouse managers get",
    "real-time dock/ramp management, driver communication, early check-in & scheduling,",
    "automatic location detection, analytics & reports, API integrations, and support for",
    "12 languages. The manager dashboard is at logistiq.cloud and the public driver",
    `check-in experience is at qrgo.ro. Operated by ${company.legalName} (Romania).`,
    "",
    "## Pages",
    `- Home: ${SITE_URL}/en`,
    `- Contact (request a quote or a demo): ${SITE_URL}/en/contact`,
    `- Carrier Portal (transport companies book free slots; every booking waits for the warehouse): ${SITE_URL}${featurePath("en", 18)}`,
    `- Privacy Policy: ${SITE_URL}/en/privacy`,
    `- Terms & Conditions: ${SITE_URL}/en/terms`,
    `- Cookie Policy: ${SITE_URL}/en/cookies`,
    "",
    // No prices, anywhere on the site (owner, 2026-11-08).
    "## Pricing",
    "There is no public price list: the price is set by a quote or contract for each customer.",
    "Plans are sized by the number of warehouses: Professional (one warehouse) and Enterprise",
    `(up to 5, 10 or 25 warehouses). Request a quote: ${SITE_URL}/en/contact`,
    "",
    "## Frequently asked questions",
    "",
  ];

  for (let i = 1; i <= 20; i++) {
    const q = faq[`q${i}`];
    const a = faq[`a${i}`];
    if (q && a) {
      lines.push(`### ${q}`);
      lines.push(a);
      lines.push("");
    }
  }

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
