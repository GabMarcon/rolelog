import { Skeleton } from "@/components/ui/skeleton";

export default function WrappedLoading() {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Skeleton className="h-6 w-36 rounded-md bg-zinc-800" />
        <Skeleton className="h-4 w-56 rounded-md bg-zinc-800" />
      </div>
      <Skeleton className="h-11 w-full rounded-2xl bg-zinc-900" />
      <Skeleton className="h-12 w-full rounded-2xl bg-zinc-900" />
      <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5">
        <Skeleton className="h-6 w-48 rounded-md bg-zinc-800" />
        <div className="grid grid-cols-2 gap-2.5">
          <Skeleton className="h-20 rounded-xl bg-zinc-800" />
          <Skeleton className="h-20 rounded-xl bg-zinc-800" />
          <Skeleton className="h-20 rounded-xl bg-zinc-800" />
          <Skeleton className="h-20 rounded-xl bg-zinc-800" />
        </div>
        <Skeleton className="h-12 w-full rounded-2xl bg-zinc-800" />
      </div>
    </div>
  );
}
