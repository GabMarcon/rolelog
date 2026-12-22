"use client";

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function PushToggle() {
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    ) {
      return;
    }

    setSupported(true);

    navigator.serviceWorker
      .getRegistration("/sw.js")
      .then((reg) => reg?.pushManager.getSubscription())
      .then((sub) => {
        if (sub) setEnabled(true);
      })
      .catch(() => {});
  }, []);

  const handleToggle = async (next: boolean) => {
    if (!supported || busy) return;
    setBusy(true);

    try {
      if (next) {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          toast.error("Permissão de notificações negada no navegador.");
          setEnabled(false);
          return;
        }

        const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
        if (!vapidKey) {
          toast.error("Chave VAPID pública não configurada.");
          setEnabled(false);
          return;
        }

        const registration = await navigator.serviceWorker.register("/sw.js");
        await navigator.serviceWorker.ready;

        const keyBytes = urlBase64ToUint8Array(vapidKey);
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes.buffer as ArrayBuffer,
        });

        const res = await fetch("/api/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(subscription.toJSON()),
        });

        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new Error(data.error ?? "Erro ao ativar notificações.");
        }

        setEnabled(true);
        toast.success("Notificações ativadas neste dispositivo.");
      } else {
        const reg = await navigator.serviceWorker.getRegistration("/sw.js");
        const sub = await reg?.pushManager.getSubscription();
        if (sub) {
          await fetch("/api/push/subscribe", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: sub.endpoint }),
          });
          await sub.unsubscribe();
        }
        setEnabled(false);
        toast.success("Notificações desativadas.");
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Erro ao configurar notificações.";
      toast.error(msg);
      setEnabled(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
      <div className="flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
          <Bell className="size-5" strokeWidth={1.75} />
        </div>
        <div>
          <p className="text-sm font-semibold text-zinc-100">
            Notificações no Celular
          </p>
          <p className="text-xs text-zinc-400">
            {supported
              ? "Receba alertas de novos rolês, enquetes, pérolas e desafios."
              : "Instale o PWA na tela inicial para ativar notificações."}
          </p>
        </div>
      </div>

      <Switch
        checked={enabled}
        disabled={!supported || busy}
        onCheckedChange={handleToggle}
        aria-label="Ativar notificações no celular"
      />
    </div>
  );
}
