import { Skeleton } from "@/components/ui/skeleton";

export default function ProfileLoading() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
        <Skeleton className="size-16 rounded-full bg-zinc-800" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-32 rounded-md bg-zinc-800" />
          <Skeleton className="h-4 w-44 rounded-md bg-zinc-800" />
        </div>
      </div>
      <Skeleton className="h-11 w-full rounded-2xl bg-zinc-900/50" />
      <Skeleton className="h-44 w-full rounded-2xl bg-zinc-900/50" />
      <Skeleton className="h-20 w-full rounded-2xl bg-zinc-900/50" />
      <Skeleton className="h-20 w-full rounded-2xl bg-zinc-900/50" />
    </div>
  );
}
