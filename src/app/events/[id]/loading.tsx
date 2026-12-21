import { Skeleton } from "@/components/ui/skeleton";

export default function EventDetailLoading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-4 w-24 rounded-md bg-zinc-800" />
      <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-16 rounded-full bg-zinc-800" />
          <Skeleton className="h-4 w-24 rounded-md bg-zinc-800" />
        </div>
        <Skeleton className="h-7 w-2/3 rounded-md bg-zinc-800" />
        <Skeleton className="h-4 w-1/2 rounded-md bg-zinc-800" />
        <Skeleton className="h-12 w-full rounded-xl bg-zinc-800" />
      </div>
      <Skeleton className="h-20 w-full rounded-2xl bg-zinc-900" />
      <Skeleton className="h-11 w-full rounded-2xl bg-zinc-800" />
      <div className="grid grid-cols-3 gap-1.5">
        {Array.from({ length: 6 }).map((_, idx) => (
          <Skeleton key={idx} className="aspect-square rounded-xl bg-zinc-800" />
        ))}
      </div>
    </div>
  );
}
