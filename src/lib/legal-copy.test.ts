import { describe, it, expect } from "vitest";
import { translations } from "@/lib/i18n/translations";
import { locales } from "@/lib/i18n/config";
import { renderPage } from "@/lib/testing/render-page";
import PrivacyPage from "@/app/[locale]/privacy/page";

// The terms, the privacy policy and the cookie policy print legal.updatedOn under their
// title. They changed on 5 December 2026 (the Polish privacy policy, terms and cookie policy address the reader
// with the formal Państwo, with no form that shows the reader's gender); before, on 4 December 2026 (the privacy policy's drivers' check-in data names the driver's nationality,
// asked only where the warehouse switched it on, the truck's Euro norm and the countries of the plates and of the transport
// company); before, on 2 December 2026 (the privacy policy's section 7 says what the platform deletes by itself,
// daily since Logistiq's migrations 402 and 403, and check-in data no longer reads "or per contractual terms"); before,
// on 30 November 2026 (the cookie policy's session row says 30 days from the last use, the
// numbered parts are open-ended, and jsDelivr is gone); before, on 29 November 2026 (the terms' Article 8 says early check-in is a declared
// arrival time the warehouse turns on, not arrival scheduling); before, on 26 and 27 November 2026, pushed on the 27th (round 8: the identity from company.ts, no cookie
// on a visit and no banner, the cookie policy site by site, the controller and processor
// roles, no availability figure, accounts, retention and termination as the product does
// them); before, on 24 November 2026, and until then they said "Last updated: 26 January
// 2026". The date is written as each language writes it.
const UPDATED_ON: Record<string, string> = {
  ro: "5 decembrie 2026",
  en: "5 December 2026",
  de: "5. Dezember 2026",
  pl: "5 grudnia 2026",
  hu: "2026. december 5.",
  bg: "5 декември 2026 г.",
  fr: "5 décembre 2026",
  nl: "5 december 2026",
};

describe("legal pages", () => {
  it("know the update date in every language", () => {
    expect(Object.keys(UPDATED_ON).sort()).toEqual(Object.keys(translations).sort());
  });

  it("say they were last updated on 5 December 2026", () => {
    for (const [locale, copy] of Object.entries(translations)) {
      expect(copy.legal.updatedOn, locale).toBe(UPDATED_ON[locale]);
    }
  });
});

// The privacy policy's section 7. Since Logistiq's migrations 402 and 403 (applied 2026-11-28/29, daily jobs at 03:25
// and 03:55 UTC, plus the attachments route at 05:15 UTC) the platform deletes check-ins, bookings and their records
// after 2 years, attachments after 1 year and IP and browser data after 6 months, whatever a contract says. Until
// 2026-12-02 the check-in row read "2 years or per contractual terms" and the note listed only the trash, device logs
// and API request logs.
describe("privacy policy, section 7", () => {
  it("states the retention the platform applies by itself", () => {
    for (const [locale, copy] of Object.entries(translations)) {
      const r = copy.privacy.retention;
      const periods = r.periods.map((p) => p.duration).join(" | ");
      expect(periods.match(/contract|vertrag|umow|szerződés|договор/i)?.[0], locale).toBeUndefined();
      for (const n of ["2", "1", "6", "30", "7", "90"]) expect(r.note, `${locale}: ${n}`).toMatch(new RegExp(`(^|\\D)${n}(\\D|$)`));
    }
  });
});

// No page of logistiq.ro, logistiq.cloud or qrgo.ro loads Google Analytics or Vercel's
// analytics: none of the three apps depends on @vercel/analytics or
// @vercel/speed-insights, and none loads gtag or googletagmanager (checked in this
// repository and in Logistiq's apps/dashboard, apps/driver and packages on 2026-11-24).
// Until then the cookie policy listed analytics cookies (_ga, _gid) and Google Analytics
// among the third parties, and gave Vercel the purpose "Hosting and analytics", in every
// language.
describe("cookie policy", () => {
  it("lists no analytics cookie and no analytics service", () => {
    for (const [locale, copy] of Object.entries(translations)) {
      expect(Object.keys(copy.cookies.cookiesWeUse).sort(), locale).toEqual(["intro", "kinds", "sites", "storage", "title"]);
      const text = JSON.stringify(copy.cookies);
      expect(text.match(/Google Analytics|"_ga"|"_gid"/)?.[0], locale).toBeUndefined();
      const vercel = copy.cookies.thirdParty.services.find((s) => s.name === "Vercel");
      expect(vercel?.purpose.match(/analy|anali[tz]|анализ|audience/i)?.[0], locale).toBeUndefined();
    }
  });
});

// The terms' article 14, termination by the Client. In French, "dans les conditions qu'il
// prévoit" (until 2026-11-24) could be read as the conditions the Client sets, and "prévues
// par celui-ci" (the same day) still left "celui-ci" to point back; the conditions are the
// contract's, as the other languages say ("as set out in it").
describe("terms, article 14", () => {
  it("in French, the Client terminates under the conditions the contract sets", () => {
    expect(translations.fr.terms.article14.byClient.content).toBe(
      "Le Client peut résilier le contrat dans les conditions prévues au contrat.",
    );
  });
});

// Privacy policy §5, the partners that process data for the platform. Until 2026-11-24 it
// named only Supabase, SmartBill and Vercel. Each one added since is in Logistiq's code
// (origin/main, read on 2026-11-24): Firebase Cloud Messaging sends the driver app's push
// (supabase/functions/send-driver-notification/fcm.ts, ADR-031); LiveKit carries the voice
// calls from a QRGo Self tablet to the operators (apps/dashboard/lib/calls/livekit-token.ts,
// microphone only); WhatsApp messages go through a WAHA instance to drivers and to the
// warehouse's staff contacts (apps/dashboard/lib/waha.ts, lib/staff-notifications.ts); SMS to
// drivers go through each warehouse's own Twilio or Vonage account (lib/sms/providers), and
// the platform's own Twilio account sends the verification codes of phone verification and
// SMS two-step sign-in (lib/twilio.ts, app/api/account/phone/send, lib/sms-2fa.ts); mail
// goes through an e-mail hosting provider (SMTP_HOST in lib/smtp.ts, the driver web's
// delete-data route and this site's contact form), named as a category until the owner gives
// the company's legal name; Google reCAPTCHA is described below. Upstash Redis is not
// listed: the code uses it only when its keys are set, and Logistiq's documentation records
// that production has none (documentation/changelog/integration-api.md, 2026-11-19).
const PROCESSORS = [
  "Supabase",
  "SmartBill",
  "Vercel",
  "Firebase Cloud Messaging (Google)",
  "LiveKit",
  "WhatsApp (WAHA)",
  "Twilio / Vonage",
  "<e-mail hosting provider>",
  "Google reCAPTCHA",
  // Since 2026-11-26 (Logistiq origin/main 692b030b8): Cloudflare carries qrgo.ro and
  // logistiq.be (live: server: cloudflare), limits qrgo.ro's bursts of requests and runs
  // Turnstile on its booking search (documentation/devops/qrgo-rate-limit-and-turnstile.md,
  // apps/driver/components/TurnstileWidget.tsx); Google Maps draws the geofence editor
  // (apps/dashboard/components/settings/GeofenceConfigModal.tsx). jsDelivr served the chat
  // emoji picker's pictures (emoji-picker-react's default picture set) until 2026-11-27, when
  // Logistiq's bundle 4 R1 (D9) gave every picker emojiStyle native, the device's own emojis;
  // it left this list and the cookie policy's on 2026-11-30.
  "Cloudflare",
  "Google Maps",
];

// The e-mail hosting provider, as each language names the category.
const MAIL_PROVIDER: Record<string, string> = {
  ro: "Furnizorul nostru de găzduire e-mail",
  en: "Our e-mail hosting provider",
  de: "Unser E-Mail-Hosting-Anbieter",
  pl: "Nasz dostawca hostingu poczty e-mail",
  hu: "E-mail-tárhelyszolgáltatónk",
  bg: "Нашият доставчик на имейл хостинг",
  fr: "Notre hébergeur de messagerie",
  nl: "Onze e-mailhostingprovider",
};

describe("privacy policy, section 5", () => {
  it("names every processor the platform uses, each with a purpose", () => {
    expect(Object.keys(MAIL_PROVIDER).sort()).toEqual(Object.keys(translations).sort());
    for (const [locale, copy] of Object.entries(translations)) {
      const partners = copy.privacy.thirdParties.partners;
      const want = PROCESSORS.map((name) => (name === "<e-mail hosting provider>" ? MAIL_PROVIDER[locale] : name));
      expect(partners.map((p) => p.name), locale).toEqual(want);
      for (const p of partners) expect(p.purpose.trim(), `${locale} ${p.name}`).not.toBe("");
    }
  });

  // Until 2026-11-24 (the same day's earlier version) the mail server was named by the host
  // the code defaults to; the policy names the category, and the owner will give the name.
  it("names the mail server by its category, not by a host name", () => {
    for (const [locale, copy] of Object.entries(translations)) {
      expect(JSON.stringify(copy.privacy).match(/cloud342|c-f\.ro/)?.[0], locale).toBeUndefined();
    }
  });

  it("says Twilio also sends logistiq.cloud's verification codes, and WhatsApp reaches staff contacts", () => {
    const en = translations.en.privacy.thirdParties.partners;
    expect(en.find((p) => p.name === "Twilio / Vonage")?.purpose).toMatch(/Twilio also sends logistiq\.cloud's verification codes/);
    expect(en.find((p) => p.name === "WhatsApp (WAHA)")?.purpose).toMatch(/to drivers and to the warehouse's staff contacts/);
    for (const [locale, copy] of Object.entries(translations)) {
      const twilio = copy.privacy.thirdParties.partners.find((p) => p.name === "Twilio / Vonage");
      expect(twilio?.purpose, locale).toMatch(/Twilio.*logistiq\.cloud/);
    }
  });
});

// Google reCAPTCHA guards logistiq.cloud's sign-in and password-reset forms and the carrier
// registration (Logistiq apps/dashboard/components/landing/LoginCard.tsx,
// app/carrier-register/page.tsx, components/ui/ReCaptcha.tsx, lib/recaptcha.ts); its script
// is Google's and may set cookies. The self-registration wizard has it too, but /signup
// redirects to logistiq.ro/contact while self-serve and card payments are off (ADR-057).
// Until 2026-11-24 neither legal list named it.
describe("Google reCAPTCHA", () => {
  it("is named by the privacy policy and by the cookie policy, with Google's privacy policy", () => {
    for (const [locale, copy] of Object.entries(translations)) {
      const partner = copy.privacy.thirdParties.partners.find((p) => p.name === "Google reCAPTCHA");
      const service = copy.cookies.thirdParty.services.find((s) => s.name === "Google reCAPTCHA");
      expect(partner?.purpose, locale).toMatch(/logistiq\.cloud/);
      expect(service?.purpose, locale).toBe(partner?.purpose);
      expect(service?.url, locale).toBe("policies.google.com/privacy");
    }
  });
});

// logistiq.cloud's session is one Supabase cookie, sb-<project-ref>-auth-token, split into
// .0, .1… when large and removed at sign-out (@supabase/ssr 0.1.0, through Logistiq's
// packages/shared lib/supabase/client.ts and server.ts and apps/dashboard/middleware.ts, whose
// cookie writers cap its lifetime at 30 days since 2026-11-27; the project is bhpiugfpkqwxcqbolisb). Until 2026-11-24 the policy named sb-access-token
// (1 hour) and sb-refresh-token (7 days), which nothing sets. The whole list, site by site,
// is pinned in cookie-policy.test.tsx.
describe("cookie policy, the session cookie", () => {
  it("names the session cookie logistiq.cloud sets, and not the two it never set", () => {
    for (const [locale, copy] of Object.entries(translations)) {
      const cloud = copy.cookies.cookiesWeUse.sites.find((s) => s.site === "logistiq.cloud");
      expect(cloud?.cookies[0].name, locale).toBe("sb-bhpiugfpkqwxcqbolisb-auth-token");
      expect(JSON.stringify(copy).match(/sb-access-token|sb-refresh-token/)?.[0], locale).toBeUndefined();
    }
  });

  // @supabase/ssr 0.1.0 writes the session as one cookie up to 3,180 URI-encoded characters and
  // otherwise as sb-…-auth-token.0, .1, .2 and so on, as many as it needs (dist/index.js,
  // createChunks). Until 2026-11-30 the row said "(.0, .1)", as if there were at most two. The
  // PKCE cookie sb-…-auth-token-code-verifier is written only by signUp, signInWithOtp,
  // signInWithSSO, signInWithOAuth, resetPasswordForEmail or an e-mail change through
  // updateUser on a session client, and no Logistiq flow calls them (links come from
  // auth.admin.generateLink, impersonation uses verifyOtp), so the policy does not name it.
  // qrgo.ro is anonymous and sets no sb- cookie (SITES in cookie-policy.test.tsx).
  it("names the session cookie's numbered parts, open-ended, and no code-verifier cookie", () => {
    for (const [locale, copy] of Object.entries(translations)) {
      const sites = copy.cookies.cookiesWeUse.sites;
      const session = sites.find((s) => s.site === "logistiq.cloud")?.cookies[0];
      expect(session?.purpose, locale).toContain("(.0, .1, …)");
      expect(JSON.stringify(copy).includes("code-verifier"), locale).toBe(false);
      const others = sites.filter((s) => s.site !== "logistiq.cloud").flatMap((s) => s.cookies.map((c) => c.name));
      expect(others.filter((name) => name.startsWith("sb-")), locale).toEqual([]);
    }
  });
});

// Privacy policy §10 says what the cookie policy says (2026-11-26, F3): cookies that are
// strictly necessary or store a choice, none on a visit to logistiq.ro, a few third parties'
// own; and it links to the cookie policy. Until then it spoke of "essential cookies" alone.
describe("privacy policy, section 10", () => {
  it.each(locales)("%s agrees with the cookie policy and links to it", async (locale) => {
    const copy = translations[locale];
    expect(copy.privacy.cookies.content).toContain("logistiq.ro");
    const html = await renderPage(PrivacyPage, locale);
    expect(html).toContain(`href="/${locale}/cookies"`);
  });
});

// Each new partner says where it works, and the cookie policy's §4 says the same of Maps
// (2026-11-26). Vercel's purpose names the contact form's bot check (BotID).
describe("privacy policy, section 5, the partners added on 2026-11-26", () => {
  it.each(locales)("%s says where each one works", (locale) => {
    const copy = translations[locale];
    const purpose = (name: string) => copy.privacy.thirdParties.partners.find((p) => p.name === name)?.purpose ?? "";
    const service = (name: string) => copy.cookies.thirdParty.services.find((s) => s.name === name)?.purpose;
    expect(purpose("Vercel")).toContain("BotID");
    for (const want of ["Turnstile", "qrgo.ro", "logistiq.be"]) expect(purpose("Cloudflare")).toContain(want);
    expect(purpose("Google Maps")).toContain("logistiq.cloud");
    expect(service("Google Maps")).toBe(purpose("Google Maps"));
  });
});

// No page of logistiq.cloud or qrgo.ro loads anything from jsDelivr since 2026-11-27: the three
// emoji pickers (Logistiq apps/dashboard components/checkins/chat/ChatInput.tsx and
// bookings/chat/BookingChatInput.tsx, apps/driver components/chat/ChatInput.tsx) say
// emojiStyle native, and emoji-picker-react 4.16.1 builds a jsDelivr URL only for the picture
// styles. Re-check with git grep -i jsdelivr in apps and packages before naming it again.
describe("jsDelivr", () => {
  it.each(locales)("%s names it nowhere", (locale) => {
    expect(JSON.stringify(translations[locale]).match(/jsdelivr/i)?.[0]).toBeUndefined();
  });
});
