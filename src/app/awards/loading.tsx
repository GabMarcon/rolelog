import { Skeleton } from "@/components/ui/skeleton";

export default function AwardsLoading() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-1.5">
          <Skeleton className="h-6 w-40 rounded-md bg-zinc-800" />
          <Skeleton className="h-4 w-56 rounded-md bg-zinc-800" />
        </div>
        <Skeleton className="h-8 w-28 rounded-xl bg-zinc-800" />
      </div>
      {[0, 1].map((i) => (
        <div
          key={i}
          className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4"
        >
          <Skeleton className="h-5 w-28 rounded-full bg-zinc-800" />
          <Skeleton className="h-6 w-2/3 rounded-md bg-zinc-800" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-20 rounded-full bg-zinc-800" />
            <Skeleton className="h-8 w-20 rounded-full bg-zinc-800" />
            <Skeleton className="h-8 w-20 rounded-full bg-zinc-800" />
          </div>
          <Skeleton className="h-9 w-full rounded-xl bg-zinc-800" />
        </div>
      ))}
    </div>
  );
}
