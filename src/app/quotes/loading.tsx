import { Skeleton } from "@/components/ui/skeleton";

export default function QuotesLoading() {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Skeleton className="h-6 w-40 rounded-md bg-zinc-800" />
        <Skeleton className="h-4 w-64 rounded-md bg-zinc-800" />
      </div>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5"
        >
          <div className="space-y-2">
            <Skeleton className="h-5 w-full rounded-md bg-zinc-800" />
            <Skeleton className="h-5 w-4/5 rounded-md bg-zinc-800" />
          </div>
          <div className="flex items-center justify-between border-t border-zinc-800/80 pt-3">
            <div className="flex items-center gap-2">
              <Skeleton className="size-6 rounded-full bg-zinc-800" />
              <Skeleton className="h-4 w-24 rounded-md bg-zinc-800" />
            </div>
            <Skeleton className="h-3.5 w-16 rounded-md bg-zinc-800" />
          </div>
        </div>
      ))}
    </div>
  );
}
