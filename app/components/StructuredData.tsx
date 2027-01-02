// Server component (no "use client") so this renders straight into the
// initial HTML for crawlers -- no JS execution required to see it.
export default function StructuredData() {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://paycheckplanner.ai/#organization",
        name: "Paycheck Planner",
        legalName: "DiBeasi Global Investments LLC",
        url: "https://paycheckplanner.ai",
        logo: "https://paycheckplanner.ai/logo.png",
        alternateName: ["Paycheck Planner app", "PaycheckPlanner"],
        // Jan 2 2027: every official profile, so Google can connect the
        // brand name (a common phrase) to this site and its apps.
        sameAs: [
          "https://play.google.com/store/apps/details?id=com.dibeasi.paycheckplanner",
          "https://apps.apple.com/app/id6802859732",
          "https://www.linkedin.com/company/paycheck-planner/",
          "https://www.youtube.com/@thedailyyield-io",
          "https://x.com/PaycheckPlanner",
        ],
      },
      {
        "@type": "WebSite",
        "@id": "https://paycheckplanner.ai/#website",
        url: "https://paycheckplanner.ai",
        name: "Paycheck Planner",
        publisher: { "@id": "https://paycheckplanner.ai/#organization" },
      },
      {
        "@type": "SoftwareApplication",
        "@id": "https://paycheckplanner.ai/#app",
        name: "Paycheck Planner",
        alternateName: "Paycheck Planner app",
        applicationCategory: "FinanceApplication",
        operatingSystem: "Web, iOS, Android",
        url: "https://paycheckplanner.ai",
        description:
          "Plan every paycheck: map bills to each payday, see what is safe to spend, and get a real debt-free date. Free to start on the web, iPhone and Android.",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
          description: "Free plan with no card required",
        },
        publisher: { "@id": "https://paycheckplanner.ai/#organization" },
      },
    ],
  }

  return (
    <script
      type="application/ld+json"
      // Structured data must be inline JSON, not user input -- safe from XSS.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  )
}
