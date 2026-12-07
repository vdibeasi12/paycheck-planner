import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import LessonComplete from "./lesson-client"
import { getCourse, getLesson, getRelatedCalculatorSlug, UNIVERSITY_COURSES } from "@/lib/university"
import { relatedPostsForLesson } from "@/lib/relatedContent"
import { getCalculatorMeta } from "@/lib/calculators"
import { getLessonExtra } from "@/lib/lessonExtras"
import FaqSchema from "@/app/components/FaqSchema"

export function generateStaticParams() {
  return UNIVERSITY_COURSES.flatMap((c) => c.lessons.map((l) => ({ course: c.slug, lesson: l.slug })))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ course: string; lesson: string }>
}): Promise<Metadata> {
  const { course: courseSlug, lesson: lessonSlug } = await params
  const found = getLesson(courseSlug, lessonSlug)
  if (!found) return {}
  return {
    title: `${found.lesson.title} -- Paycheck Planner University`,
    description: found.lesson.summary,
    alternates: {
      canonical: `/university/${courseSlug}/${lessonSlug}`,
    },
  }
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ course: string; lesson: string }>
}) {
  const { course: courseSlug, lesson: lessonSlug } = await params
  const found = getLesson(courseSlug, lessonSlug)
  if (!found) notFound()
  const { course, lesson } = found

  const idx = course.lessons.findIndex((l) => l.slug === lesson.slug)
  const prev = idx > 0 ? course.lessons[idx - 1] : undefined
  const next = idx < course.lessons.length - 1 ? course.lessons[idx + 1] : undefined

  const relatedCalcSlug = getRelatedCalculatorSlug(course.slug, lesson.slug)
  const relatedCalc = relatedCalcSlug ? getCalculatorMeta(relatedCalcSlug) : undefined
  // Dec 7 2026: blog posts on the same subject (lib/relatedContent.ts).
  const relatedPosts = relatedPostsForLesson(course.slug, idx)
  const extra = getLessonExtra(course.slug, lesson.slug)

  return (
    <div className="min-h-screen bg-[#020617] py-12 text-white">
      <div className="mx-auto max-w-2xl px-6">
        <Link
          href={`/university/${course.slug}`}
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-gray-400 hover:text-white"
        >
          <ArrowLeft size={16} /> {course.title}
        </Link>

        <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-emerald-400">
          Lesson {idx + 1} of {course.lessons.length}
        </p>
        <h1 className="mb-4 text-3xl font-bold">{lesson.title}</h1>
        <p className="mb-8 whitespace-pre-line leading-relaxed text-gray-300">{lesson.content}</p>

        {/* Dec 1 2026: takeaways, a worked example and FAQs per lesson
            (lib/lessonExtras.ts), server-rendered so each lesson carries
            enough specific, useful text to stand on its own in search. */}
        {extra && (
          <div className="mb-8 space-y-6">
            <FaqSchema items={extra.faqs} />
            <section className="rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
              <h2 className="mb-3 text-lg font-bold text-white">Key takeaways</h2>
              <ul className="list-disc space-y-2 pl-5 text-gray-300">
                {extra.takeaways.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </section>
            <section>
              <h2 className="mb-2 text-lg font-bold text-white">Example: {extra.example.title}</h2>
              <p className="leading-relaxed text-gray-300">{extra.example.body}</p>
            </section>
            <section>
              <h2 className="mb-3 text-lg font-bold text-white">Common questions</h2>
              <div className="space-y-4">
                {extra.faqs.map((f) => (
                  <div key={f.q}>
                    <h3 className="font-semibold text-white">{f.q}</h3>
                    <p className="mt-1 text-sm text-gray-400">{f.a}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        <LessonComplete courseSlug={course.slug} lessonSlug={lesson.slug} />

        {relatedCalc && (
          <Link
            href={`/calculators/${relatedCalc.slug}`}
            className="mt-6 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 transition hover:border-emerald-400"
          >
            <div>
              <p className="text-sm font-semibold text-white">Try it: {relatedCalc.title}</p>
              <p className="mt-0.5 text-xs text-gray-400">{relatedCalc.description}</p>
            </div>
            <span className="shrink-0 text-emerald-400">&rarr;</span>
          </Link>
        )}

        {relatedPosts.length > 0 && (
          <div className="mt-8">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">Related reading</h2>
            <div className="space-y-3">
              {relatedPosts.map((p) => (
                <Link
                  key={p.slug}
                  href={`/blog/${p.slug}`}
                  className="block rounded-xl border border-gray-800 bg-[#0f172a] p-4 transition hover:border-gray-700"
                >
                  <p className="font-semibold text-white">{p.title}</p>
                  <p className="mt-1 text-sm text-gray-400">{p.excerpt}</p>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="mt-10 flex items-center justify-between border-t border-gray-800 pt-6 text-sm">
          {prev ? (
            <Link href={`/university/${course.slug}/${prev.slug}`} className="text-gray-400 hover:text-white">
              ← {prev.title}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/university/${course.slug}/${next.slug}`} className="text-emerald-400 hover:text-emerald-300">
              {next.title} →
            </Link>
          ) : (
            <Link href={`/university/${course.slug}`} className="text-emerald-400 hover:text-emerald-300">
              Back to course →
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
