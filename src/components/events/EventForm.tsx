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
  Search,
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
  lat?: number | null;
  lng?: number | null;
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
  prefillTitle,
  prefillLocation,
}: {
  profiles: ProfileSummary[];
  currentUserId: string;
  initialData?: EventFormInitialData;
  prefillTitle?: string;
  prefillLocation?: string;
}) {
  const isEditing = Boolean(initialData);
  const [eventType, setEventType] = useState<EventType>(
    initialData?.event_type ?? "role"
  );
  const [title, setTitle] = useState(initialData?.title ?? prefillTitle ?? "");
  const [eventDate, setEventDate] = useState(
    initialData?.event_date ?? getTodayDateString()
  );
  const [endDate, setEndDate] = useState(initialData?.end_date ?? "");
  const [locationName, setLocationName] = useState(
    initialData?.location_name ?? prefillLocation ?? ""
  );
  const [lat, setLat] = useState<number | null>(initialData?.lat ?? null);
  const [lng, setLng] = useState<number | null>(initialData?.lng ?? null);
  const [searchingLocation, setSearchingLocation] = useState(false);
  const [locationResults, setLocationResults] = useState<
    Array<{ display_name: string; lat: string; lon: string }>
  >([]);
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
  const [formError, setFormError] = useState<string | null>(null);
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

  const handleSearchLocation = async () => {
    const q = locationName.trim();
    if (!q) {
      toast.error("Digite um local ou cidade para buscar no mapa.");
      return;
    }

    setSearchingLocation(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=4&q=${encodeURIComponent(q)}`,
        {
          headers: { Accept: "application/json" },
        }
      );
      if (!res.ok) throw new Error("Falha na busca");
      const data = (await res.json()) as Array<{
        display_name: string;
        lat: string;
        lon: string;
      }>;
      if (data.length === 0) {
        toast.error("Nenhum local encontrado. Você pode salvar sem pino.");
        setLocationResults([]);
      } else {
        setLocationResults(data);
      }
    } catch {
      toast.error("Não foi possível consultar o mapa agora.");
    } finally {
      setSearchingLocation(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedTitle = title.trim();
    const trimmedDate = eventDate.trim();
    const trimmedEndDate = eventType === "trip" ? endDate.trim() : "";

    if (!trimmedTitle) {
      const msg = "Informe um título para o rolê ou viagem.";
      setFormError(msg);
      toast.error(msg);
      document.getElementById("event-title")?.focus();
      return;
    }

    if (!trimmedDate) {
      const msg =
        eventType === "trip"
          ? "Selecione a data de ida da viagem."
          : "Selecione a data do rolê.";
      setFormError(msg);
      toast.error(msg);
      document.getElementById("event-date")?.focus();
      return;
    }

    if (eventType === "trip" && trimmedEndDate && trimmedEndDate < trimmedDate) {
      const msg = "A data de volta não pode ser anterior à data de ida.";
      setFormError(msg);
      toast.error(msg);
      document.getElementById("event-end-date")?.focus();
      return;
    }

    let normalizedSoundtrack = soundtrackUrl.trim();
    if (
      normalizedSoundtrack &&
      !/^https?:\/\//i.test(normalizedSoundtrack)
    ) {
      normalizedSoundtrack = `https://${normalizedSoundtrack}`;
    }

    startTransition(async () => {
      try {
        const payload = {
          event_type: eventType,
          title: trimmedTitle,
          description,
          event_date: trimmedDate,
          end_date: eventType === "trip" ? trimmedEndDate || null : null,
          location_name: locationName,
          lat,
          lng,
          vibe_tags: selectedTags,
          soundtrack_url: normalizedSoundtrack,
          disposable_camera: disposableCamera,
          participant_ids: selectedParticipants,
          guest_names: guests,
        };

        const result = initialData
          ? await updateEventAction(initialData.id, payload)
          : await createEventAction(payload);

        if (result?.error) {
          setFormError(result.error);
          toast.error(result.error);
        }
      } catch (err: unknown) {
        if (
          typeof err === "object" &&
          err !== null &&
          "digest" in err &&
          String((err as { digest?: string }).digest).startsWith(
            "NEXT_REDIRECT"
          )
        ) {
          throw err;
        }
        const msg =
          err instanceof Error
            ? err.message
            : "Erro inesperado ao salvar. Tente novamente.";
        setFormError(msg);
        toast.error(msg);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {/* Seletor destacado: Rolê vs Viagem */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setEventType("role")}
          className={cn(
            "flex flex-col items-center gap-2 rounded-2xl border p-4 text-center transition-all",
            eventType === "role"
              ? "border-pink-500 bg-pink-500/15 text-zinc-50 ring-1 ring-pink-500/40"
              : "border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
          )}
        >
          <Sparkles
            className={cn(
              "size-5",
              eventType === "role" ? "text-pink-400" : "text-zinc-500"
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
          <div className="min-w-0 space-y-1.5">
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
              onChange={(e) => {
                const nextDate = e.target.value;
                setEventDate(nextDate);
                if (endDate && nextDate && endDate < nextDate) {
                  setEndDate(nextDate);
                }
              }}
              required
              className="w-full min-w-0 rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 [color-scheme:dark]"
            />
          </div>

          {eventType === "trip" && (
            <div className="min-w-0 space-y-1.5">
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
                className="w-full min-w-0 rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 [color-scheme:dark]"
              />
            </div>
          )}
        </div>

        {/* Local / Destino + Busca Nominatim */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="event-location"
              className="flex items-center gap-1.5 text-xs font-medium text-zinc-300"
            >
              <MapPin className="size-3.5 text-zinc-400" strokeWidth={1.75} />
              {eventType === "trip" ? "Destino" : "Local"}
            </label>
            {lat !== null && lng !== null && (
              <button
                type="button"
                onClick={() => {
                  setLat(null);
                  setLng(null);
                }}
                className="inline-flex items-center gap-1 text-[11px] text-emerald-400 hover:text-emerald-300"
              >
                <Check className="size-3" strokeWidth={2.5} />
                Pino salvo (limpar)
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <Input
              id="event-location"
              value={locationName}
              onChange={(e) => {
                setLocationName(e.target.value);
                if (locationResults.length > 0) setLocationResults([]);
              }}
              placeholder={
                eventType === "trip"
                  ? "Ex: Praia do Rosa, SC"
                  : "Ex: Bar do Zé, Centro"
              }
              className="rounded-xl border-zinc-800 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500"
            />
            <Button
              type="button"
              variant="outline"
              disabled={searchingLocation}
              onClick={handleSearchLocation}
              aria-label="Buscar coordenadas no mapa"
              title="Buscar no mapa"
              className="shrink-0 rounded-xl border-zinc-800 bg-zinc-950 text-zinc-200 hover:bg-zinc-800"
            >
              {searchingLocation ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Search className="size-4" strokeWidth={1.75} />
              )}
            </Button>
          </div>

          {locationResults.length > 0 && (
            <div className="space-y-1 rounded-xl border border-zinc-800 bg-zinc-950 p-1.5">
              {locationResults.map((item, idx) => (
                <button
                  key={`${item.lat}-${item.lon}-${idx}`}
                  type="button"
                  onClick={() => {
                    const shortLabel = item.display_name
                      .split(",")
                      .slice(0, 2)
                      .join(",")
                      .trim();
                    setLocationName(shortLabel || item.display_name);
                    setLat(Number(item.lat));
                    setLng(Number(item.lon));
                    setLocationResults([]);
                    toast.success("Localização marcada no mapa.");
                  }}
                  className="flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-zinc-300 transition-colors hover:bg-zinc-900 hover:text-zinc-50"
                >
                  <MapPin
                    className="mt-0.5 size-3.5 shrink-0 text-pink-400"
                    strokeWidth={1.75}
                  />
                  <span className="line-clamp-2">{item.display_name}</span>
                </button>
              ))}
            </div>
          )}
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
            type="text"
            inputMode="url"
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
                    ? "border-pink-500 bg-pink-500/20 text-pink-200"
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
                      ? "border-pink-500 bg-pink-500/15 text-zinc-50"
                      : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
                  )}
                >
                  <Avatar className="size-6 border border-zinc-800">
                    <AvatarFallback
                      className={cn(
                        "text-[10px] font-bold",
                        selected
                          ? "bg-pink-500 text-zinc-50"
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
            <Camera className="size-4 text-pink-400" strokeWidth={1.75} />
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

      {formError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200"
        >
          {formError}
        </div>
      )}

      <Button
        type="submit"
        disabled={isPending}
        className={cn(
          "h-12 w-full rounded-2xl text-sm font-semibold text-zinc-50",
          eventType === "trip"
            ? "bg-sky-500 hover:bg-sky-600"
            : "bg-pink-500 hover:bg-pink-600"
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
