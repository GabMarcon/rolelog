"use client";

import { useState, useTransition } from "react";
import {
  Calendar,
  Camera,
  Check,
  Clock,
  Loader2,
  MapPin,
  Music,
  Plane,
  Plus,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  VIBE_TAGS,
  getInitials,
  type EventType,
  type ProfileSummary,
} from "@/lib/events";
import { cn } from "@/lib/utils";
import { createEventAction, updateEventAction } from "@/app/events/actions";

export type EventFormInitialData = {
  id: string;
  event_type: EventType;
  title: string;
  description: string | null;
  event_date: string;
  end_date: string | null;
  location_name: string | null;
  vibe_tags: string[];
  soundtrack_url: string | null;
  reveal_at: string | null;
  participant_ids: string[];
  guest_names: string[];
};

function getTodayDateString() {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(new Date());
}

export function EventForm({
  profiles,
  currentUserId,
  initialData,
}: {
  profiles: ProfileSummary[];
  currentUserId: string;
  initialData?: EventFormInitialData;
}) {
  const isEditing = Boolean(initialData);
  const [eventType, setEventType] = useState<EventType>(
    initialData?.event_type ?? "role"
  );
  const [title, setTitle] = useState(initialData?.title ?? "");
  const [eventDate, setEventDate] = useState(
    initialData?.event_date ?? getTodayDateString()
  );
  const [endDate, setEndDate] = useState(initialData?.end_date ?? "");
  const [locationName, setLocationName] = useState(
    initialData?.location_name ?? ""
  );
  const [description, setDescription] = useState(
    initialData?.description ?? ""
  );
  const [selectedTags, setSelectedTags] = useState<string[]>(
    initialData?.vibe_tags ?? []
  );
  const [soundtrackUrl, setSoundtrackUrl] = useState(
    initialData?.soundtrack_url ?? ""
  );
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>(
    initialData ? initialData.participant_ids : [currentUserId]
  );
  const [guestInput, setGuestInput] = useState("");
  const [guests, setGuests] = useState<string[]>(
    initialData?.guest_names ?? []
  );
  const [disposableCamera, setDisposableCamera] = useState(
    Boolean(initialData?.reveal_at)
  );
  const [isPending, startTransition] = useTransition();

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const toggleParticipant = (profileId: string) => {
    setSelectedParticipants((prev) =>
      prev.includes(profileId)
        ? prev.filter((id) => id !== profileId)
        : [...prev, profileId]
    );
  };

  const handleAddGuest = () => {
    const trimmed = guestInput.trim();
    if (!trimmed) return;
    if (guests.some((g) => g.toLowerCase() === trimmed.toLowerCase())) {
      setGuestInput("");
      return;
    }
    setGuests((prev) => [...prev, trimmed]);
    setGuestInput("");
  };

  const removeGuest = (guest: string) => {
    setGuests((prev) => prev.filter((g) => g !== guest));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast.error("Informe um título.");
      return;
    }

    startTransition(async () => {
      const payload = {
        event_type: eventType,
        title,
        description,
        event_date: eventDate,
        end_date: eventType === "trip" ? endDate || null : null,
        location_name: locationName,
        vibe_tags: selectedTags,
        soundtrack_url: soundtrackUrl,
        disposable_camera: disposableCamera,
        participant_ids: selectedParticipants,
        guest_names: guests,
      };

      const result = initialData
        ? await updateEventAction(initialData.id, payload)
        : await createEventAction(payload);

      if (result?.error) {
        toast.error(result.error);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Seletor destacado: Rolê vs Viagem */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setEventType("role")}
          className={cn(
            "flex flex-col items-center gap-2 rounded-2xl border p-4 text-center transition-all",
            eventType === "role"
              ? "border-violet-500 bg-violet-500/15 text-zinc-50 ring-1 ring-violet-500/40"
              : "border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
          )}
        >
          <Sparkles
            className={cn(
              "size-5",
              eventType === "role" ? "text-violet-400" : "text-zinc-500"
            )}
            strokeWidth={1.75}
          />
          <span className="text-sm font-semibold">Rolê</span>
        </button>

        <button
          type="button"
          onClick={() => setEventType("trip")}
          className={cn(
            "flex flex-col items-center gap-2 rounded-2xl border p-4 text-center transition-all",
            eventType === "trip"
              ? "border-sky-500 bg-sky-500/15 text-zinc-50 ring-1 ring-sky-500/40"
              : "border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
          )}
        >
          <Plane
            className={cn(
              "size-5",
              eventType === "trip" ? "text-sky-400" : "text-zinc-500"
            )}
            strokeWidth={1.75}
          />
          <span className="text-sm font-semibold">Viagem</span>
        </button>
      </div>

      {/* Informações principais */}
      <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
        <div className="space-y-1.5">
          <label
            htmlFor="event-title"
            className="text-xs font-medium text-zinc-300"
          >
            Título
          </label>
          <Input
            id="event-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder={
              eventType === "trip"
                ? "Ex: Réveillon em Florianópolis"
                : "Ex: Churrasco na casa do Rafa"
            }
            className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
          />
        </div>

        {/* Datas */}
        <div
          className={cn(
            "grid gap-3",
            eventType === "trip" ? "grid-cols-2" : "grid-cols-1"
          )}
        >
          <div className="space-y-1.5">
            <label
              htmlFor="event-date"
              className="flex items-center gap-1.5 text-xs font-medium text-zinc-300"
            >
              <Calendar className="size-3.5 text-zinc-400" strokeWidth={1.75} />
              {eventType === "trip" ? "Data de Ida" : "Data"}
            </label>
            <Input
              id="event-date"
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              required
              className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 [color-scheme:dark]"
            />
          </div>

          {eventType === "trip" && (
            <div className="space-y-1.5">
              <label
                htmlFor="event-end-date"
                className="flex items-center gap-1.5 text-xs font-medium text-zinc-300"
              >
                <Calendar
                  className="size-3.5 text-sky-400"
                  strokeWidth={1.75}
                />
                Data de Volta
              </label>
              <Input
                id="event-end-date"
                type="date"
                value={endDate}
                min={eventDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 [color-scheme:dark]"
              />
            </div>
          )}
        </div>

        {/* Local / Destino */}
        <div className="space-y-1.5">
          <label
            htmlFor="event-location"
            className="flex items-center gap-1.5 text-xs font-medium text-zinc-300"
          >
            <MapPin className="size-3.5 text-zinc-400" strokeWidth={1.75} />
            {eventType === "trip" ? "Destino" : "Local"}
          </label>
          <Input
            id="event-location"
            value={locationName}
            onChange={(e) => setLocationName(e.target.value)}
            placeholder={
              eventType === "trip"
                ? "Ex: Praia do Rosa, SC"
                : "Ex: Bar do Zé, Centro"
            }
            className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
          />
        </div>

        {/* Descrição / Pós-créditos */}
        <div className="space-y-1.5">
          <label
            htmlFor="event-description"
            className="text-xs font-medium text-zinc-300"
          >
            Descrição / Pós-créditos
          </label>
          <Textarea
            id="event-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Resumo da resenha, histórias marcantes ou observações..."
            className="resize-none rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
          />
        </div>

        {/* Link da música */}
        <div className="space-y-1.5">
          <label
            htmlFor="event-soundtrack"
            className="flex items-center gap-1.5 text-xs font-medium text-zinc-300"
          >
            <Music className="size-3.5 text-zinc-400" strokeWidth={1.75} />
            Link da música (trilha sonora)
          </label>
          <Input
            id="event-soundtrack"
            type="url"
            value={soundtrackUrl}
            onChange={(e) => setSoundtrackUrl(e.target.value)}
            placeholder="https://open.spotify.com/track/..."
            className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
          />
        </div>
      </div>

      {/* Tags de Vibe */}
      <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
        <p className="text-xs font-medium text-zinc-300">Tags de Vibe</p>
        <div className="flex flex-wrap gap-2">
          {VIBE_TAGS.map((tag) => {
            const active = selectedTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "border-violet-500 bg-violet-500/20 text-violet-200"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                )}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* Participantes + Convidados */}
      <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
            <Users className="size-3.5 text-zinc-400" strokeWidth={1.75} />
            Participantes
          </p>
          <span className="text-xs text-zinc-500">
            {selectedParticipants.length + guests.length} selecionados
          </span>
        </div>

        {profiles.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {profiles.map((profile) => {
              const selected = selectedParticipants.includes(profile.id);
              return (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => toggleParticipant(profile.id)}
                  className={cn(
                    "flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-xs font-medium transition-colors",
                    selected
                      ? "border-violet-500 bg-violet-500/15 text-zinc-50"
                      : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
                  )}
                >
                  <Avatar className="size-6 border border-zinc-800">
                    <AvatarFallback
                      className={cn(
                        "text-[10px] font-bold",
                        selected
                          ? "bg-violet-500 text-zinc-50"
                          : "bg-zinc-800 text-zinc-300"
                      )}
                    >
                      {selected ? (
                        <Check className="size-3" strokeWidth={2.5} />
                      ) : (
                        getInitials(profile.nickname || profile.name)
                      )}
                    </AvatarFallback>
                  </Avatar>
                  <span>{profile.nickname || profile.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Input + Convidado */}
        <div className="flex gap-2">
          <Input
            value={guestInput}
            onChange={(e) => setGuestInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddGuest();
              }
            }}
            placeholder="+ Convidado (nome)"
            className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
          />
          <Button
            type="button"
            variant="outline"
            onClick={handleAddGuest}
            className="shrink-0 rounded-xl border-zinc-800 bg-zinc-950 text-zinc-200 hover:bg-zinc-800"
          >
            <Plus className="size-4" strokeWidth={2} />
          </Button>
        </div>

        {guests.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {guests.map((guest) => (
              <span
                key={guest}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800/80 px-3 py-1 text-xs text-zinc-200"
              >
                {guest}
                <button
                  type="button"
                  onClick={() => removeGuest(guest)}
                  aria-label={`Remover ${guest}`}
                  className="text-zinc-400 hover:text-zinc-100"
                >
                  <X className="size-3" strokeWidth={2} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Modo Câmera Descartável */}
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
        <div className="space-y-1">
          <p className="flex items-center gap-2 text-sm font-medium text-zinc-100">
            <Camera className="size-4 text-violet-400" strokeWidth={1.75} />
            Modo Câmera Descartável
          </p>
          <p className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Clock className="size-3.5 text-zinc-500" strokeWidth={1.75} />
            As fotos só são reveladas no dia seguinte às 12:00.
          </p>
        </div>
        <Switch
          checked={disposableCamera}
          onCheckedChange={setDisposableCamera}
          aria-label="Ativar Modo Câmera Descartável"
        />
      </div>

      <Button
        type="submit"
        disabled={isPending}
        className={cn(
          "h-12 w-full rounded-2xl text-sm font-semibold text-zinc-50",
          eventType === "trip"
            ? "bg-sky-500 hover:bg-sky-600"
            : "bg-violet-500 hover:bg-violet-600"
        )}
      >
        {isPending ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" />
            Salvando...
          </>
        ) : isEditing ? (
          <>
            <Check className="mr-2 size-4" strokeWidth={2} />
            Salvar alterações
          </>
        ) : eventType === "trip" ? (
          <>
            <Plane className="mr-2 size-4" strokeWidth={1.75} />
            Criar Viagem
          </>
        ) : (
          <>
            <Sparkles className="mr-2 size-4" strokeWidth={1.75} />
            Criar Rolê
          </>
        )}
      </Button>
    </form>
  );
}
