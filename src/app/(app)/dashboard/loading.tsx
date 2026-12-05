export default function DashboardLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading dashboard">
      <div className="h-10 w-2/3 animate-pulse rounded bg-surface" />
      <div className="h-14 w-full animate-pulse rounded border border-border bg-card" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="h-24 animate-pulse rounded border border-border bg-card" />
        <div className="h-24 animate-pulse rounded border border-border bg-card" />
        <div className="h-24 animate-pulse rounded border border-border bg-card" />
        <div className="h-24 animate-pulse rounded border border-border bg-card" />
      </div>
      <div className="h-72 w-full animate-pulse rounded border border-border bg-card" />
    </div>
  );
}
