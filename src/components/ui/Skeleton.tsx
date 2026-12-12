import type { HTMLAttributes } from "react";
import { cx } from "../../util";

export function Skeleton({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden="true" className={cx("skeleton", className)} {...rest} />;
}

export function DashboardSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:py-10"
      aria-busy="true"
      aria-label="Loading VTU 5th Sem dashboard"
    >
      <div className="panel panel-pad flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Skeleton className="h-14 w-14 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-3.5 w-72" />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-7 w-20 rounded-full" />
          <Skeleton className="h-7 w-24 rounded-full" />
        </div>
      </div>

      <Skeleton className="h-11 w-full rounded-xl" />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="panel panel-pad space-y-3">
            <div className="flex justify-between">
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-5 w-14 rounded-full" />
            </div>
            <Skeleton className="h-5 w-4/5" />
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="mt-4 h-3.5 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ControlRoomSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-7xl space-y-4 px-4 py-4 sm:px-6"
      aria-busy="true"
      aria-label="Loading Control Room"
    >
      <div className="panel panel-pad space-y-3">
        <div className="flex justify-between">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-16" />
        </div>
        <Skeleton className="h-2 w-full rounded-full" />
        <div className="flex gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-40 shrink-0 rounded-lg" />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <div className="panel panel-pad space-y-3">
            <Skeleton className="mx-auto h-36 w-36 rounded-full" />
            <Skeleton className="h-12 w-full" />
          </div>
          <div className="panel panel-pad space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-20 w-full" />
          </div>
        </div>
        <div className="space-y-4 lg:col-span-8">
          <div className="panel panel-pad space-y-3">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-16 w-full" />
          </div>
          <div className="panel panel-pad space-y-2.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
