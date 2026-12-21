import { Skeleton } from "@/components/ui/skeleton";

export default function FeedLoading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-11 w-full rounded-2xl bg-zinc-900" />
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4"
        >
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-16 rounded-full bg-zinc-800" />
            <Skeleton className="h-4 w-20 rounded-md bg-zinc-800" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-3/4 rounded-md bg-zinc-800" />
            <Skeleton className="h-3.5 w-1/2 rounded-md bg-zinc-800" />
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <Skeleton className="aspect-square rounded-xl bg-zinc-800" />
            <Skeleton className="aspect-square rounded-xl bg-zinc-800" />
            <Skeleton className="aspect-square rounded-xl bg-zinc-800" />
          </div>
          <div className="flex items-center justify-between pt-1">
            <div className="flex -space-x-2">
              <Skeleton className="size-6 rounded-full bg-zinc-800" />
              <Skeleton className="size-6 rounded-full bg-zinc-800" />
              <Skeleton className="size-6 rounded-full bg-zinc-800" />
            </div>
            <Skeleton className="h-5 w-24 rounded-full bg-zinc-800" />
          </div>
        </div>
      ))}
    </div>
  );
}
