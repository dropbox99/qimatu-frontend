export function SkeletonBox({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200/80 ${className}`} />;
}

export function AdminRouteContentSkeleton({ pathname }: { pathname?: string }) {
  if (pathname === "/admin/menu") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <SkeletonBox className="h-8 w-44" />
            <SkeletonBox className="h-4 w-72" />
          </div>
          <div className="flex gap-2">
            <SkeletonBox className="h-9 w-40" />
            <SkeletonBox className="h-9 w-24" />
            <SkeletonBox className="h-9 w-32" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <SkeletonBox className="h-7 w-16 rounded-full" />
          <SkeletonBox className="h-7 w-24 rounded-full" />
          <SkeletonBox className="h-7 w-28 rounded-full" />
          <SkeletonBox className="h-7 w-20 rounded-full" />
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Station</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Channels</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <TableBodySkeletonRows rows={6} cols={7} />
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (pathname === "/admin/staff") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <SkeletonBox className="h-8 w-56" />
            <SkeletonBox className="h-4 w-80" />
          </div>
          <div className="flex gap-2">
            <SkeletonBox className="h-9 w-24" />
            <SkeletonBox className="h-9 w-36" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <SkeletonBox className="h-7 w-16 rounded-full" />
          <SkeletonBox className="h-7 w-20 rounded-full" />
          <SkeletonBox className="h-7 w-24 rounded-full" />
          <SkeletonBox className="h-7 w-24 rounded-full" />
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Staff Member</th>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Password</th>
                <th className="px-4 py-3">Assigned Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <TableBodySkeletonRows rows={5} cols={6} />
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (pathname === "/admin/kds") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <SkeletonBox className="h-8 w-56" />
            <SkeletonBox className="h-4 w-80" />
          </div>
          <div className="flex gap-2">
            <SkeletonBox className="h-7 w-28 rounded-full" />
            <SkeletonBox className="h-7 w-24 rounded-full" />
          </div>
        </div>
        <KdsTicketsSkeleton count={3} />
      </div>
    );
  }

  if (pathname === "/admin/feedback") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <SkeletonBox className="h-8 w-36" />
            <SkeletonBox className="h-4 w-80" />
          </div>
          <SkeletonBox className="h-7 w-28 rounded-full" />
        </div>
        <div className="flex gap-2">
          <SkeletonBox className="h-7 w-12 rounded-full" />
          <SkeletonBox className="h-7 w-16 rounded-full" />
          <SkeletonBox className="h-7 w-24 rounded-full" />
          <SkeletonBox className="h-7 w-20 rounded-full" />
        </div>
        <CardsGridSkeleton count={4} />
      </div>
    );
  }

  if (pathname === "/admin/inquiries") {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <SkeletonBox className="h-8 w-56" />
          <SkeletonBox className="h-4 w-72" />
        </div>
        <SkeletonBox className="h-28 w-full rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <SkeletonBox className="h-3.5 w-24" />
              <SkeletonBox className="h-8 w-28" />
            </div>
          ))}
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <TableBodySkeletonRows rows={6} cols={6} />
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (pathname === "/admin/tips") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <SkeletonBox className="h-8 w-56" />
            <SkeletonBox className="h-4 w-72" />
          </div>
          <SkeletonBox className="h-9 w-24 rounded-xl" />
        </div>
        <SkeletonBox className="h-20 w-full rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <SkeletonBox className="h-3.5 w-28" />
              <SkeletonBox className="h-8 w-28" />
            </div>
          ))}
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <SkeletonBox className="mb-4 h-4 w-44" />
          <table className="w-full text-left text-sm">
            <tbody className="divide-y divide-slate-100">
              <TableBodySkeletonRows rows={4} cols={5} />
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBox className="h-8 w-44" />
          <SkeletonBox className="h-4 w-72" />
        </div>
        <SkeletonBox className="h-9 w-32" />
      </div>
      <div className="flex flex-wrap gap-2">
        <SkeletonBox className="h-8 w-28 rounded-full" />
        <SkeletonBox className="h-8 w-24 rounded-full" />
        <SkeletonBox className="h-8 w-28 rounded-full" />
      </div>
      <TablesCardsSkeleton />
    </div>
  );
}

export function AdminShellSkeleton({ pathname }: { pathname?: string }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-bold text-slate-900">Qimatu Cafe Staff</span>
            <div className="hidden items-center gap-1.5 sm:flex">
              <SkeletonBox className="h-7 w-20" />
              <SkeletonBox className="h-7 w-28" />
              <SkeletonBox className="h-7 w-18" />
              <SkeletonBox className="h-7 w-24" />
              <SkeletonBox className="h-7 w-24" />
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <SkeletonBox className="hidden h-4 w-28 sm:block" />
            <SkeletonBox className="h-7 w-20" />
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-6xl px-4 py-6">
        <AdminRouteContentSkeleton pathname={pathname} />
      </div>
    </div>
  );
}

export function TablesCardsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1.5">
                <SkeletonBox className="h-6 w-24" />
                <SkeletonBox className="h-3.5 w-36" />
              </div>
              <SkeletonBox className="h-5 w-20 rounded-full" />
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <SkeletonBox className="h-4 w-16" />
                <SkeletonBox className="h-4 w-14 rounded-full" />
              </div>
              <SkeletonBox className="h-7 w-20 rounded-lg" />
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
            <SkeletonBox className="h-9 flex-1 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function KdsTicketsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1.5">
                <SkeletonBox className="h-5 w-32" />
                <SkeletonBox className="h-3.5 w-24" />
              </div>
              <SkeletonBox className="h-5 w-20 rounded-full" />
            </div>
            <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
              <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-2.5">
                <SkeletonBox className="h-4 w-4 rounded" />
                <SkeletonBox className="h-4 flex-1" />
              </div>
              <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-2.5">
                <SkeletonBox className="h-4 w-4 rounded" />
                <SkeletonBox className="h-4 w-3/4" />
              </div>
            </div>
          </div>
          <div className="mt-4 border-t border-slate-100 pt-3">
            <SkeletonBox className="h-9 w-full rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableBodySkeletonRows({
  rows = 5,
  cols = 5,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r}>
          {Array.from({ length: cols }).map((_, c) => (
            <td key={c} className="px-4 py-3.5">
              <SkeletonBox
                className={`h-4 ${
                  c === 0
                    ? "w-32"
                    : c === cols - 1
                    ? "ml-auto w-20"
                    : "w-20"
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function CardsGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <SkeletonBox className="h-5 w-20 rounded-full" />
                <SkeletonBox className="h-5 w-24 rounded-md" />
                <SkeletonBox className="h-5 w-24 rounded-full" />
              </div>
              <SkeletonBox className="h-5 w-14 rounded-full" />
            </div>
            <SkeletonBox className="mt-3 h-4 w-full" />
            <SkeletonBox className="mt-1.5 h-4 w-3/4" />
          </div>
          <div className="mt-4 border-t border-slate-100 pt-3">
            <SkeletonBox className="h-3.5 w-44" />
          </div>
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
