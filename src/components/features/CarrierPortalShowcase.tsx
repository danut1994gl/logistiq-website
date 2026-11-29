import Link from "next/link";
import type { Translations } from "@/lib/i18n/translations";
import type { Locale } from "@/lib/i18n/config";
import { TruckIcon, GateIcon, SteeringWheelIcon, ChartIcon, ArrowRightIcon } from "@/components/icons";
import { featurePath, featureRel } from "@/lib/features";
import { ShowcaseStage } from "./ShowcaseStage";
import { CarrierPortalScene } from "./CarrierPortalScene";
import { FeatureBenefitsSection } from "./FeatureBenefitsSection";
import { FeatureFAQSection } from "./FeatureFAQSection";
import { FeatureCalloutSection, FeatureFlowSection, FeatureSpecSection } from "./sections";

// Carrier Portal (feature 18): a transport company's own account at logistiq.cloud, and what it
// changes for the warehouse that opens bookings to it. Every claim on this page is a fact of
// Logistiq origin/main (2026-11-29); carrier-portal-copy.test.ts pins the risky ones:
//   - a carrier account exists only through a warehouse's invitation (app/api/auth/carrier-register
//     needs the invitation's token); any company with one can book at a warehouse that turned on
//     "Allow Carriers to Make Bookings" (settings bookings.carrier_booking_enabled, searchWarehouses);
//   - every carrier booking comes in as `scheduled` and waits for the warehouse's team;
//   - the carrier side of the Integration API (/v1/carrier) is built, but a carrier cannot reach the
//     key page (apps/dashboard/middleware.ts keeps carriers off /dashboard/api), so no self-serve key;
//   - the portal's Reports page lists reports warehouses file about a carrier, but nothing in the
//     product files one yet (docs/superpowers/specs/2026-11-28-carrier-reports-create-design.md §0),
//     so the page does not present them.
// The carrier's figures are the analytics page's carrier tab (feature 5): linked, not repeated.
// Server Component.
export function CarrierPortalShowcase({ t, locale }: { t: Translations; locale: Locale }) {
  const f = t.f18Page;
  const path = featureRel(locale, 18);
  return (
    <>
      <ShowcaseStage
        title={f.title}
        subtitle={f.subtitle}
        stepLabel={f.stepLabel}
        glowPrefix="cp18-"
        sceneStartsMs={[]}
        aspectClass="aspect-[3/4] sm:aspect-[16/10]"
        minHClass="min-h-[520px] sm:min-h-[460px]"
        headingId="carrier-portal-showcase-title"
      >
        <CarrierPortalScene t={t} locale={locale} />
      </ShowcaseStage>

      <FeatureFlowSection
        idPrefix="cp18"
        title={f.flowTitle}
        subtitle={f.flowSub}
        steps={[
          { title: f.s1t, desc: f.s1d },
          { title: f.s2t, desc: f.s2d },
          { title: f.s3t, desc: f.s3d },
          { title: f.s4t, desc: f.s4d },
          { title: f.s5t, desc: f.s5d },
        ]}
        seo={{ locale, path }}
      />

      <FeatureBenefitsSection
        idPrefix="cp18"
        title={f.benTitle}
        subtitle={f.benSub}
        groups={[
          { icon: TruckIcon, title: f.b1t, items: [f.b1a, f.b1b, f.b1c, f.b1d] },
          { icon: GateIcon, title: f.b2t, items: [f.b2a, f.b2b, f.b2c, f.b2d] },
          { icon: SteeringWheelIcon, title: f.b3t, items: [f.b3a, f.b3b, f.b3c] },
        ]}
      />

      <FeatureSpecSection
        idPrefix="cp18"
        title={f.specTitle}
        subtitle={f.specSub}
        rows={[
          { k: f.k1, v: f.v1 },
          { k: f.k2, v: f.v2 },
          { k: f.k3, v: f.v3 },
          { k: f.k4, v: f.v4 },
          { k: f.k5, v: f.v5 },
          { k: f.k6, v: f.v6 },
          { k: f.k7, v: f.v7 },
          { k: f.k8, v: f.v8 },
          { k: f.k9, v: f.v9 },
        ]}
      />

      {/* the carrier's figures live on the analytics page: one link, no second copy of them */}
      <section aria-labelledby="cp18-analytics-title" className="py-16 lg:py-20 bg-slate-50 dark:bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-5 flex items-start gap-4">
              <span className="shrink-0 w-12 h-12 rounded-xl bg-cyan-100 dark:bg-cyan-900/30 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                <ChartIcon />
              </span>
              <h2 id="cp18-analytics-title" className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white text-balance">
                {f.anTitle}
              </h2>
            </div>
            <div className="lg:col-span-7">
              <p className="text-lg text-slate-600 dark:text-slate-300 leading-relaxed mb-5">{f.anBody}</p>
              <Link
                href={featurePath(locale, 5)}
                className="inline-flex items-center gap-2 font-semibold text-[var(--link)] hover:underline underline-offset-4 [&_svg]:w-4 [&_svg]:h-4"
              >
                {f.anLink}
                <ArrowRightIcon />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <FeatureCalloutSection idPrefix="cp18" title={f.coTitle} body={f.coBody} kind="note" labels={t.features.callout} />

      <FeatureFAQSection
        idPrefix="cp18"
        title={f.faqTitle}
        items={[
          { q: f.q1, a: f.a1 },
          { q: f.q2, a: f.a2 },
          { q: f.q3, a: f.a3 },
          { q: f.q4, a: f.a4 },
          { q: f.q5, a: f.a5 },
          { q: f.q6, a: f.a6 },
        ]}
        locale={locale}
        path={path}
        tinted
      />
    </>
  );
}
