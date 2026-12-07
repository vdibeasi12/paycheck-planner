// lib/relatedContent.ts
//
// Dec 7 2026. Cross-links between Paycheck Planner University and the blog.
// Crawling the sitemap showed blog posts had only 2-5 internal links pointing
// at them, and nothing connected the 30 lessons to the posts on the same
// subject -- two of the signals Google uses to decide a page is worth
// indexing. The six University courses line up one-to-one with the six blog
// categories, so each lesson can point at posts on its topic and each post
// can point back at the matching course.
//
// Posts are spread across a course's lessons (rotating by lesson position)
// instead of every lesson linking the same newest two, so each post picks up
// links from several lessons.

import { getAllPosts, type BlogCategory, type BlogPost } from "./blog"

export const COURSE_TO_BLOG_CATEGORY: Record<string, BlogCategory> = {
  budgeting: "Budgeting",
  paychecks: "Paychecks",
  debt: "Debt",
  saving: "Saving",
  credit: "Credit",
  "financial-freedom": "Financial Freedom",
}

// Product announcements are not topical reading for a lesson.
const NOT_TOPICAL = (p: BlogPost) => !p.slug.startsWith("whats-new-")

export function relatedPostsForLesson(courseSlug: string, lessonIndex: number, count = 2): BlogPost[] {
  const category = COURSE_TO_BLOG_CATEGORY[courseSlug]
  if (!category) return []
  // Oldest first, so the rotation is stable as new posts are added at the end.
  const posts = getAllPosts()
    .filter((p) => p.category === category && NOT_TOPICAL(p))
    .reverse()
  if (posts.length <= count) return posts
  const start = (Math.max(0, lessonIndex) * count) % posts.length
  const out: BlogPost[] = []
  for (let i = 0; i < count; i++) out.push(posts[(start + i) % posts.length])
  return out
}

export function courseSlugForBlogCategory(category: BlogCategory): string | null {
  const hit = Object.entries(COURSE_TO_BLOG_CATEGORY).find(([, c]) => c === category)
  return hit ? hit[0] : null
}
