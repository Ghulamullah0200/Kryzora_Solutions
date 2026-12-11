export default function DashboardLoading() {
  return (
    <div className="space-y-4">
      <div className="h-8 w-56 animate-pulse rounded bg-mist" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-32 animate-pulse rounded border border-mist bg-surface" />
        <div className="h-32 animate-pulse rounded border border-mist bg-surface" />
        <div className="h-32 animate-pulse rounded border border-mist bg-surface" />
      </div>
      <div className="h-64 animate-pulse rounded border border-mist bg-surface" />
    </div>
  );
}
