// app/loading.tsx
//
// Nov 29 2026 (Vince: "when I click on a tab in the side bar it takes a sec
// or two for the page to show"). Every signed-in page is built on the server
// from the user's own data, and without a loading screen the app showed
// nothing at all until that finished -- the click looked like it had not
// registered. With this file, Next.js swaps in this placeholder the moment a
// link is clicked (it is prefetched ahead of time), the sidebar highlight
// moves right away, and the real page replaces it as soon as it arrives.
// Same tokens as the rest of the app, so it matches light and dark mode.

export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-10" role="status" aria-live="polite">
      <span className="sr-only">Loading...</span>
      <div className="h-8 w-48 animate-pulse rounded-lg bg-surface-alt" />
      <div className="h-40 animate-pulse rounded-2xl border border-default bg-surface" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl border border-default bg-surface" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-2xl border border-default bg-surface" />
    </div>
  )
}
