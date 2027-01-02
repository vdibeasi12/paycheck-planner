import type { MetadataRoute } from "next"
import { getAllPosts } from "@/lib/blog"
import { CALCULATORS } from "@/lib/calculators"
import { UNIVERSITY_COURSES } from "@/lib/university"
import { salarySlug, debtSlug } from "@/lib/pseoPages"
import { FEATURED_SALARY_AMOUNTS, FEATURED_DEBT_AMOUNTS } from "@/lib/pseoFeatured"
import { COMPARISONS } from "@/lib/comparisons"

// Only genuinely public, indexable marketing pages belong here. Anything
// behind auth (see middleware.ts's PROTECTED list) or purely functional
// (auth flows, diagnostics) is deliberately left out -- a sitemap should
// point crawlers at content worth ranking, not just "everything reachable."
export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://paycheckplanner.ai"
  // Fixed date, not new Date(): a lastmod that changes on every deploy is one
  // Google learns to ignore. Bump this when public page content changes.
  const now = new Date("2027-01-01T00:00:00Z")

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${base}/features`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/how-it-works`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/pricing`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/whats-new`, lastModified: new Date("2026-11-30T00:00:00Z"), changeFrequency: "weekly", priority: 0.5 },
    { url: `${base}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/money-score`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/calculators`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/budget-by-salary`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/debt-payoff-plans`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/challenge`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/compare`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    {
      url: `${base}/best-budgeting-apps-paycheck-to-paycheck`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    { url: `${base}/worksheet`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/university`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/support`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/disclaimer`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/security`, lastModified: now, changeFrequency: "yearly", priority: 0.5 },
  ]

  // Every blog post is picked up automatically -- add a post to lib/blog.ts
  // and it appears here on the next build, no manual sitemap edit needed.
  const blogPages: MetadataRoute.Sitemap = getAllPosts().map((post) => ({
    url: `${base}/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt ?? post.publishedAt),
    changeFrequency: "monthly",
    priority: 0.6,
  }))

  // Same pattern for the free calculators -- add one to lib/calculators.ts
  // and it's indexable here automatically.
  const calculatorPages: MetadataRoute.Sitemap = CALCULATORS.map((calc) => ({
    url: `${base}/calculators/${calc.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.6,
  }))

  // University course pages, plus one entry per lesson for launched courses
  // (comingSoon courses have no lessons yet). Add a course/lesson to
  // lib/university.ts and it's indexable here automatically.
  const universityCoursePages: MetadataRoute.Sitemap = UNIVERSITY_COURSES.map((course) => ({
    url: `${base}/university/${course.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: course.comingSoon ? 0.4 : 0.6,
  }))

  const universityLessonPages: MetadataRoute.Sitemap = UNIVERSITY_COURSES.flatMap((course) =>
    course.lessons.map((lesson) => ({
      url: `${base}/university/${course.slug}/${lesson.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    }))
  )

  // Programmatic budget/debt-payoff pages (Task #24). Dec 7 2026: only the
  // six featured amounts (lib/pseoFeatured.ts) are offered to Google; the
  // other amounts are noindex and deliberately left out of the sitemap.
  const salaryPseoPages: MetadataRoute.Sitemap = FEATURED_SALARY_AMOUNTS.map((amount) => ({
    url: `${base}/${salarySlug(amount)}`,
    lastModified: now,
    changeFrequency: "yearly",
    priority: 0.6,
  }))

  const debtPseoPages: MetadataRoute.Sitemap = FEATURED_DEBT_AMOUNTS.map((amount) => ({
    url: `${base}/${debtSlug(amount)}`,
    lastModified: now,
    changeFrequency: "yearly",
    priority: 0.6,
  }))

  // Comparison pages (Aug 2026 growth-plan engine #3). Add an entry to
  // lib/comparisons.ts and it's indexable here automatically.
  const comparisonPages: MetadataRoute.Sitemap = COMPARISONS.map((c) => ({
    url: `${base}/compare/${c.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.6,
  }))

  return [
    ...staticPages,
    ...blogPages,
    ...calculatorPages,
    ...universityCoursePages,
    ...universityLessonPages,
    ...salaryPseoPages,
    ...debtPseoPages,
    ...comparisonPages,
  ]
}
