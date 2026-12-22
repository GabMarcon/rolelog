"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";
import type { MapEventItem } from "./RoleMap";

const RoleMap = dynamic(() => import("./RoleMap"), {
  ssr: false,
  loading: () => (
    <Skeleton className="h-[68dvh] w-full rounded-2xl bg-zinc-900" />
  ),
});

export function RoleMapClient({ events }: { events: MapEventItem[] }) {
  return <RoleMap events={events} />;
}
