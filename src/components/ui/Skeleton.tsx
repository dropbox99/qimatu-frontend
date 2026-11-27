export function SkeletonBox({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200/80 ${className}`} />;
}

export function AdminShellSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-4">
            <SkeletonBox className="h-5 w-32" />
            <div className="hidden items-center gap-2 sm:flex">
              <SkeletonBox className="h-7 w-20" />
              <SkeletonBox className="h-7 w-28" />
              <SkeletonBox className="h-7 w-20" />
              <SkeletonBox className="h-7 w-24" />
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <SkeletonBox className="hidden h-4 w-28 sm:block" />
            <SkeletonBox className="h-7 w-20" />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2">
            <SkeletonBox className="h-7 w-48" />
            <SkeletonBox className="h-4 w-72" />
          </div>
          <SkeletonBox className="h-9 w-32" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <SkeletonBox className="h-5 w-24" />
                <SkeletonBox className="h-5 w-16 rounded-full" />
              </div>
              <SkeletonBox className="h-3.5 w-36" />
              <SkeletonBox className="h-10 w-full rounded-xl" />
              <div className="flex gap-2 pt-1">
                <SkeletonBox className="h-9 flex-1" />
                <SkeletonBox className="h-9 flex-1" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TablesGridSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBox className="h-7 w-44" />
          <SkeletonBox className="h-4 w-80" />
        </div>
        <div className="flex gap-2">
          <SkeletonBox className="h-9 w-28" />
          <SkeletonBox className="h-9 w-32" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonBox key={i} className="h-8 w-24 rounded-full" />
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <SkeletonBox className="h-5 w-24" />
                <SkeletonBox className="h-3 w-36" />
              </div>
              <SkeletonBox className="h-5 w-20 rounded-full" />
            </div>
            <SkeletonBox className="h-10 w-full rounded-xl" />
            <div className="flex gap-2">
              <SkeletonBox className="h-9 flex-1" />
              <SkeletonBox className="h-9 flex-1" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function KdsBoardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <SkeletonBox className="h-7 w-52" />
        <SkeletonBox className="h-4 w-80" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={idx}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <SkeletonBox className="h-6 w-28" />
              <SkeletonBox className="h-5 w-20 rounded-full" />
            </div>
            <div className="space-y-2.5 border-t border-slate-100 pt-3">
              <SkeletonBox className="h-10 w-full rounded-xl" />
              <SkeletonBox className="h-10 w-full rounded-xl" />
              <SkeletonBox className="h-10 w-4/5 rounded-xl" />
            </div>
            <SkeletonBox className="h-9 w-full rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function TableRowsSkeleton({
  rows = 5,
  cols = 5,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
        <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((_, i) => (
            <SkeletonBox key={i} className="h-3.5 w-20" />
          ))}
        </div>
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, r) => (
          <div
            key={r}
            className="grid items-center gap-4 px-4 py-3.5"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: cols }).map((_, c) => (
              <SkeletonBox key={c} className={`h-4 ${c === 0 ? "w-28" : "w-20"}`} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardsGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <SkeletonBox className="h-5 w-20 rounded-full" />
              <SkeletonBox className="h-5 w-24 rounded-md" />
            </div>
            <SkeletonBox className="h-5 w-16 rounded-full" />
          </div>
          <SkeletonBox className="h-4 w-full" />
          <SkeletonBox className="h-4 w-3/4" />
          <div className="border-t border-slate-100 pt-3">
            <SkeletonBox className="h-4 w-40" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function KpiCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      className={`grid gap-4 sm:grid-cols-2 ${
        count === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"
      }`}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <SkeletonBox className="h-3.5 w-28" />
          <SkeletonBox className="h-7 w-32" />
        </div>
      ))}
    </div>
  );
}

export function OrderTrackerSkeleton() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-lg space-y-5">
        <div className="flex flex-col items-center space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <SkeletonBox className="h-12 w-12 rounded-full" />
          <SkeletonBox className="h-3.5 w-28" />
          <SkeletonBox className="h-8 w-44" />
          <div className="flex gap-2 pt-1">
            <SkeletonBox className="h-6 w-40 rounded-full" />
            <SkeletonBox className="h-6 w-20 rounded-full" />
          </div>
          <div className="grid w-full grid-cols-5 gap-1.5 pt-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <SkeletonBox className="h-2 w-full rounded-full" />
                <SkeletonBox className="mx-auto h-2.5 w-10" />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <SkeletonBox className="h-4 w-28" />
          <div className="space-y-2.5 pt-1">
            <div className="flex justify-between">
              <SkeletonBox className="h-4 w-44" />
              <SkeletonBox className="h-4 w-16" />
            </div>
            <div className="flex justify-between">
              <SkeletonBox className="h-4 w-36" />
              <SkeletonBox className="h-4 w-16" />
            </div>
          </div>
          <div className="space-y-2 border-t border-slate-100 pt-3">
            <div className="flex justify-between">
              <SkeletonBox className="h-3.5 w-20" />
              <SkeletonBox className="h-3.5 w-16" />
            </div>
            <div className="flex justify-between">
              <SkeletonBox className="h-5 w-16" />
              <SkeletonBox className="h-5 w-24" />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export function MenuPageSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <div className="space-y-1.5">
            <SkeletonBox className="h-5 w-36" />
            <SkeletonBox className="h-3.5 w-28" />
          </div>
          <div className="flex gap-2">
            <SkeletonBox className="h-9 w-24 rounded-full" />
            <SkeletonBox className="h-9 w-20 rounded-full" />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
        <div className="flex gap-2 overflow-hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonBox key={i} className="h-8 w-24 shrink-0 rounded-full" />
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-col justify-between space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <SkeletonBox className="h-5 w-36" />
                  <SkeletonBox className="h-5 w-16" />
                </div>
                <SkeletonBox className="h-3.5 w-full" />
                <SkeletonBox className="h-3.5 w-2/3" />
              </div>
              <SkeletonBox className="h-9 w-full rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
