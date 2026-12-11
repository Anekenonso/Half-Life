export default function DashboardLoading() {
  return (
    <div className="space-y-5" role="status" aria-busy="true">
      <div className="h-10 w-2/3 animate-pulse rounded motion-reduce:animate-none bg-surface" />
      <div className="h-14 w-full animate-pulse rounded motion-reduce:animate-none border border-border bg-card" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="h-24 animate-pulse rounded motion-reduce:animate-none border border-border bg-card" />
        <div className="h-24 animate-pulse rounded motion-reduce:animate-none border border-border bg-card" />
        <div className="h-24 animate-pulse rounded motion-reduce:animate-none border border-border bg-card" />
        <div className="h-24 animate-pulse rounded motion-reduce:animate-none border border-border bg-card" />
      </div>
      <div className="h-72 w-full animate-pulse rounded motion-reduce:animate-none border border-border bg-card" />
    </div>
  );
}
