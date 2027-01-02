// lib/__tests__/seoIndexing.test.ts
//
// Dec 7 2026. Pins the indexing fixes:
//   - exactly six programmatic pages are offered to Google, each with its own
//     written sections and FAQs, and no broken numbers in the prose;
//   - the other salary/debt pages stay out of the sitemap;
//   - University lessons spread their blog links across posts instead of all
//     pointing at the same two.
//
// Run with: npx tsx lib/__tests__/seoIndexing.test.ts

import { SALARY_AMOUNTS, DEBT_AMOUNTS, getSalaryPageData, getDebtPageData, salarySlug, debtSlug } from "../pseoPages"
import {
  FEATURED_SALARY_AMOUNTS,
  FEATURED_DEBT_AMOUNTS,
  featuredSalaryContent,
  featuredDebtContent,
  isFeaturedSalary,
  isFeaturedDebt,
  type FeaturedContent,
} from "../pseoFeatured"
import { relatedPostsForLesson, COURSE_TO_BLOG_CATEGORY, courseSlugForBlogCategory } from "../relatedContent"
import { UNIVERSITY_COURSES } from "../university"
import sitemap from "../../app/sitemap"
import { getAllPosts } from "../blog"

let passed = 0
let failed = 0
function check(cond: boolean, label: string) {
  if (cond) passed++
  else {
    failed++
    console.error(`FAIL: ${label}`)
  }
}

function allText(c: FeaturedContent): string {
  return [
    ...c.sections.flatMap((s) => [s.heading, ...s.paragraphs]),
    ...c.faqs.flatMap((f) => [f.q, f.a]),
  ].join("\n")
}

// 1. Exactly six featured pages, all real amounts.
check(FEATURED_SALARY_AMOUNTS.length === 7 && FEATURED_DEBT_AMOUNTS.length === 3, "ten featured pages (Jan 2 2027: +$70k, $80k, $120k, $140k)")
check(FEATURED_SALARY_AMOUNTS.every((a) => SALARY_AMOUNTS.includes(a)), "featured salaries exist")
check(FEATURED_DEBT_AMOUNTS.every((a) => DEBT_AMOUNTS.includes(a)), "featured debts exist")

// 2. Every featured page has content; no non-featured page does.
const contents: Array<{ key: string; c: FeaturedContent }> = []
for (const a of SALARY_AMOUNTS) {
  const c = featuredSalaryContent(getSalaryPageData(a)!)
  check(isFeaturedSalary(a) === (c !== null), `salary ${a}: content only when featured`)
  if (c) contents.push({ key: `salary-${a}`, c })
}
for (const a of DEBT_AMOUNTS) {
  const c = featuredDebtContent(getDebtPageData(a)!)
  check(isFeaturedDebt(a) === (c !== null), `debt ${a}: content only when featured`)
  if (c) contents.push({ key: `debt-${a}`, c })
}
check(contents.length === 10, "ten content blocks")

// 3. Prose is well formed: sections and FAQs present, no broken values, ASCII.
for (const { key, c } of contents) {
  const t = allText(c)
  check(c.sections.length >= 3, `${key}: at least 3 sections`)
  check(c.faqs.length >= 2, `${key}: at least 2 FAQs`)
  check(!/undefined|NaN|Infinity|\$-/.test(t), `${key}: no broken values`)
  check(/^[\x09\x0a\x20-\x7e]*$/.test(t), `${key}: plain ASCII`)
  check(t.split(/\s+/).length >= 330, `${key}: at least 330 words of its own (got ${t.split(/\s+/).length})`)
}

// 4. The pages are actually different from each other: no two share a
// section heading or an FAQ question, and their prose barely overlaps once
// the numbers are stripped (the old pages were 90-100% identical).
{
  const headings = contents.flatMap(({ c }) => c.sections.map((s) => s.heading))
  check(new Set(headings).size === headings.length, "no shared section headings")
  const qs = contents.flatMap(({ c }) => c.faqs.map((f) => f.q.replace(/\$[\d,]+/g, "#")))
  check(new Set(qs).size === qs.length, "no shared FAQ questions")
  const shingles = (t: string) => {
    const w = t.toLowerCase().replace(/[\d,$.%]+/g, "#").split(/\s+/)
    const set = new Set<string>()
    for (let i = 0; i + 5 <= w.length; i++) set.add(w.slice(i, i + 5).join(" "))
    return set
  }
  for (let i = 0; i < contents.length; i++)
    for (let j = i + 1; j < contents.length; j++) {
      const A = shingles(allText(contents[i].c))
      const B = shingles(allText(contents[j].c))
      let inter = 0
      for (const x of A) if (B.has(x)) inter++
      const jac = inter / (A.size + B.size - inter)
      check(jac < 0.1, `${contents[i].key} vs ${contents[j].key}: overlap ${jac.toFixed(2)} < 0.10`)
    }
}

// 5. Sitemap: the six featured pages are in, the other 17 are out.
{
  const urls = new Set(sitemap().map((e) => e.url.replace("https://paycheckplanner.ai", "")))
  for (const a of SALARY_AMOUNTS) check(urls.has(`/${salarySlug(a)}`) === isFeaturedSalary(a), `sitemap salary ${a}`)
  for (const a of DEBT_AMOUNTS) check(urls.has(`/${debtSlug(a)}`) === isFeaturedDebt(a), `sitemap debt ${a}`)
  check(!urls.has("/login") && !urls.has("/signup"), "auth pages not in sitemap")
}

// 6. Lesson -> blog links: every course maps to a category and back, and a
// course's lessons link to more than two distinct posts when it has them.
for (const course of UNIVERSITY_COURSES) {
  const cat = COURSE_TO_BLOG_CATEGORY[course.slug]
  check(!!cat, `course ${course.slug} has a blog category`)
  if (cat) check(courseSlugForBlogCategory(cat) === course.slug, `category ${cat} maps back`)
  const linked = new Set<string>()
  course.lessons.forEach((_, i) => relatedPostsForLesson(course.slug, i).forEach((p) => linked.add(p.slug)))
  for (const s of linked) check(!s.startsWith("whats-new-"), `${course.slug}: no announcement posts`)
  // Spread across every live post on the subject (some topics have only
  // one or two published so far -- more are queued in lib/blog.ts).
  const live = cat ? getAllPosts().filter((p) => p.category === cat && !p.slug.startsWith("whats-new-")).length : 0
  check(linked.size === live, `${course.slug}: links reach all ${live} live posts (got ${linked.size})`)
}

console.log(`seoIndexing: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
