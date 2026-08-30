export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-28 rounded-[var(--radius)] bg-muted border border-border"
          />
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[1, 2].map((item) => (
          <div
            key={item}
            className="h-72 rounded-[var(--radius)] bg-muted border border-border"
          />
        ))}
      </div>

      {/* Bottom */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[1, 2].map((item) => (
          <div
            key={item}
            className="h-72 rounded-[var(--radius)] bg-muted border border-border"
          />
        ))}
      </div>

      {/* Recommendations */}
      <div className="h-48 rounded-[var(--radius)] bg-muted border border-border" />

    </div>
  );
}