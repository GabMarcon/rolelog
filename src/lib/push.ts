import * as webpush from "web-push";
import { createClient as createSupabaseAdmin } from "@supabase/supabase-js";

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
};

let vapidConfigured = false;

function ensureVapid(): boolean {
  if (vapidConfigured) return true;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;

  if (!publicKey || !privateKey) {
    return false;
  }

  webpush.setVapidDetails(
    "mailto:rolelog@local.app",
    publicKey,
    privateKey
  );
  vapidConfigured = true;
  return true;
}

export async function sendPushToGroup(
  excludeUserId: string,
  payload: PushPayload
): Promise<void> {
  try {
    if (!ensureVapid()) return;

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey || serviceKey === "COLE_SUA_SERVICE_ROLE_KEY_AQUI") {
      return;
    }

    const admin = createSupabaseAdmin(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: subscriptions, error } = await admin
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth, user_id")
      .neq("user_id", excludeUserId);

    if (error || !subscriptions || subscriptions.length === 0) {
      return;
    }

    const bodyJson = JSON.stringify({
      title: payload.title,
      body: payload.body,
      url: payload.url ?? "/",
    });

    await Promise.allSettled(
      subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.p256dh,
                auth: sub.auth,
              },
            },
            bodyJson
          );
        } catch (err: unknown) {
          const statusCode =
            typeof err === "object" && err !== null && "statusCode" in err
              ? Number((err as { statusCode?: number }).statusCode)
              : 0;
          if (statusCode === 410 || statusCode === 404) {
            await admin
              .from("push_subscriptions")
              .delete()
              .eq("id", sub.id);
          }
        }
      })
    );
  } catch (err) {
    console.error("[sendPushToGroup] erro ao disparar notificações:", err);
  }
}

export async function sendPushToUser(
  targetUserId: string,
  payload: PushPayload
): Promise<{ sent: number }> {
  try {
    if (!ensureVapid()) return { sent: 0 };

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey || serviceKey === "COLE_SUA_SERVICE_ROLE_KEY_AQUI") {
      return { sent: 0 };
    }

    const admin = createSupabaseAdmin(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: subscriptions, error } = await admin
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .eq("user_id", targetUserId);

    if (error || !subscriptions || subscriptions.length === 0) {
      return { sent: 0 };
    }

    const bodyJson = JSON.stringify({
      title: payload.title,
      body: payload.body,
      url: payload.url ?? "/",
    });

    let sent = 0;
    await Promise.allSettled(
      subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.p256dh,
                auth: sub.auth,
              },
            },
            bodyJson
          );
          sent += 1;
        } catch (err: unknown) {
          const statusCode =
            typeof err === "object" && err !== null && "statusCode" in err
              ? Number((err as { statusCode?: number }).statusCode)
              : 0;
          if (statusCode === 410 || statusCode === 404) {
            await admin
              .from("push_subscriptions")
              .delete()
              .eq("id", sub.id);
          }
        }
      })
    );

    return { sent };
  } catch (err) {
    console.error("[sendPushToUser] erro ao disparar notificação:", err);
    return { sent: 0 };
  }
}
