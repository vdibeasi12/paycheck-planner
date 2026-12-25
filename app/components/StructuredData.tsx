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
        sameAs: ["https://play.google.com/store/apps/details?id=com.dibeasi.paycheckplanner"],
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
        name: "Paycheck Planner",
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
