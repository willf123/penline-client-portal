import { Skeleton } from "@/components/ui/misc";
import { LogoMark } from "./logo";

export function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 md:px-8 md:py-8" aria-busy="true" aria-label="Loading">
      <div className="mb-7 flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <div className="flex gap-2">
          <Skeleton className="hidden h-9 w-56 lg:block" />
          <Skeleton className="size-9" />
          <Skeleton className="size-9 rounded-full" />
        </div>
      </div>
      <Skeleton className="mb-7 h-4 w-40" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Skeleton className="h-80 xl:col-span-2" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}

export function AppShellSkeleton() {
  return (
    <div className="flex min-h-dvh bg-canvas">
      <aside className="sticky top-0 hidden h-dvh w-[68px] shrink-0 flex-col items-center bg-rail py-5 text-white md:flex">
        <LogoMark size={30} />
        <div className="mt-8 flex flex-col gap-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <span key={i} className="size-10 rounded-lg bg-white/[0.04]" />
          ))}
        </div>
      </aside>
      <div className="flex-1">
        <div className="h-14 bg-rail md:hidden" />
        <PageSkeleton />
      </div>
    </div>
  );
}
