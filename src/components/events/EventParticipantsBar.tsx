"use client";

import { useState } from "react";
import { Flag, Users } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  getInitials,
  type EventParticipantItem,
} from "@/lib/events";
import { cn } from "@/lib/utils";
import { toggleParticipantStatusAction } from "@/app/events/actions";

export function EventParticipantsBar({
  eventId,
  initialParticipants,
}: {
  eventId: string;
  initialParticipants: EventParticipantItem[];
}) {
  const [participants, setParticipants] = useState(initialParticipants);

  const handleToggle = async (participant: EventParticipantItem) => {
    const previous = participant.status;
    const optimisticStatus = previous === "flaked" ? "attended" : "flaked";

    setParticipants((prev) =>
      prev.map((p) =>
        p.id === participant.id ? { ...p, status: optimisticStatus } : p
      )
    );

    const res = await toggleParticipantStatusAction(
      participant.id,
      eventId,
      previous
    );

    if (res.error) {
      toast.error(res.error);
      setParticipants((prev) =>
        prev.map((p) =>
          p.id === participant.id ? { ...p, status: previous } : p
        )
      );
    }
  };

  if (participants.length === 0) return null;

  return (
    <div className="space-y-2.5 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
          <Users className="size-3.5 text-zinc-400" strokeWidth={1.75} />
          Presença
        </p>
        <span className="text-[11px] text-zinc-500">
          Toque para alternar status
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {participants.map((participant) => {
          const isFlaked = participant.status === "flaked";
          const label =
            participant.profile?.nickname ||
            participant.profile?.name ||
            participant.guest_name ||
            "Convidado";

          return (
            <button
              key={participant.id}
              type="button"
              onClick={() => handleToggle(participant)}
              className={cn(
                "flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-xs font-medium transition-colors",
                isFlaked
                  ? "border-red-500/40 bg-red-500/10 text-red-300"
                  : "border-zinc-800 bg-zinc-950 text-zinc-200 hover:border-zinc-700"
              )}
            >
              <Avatar className="size-6 border border-zinc-800">
                {participant.profile?.avatar_url && (
                  <AvatarImage
                    src={participant.profile.avatar_url}
                    alt={label}
                    className="object-cover"
                  />
                )}
                <AvatarFallback
                  className={cn(
                    "text-[10px] font-bold",
                    isFlaked
                      ? "bg-red-500/20 text-red-300"
                      : "bg-zinc-800 text-zinc-200"
                  )}
                >
                  {getInitials(label)}
                </AvatarFallback>
              </Avatar>
              <span className={cn(isFlaked && "line-through opacity-80")}>
                {label}
              </span>
              {isFlaked && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-red-300">
                  <Flag className="size-2.5" strokeWidth={2} />
                  Furou
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
