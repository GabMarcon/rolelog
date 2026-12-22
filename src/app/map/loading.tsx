import { Skeleton } from "@/components/ui/skeleton";

export default function MapLoading() {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Skeleton className="h-6 w-40 rounded-md bg-zinc-800" />
        <Skeleton className="h-4 w-52 rounded-md bg-zinc-800" />
      </div>
      <Skeleton className="h-[68dvh] w-full rounded-2xl bg-zinc-900" />
    </div>
  );
}
