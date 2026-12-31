export default function WebsiteLoading() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-4 h-4 w-32 animate-pulse rounded bg-black/10" />
      <div className="mb-6 h-10 w-3/4 animate-pulse rounded-lg bg-black/10" />
      <div className="mb-6 h-16 w-full animate-pulse rounded-2xl bg-black/10" />
      <div className="space-y-4 rounded-2xl border border-black/10 bg-[#FFFDF7] p-8">
        <div className="h-5 w-full animate-pulse rounded bg-black/10" />
        <div className="h-5 w-11/12 animate-pulse rounded bg-black/10" />
        <div className="h-5 w-4/5 animate-pulse rounded bg-black/10" />
        <div className="h-5 w-full animate-pulse rounded bg-black/10 pt-2" />
        <div className="h-5 w-10/12 animate-pulse rounded bg-black/10" />
      </div>
    </div>
  );
}
