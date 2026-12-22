import { Skeleton } from "@/components/ui/skeleton";

export default function GamesLoading() {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Skeleton className="h-6 w-44 rounded-md bg-zinc-800" />
        <Skeleton className="h-4 w-60 rounded-md bg-zinc-800" />
      </div>
      <Skeleton className="h-11 w-full rounded-2xl bg-zinc-900" />
      <div className="grid grid-cols-2 gap-2.5">
        <Skeleton className="h-14 rounded-2xl bg-zinc-900" />
        <Skeleton className="h-14 rounded-2xl bg-zinc-900" />
      </div>
      <Skeleton className="h-40 w-full rounded-2xl bg-zinc-900" />
      <div className="space-y-2">
        <Skeleton className="h-12 w-full rounded-2xl bg-zinc-900" />
        <Skeleton className="h-12 w-full rounded-2xl bg-zinc-900" />
        <Skeleton className="h-12 w-full rounded-2xl bg-zinc-900" />
        <Skeleton className="h-12 w-full rounded-2xl bg-zinc-900" />
      </div>
    </div>
  );
}
