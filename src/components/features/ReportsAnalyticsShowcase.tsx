import type { Translations } from "@/lib/i18n/translations";
import type { Locale } from "@/lib/i18n/config";
import { featureRel } from "@/lib/features";
import { ShowcaseStage } from "./ShowcaseStage";
import { AnalyticsPanel } from "./AnalyticsPanel";
import { AnalyticsAudiencesSection } from "./AnalyticsAudiences";
import { FeatureProblemSection } from "./FeatureProblemSection";
import { FeatureFAQSection } from "./FeatureFAQSection";

// Reports & Analytics (feature 5): what the warehouse, its dispatchers and its carriers each
// see (owner, 2026-11-28). A panel with a role switcher draws each reader's real dashboard cards
// with sample figures; the audiences section says the same in text, per reader, with what it
// decides and the API for the raw data; then the problem and the FAQ. The stage has no fixed
// aspect: the panel is laid out in normal flow, so its text stays legible on a phone.
// Server Component (the panel is the one client leaf).
export function ReportsAnalyticsShowcase({ t, locale }: { t: Translations; locale: Locale }) {
  const f = t.f5Page;
  return (
    <>
      <ShowcaseStage
        title={f.title}
        subtitle={f.subtitle}
        stepLabel={f.stepLabel}
        glowPrefix="an-"
        sceneStartsMs={[]}
        aspectClass=""
        minHClass=""
        headingId="analytics-showcase-title"
      >
        <AnalyticsPanel t={t} />
      </ShowcaseStage>

      <AnalyticsAudiencesSection t={t} />

      <FeatureProblemSection
        idPrefix="ra5"
        eyebrow={f.probEyebrow}
        title={f.probTitle}
        paragraphs={[f.probP1, f.probP2]}
        compare={{
          oldTitle: f.oldTitle,
          newTitle: f.newTitle,
          oldRows: [f.old1, f.old2, f.old3, f.old4],
          newRows: [f.new1, f.new2, f.new3, f.new4],
        }}
        tinted
      />

      <FeatureFAQSection
        idPrefix="ra5"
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
        path={featureRel(locale, 5)}
      />
    </>
  );
}
