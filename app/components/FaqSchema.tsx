// app/components/FaqSchema.tsx
//
// Dec 1 2026. FAQPage structured data (schema.org) for any page that shows a
// visible FAQ -- calculator guides and University lessons. Google only uses
// FAQ markup that matches questions and answers visible on the page, so
// always render the same items on screen. The content is our own static
// text, never user input, so inlining it as JSON is safe.

export default function FaqSchema({ items }: { items: Array<{ q: string; a: string }> }) {
  if (items.length === 0) return null
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
}
