// app/components/AppLoading.tsx
//
// Dec 1 2026: moved here from app/loading.tsx. A loading.tsx at the root of
// app/ wraps EVERY route in a Suspense boundary, so public pages (home,
// pricing, the salary and debt pages, blog) were also sent to Google with
// this "Loading..." placeholder as the first HTML, and Search Console was
// reporting pages as "Crawled, currently not indexed". Now only the
// signed-in sections use it: each has a one-line loading.tsx that
// re-exports this component. Public pages render their content directly.
//
// Adding a new signed-in section? Give it a loading.tsx with:
//   export { default } from "@/app/components/AppLoading"
//
// Original notes from app/loading.tsx:
// Nov 29 2026 (Vince: "when I click on a tab in the side bar it takes a sec
// or two for the page to show"). Every signed-in page is built on the server
// from the user's own data, and without a loading screen the app showed
// nothing at all until that finished -- the click looked like it had not
// registered. With this file, Next.js swaps in this placeholder the moment a
// link is clicked (it is prefetched ahead of time), the sidebar highlight
// moves right away, and the real page replaces it as soon as it arrives.
//
// REVISED same night (Vince: "the dark is slow for a page to load when
// clicking on the sidebar"). Timed side by side, dark and light switch pages
// at the same speed -- but the first version drew its placeholder in the
// surface/border tokens, which in dark mode are navy on a near-black navy
// canvas, so the placeholder was close to invisible and a click looked like
// nothing had happened. The blocks now use a translucent slate tint that
// shows clearly on both canvases, and a green bar runs across the top while
// the page loads, so there is an obvious "working on it" signal in either
// theme.

export default function AppLoading() {
  return (
    <>
      <div className="fixed left-0 right-0 top-0 z-50 h-1 overflow-hidden md:left-64" aria-hidden="true">
        <div className="h-full w-full animate-pulse bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500" />
      </div>
      <div className="mx-auto max-w-6xl space-y-6 px-6 py-10" role="status" aria-live="polite">
        <span className="sr-only">Loading...</span>
        <div className="h-8 w-48 animate-pulse rounded-lg bg-slate-500/25" />
        <div className="h-40 animate-pulse rounded-2xl border border-slate-500/30 bg-slate-500/20" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-slate-500/30 bg-slate-500/20" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl border border-slate-500/30 bg-slate-500/20" />
      </div>
    </>
  )
}
