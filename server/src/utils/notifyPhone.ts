import { env } from '../config/env';

const WEBHOOK_TIMEOUT_MS = 4_000;

interface WebhookRequestPayload {
  readonly url: string;
  readonly headers: Record<string, string>;
  readonly body: string;
}

/**
 * Formats an outgoing webhook payload based on the destination provider so a
 * single optional WEBHOOK_URL works with Telegram Bot API, ntfy.sh, Discord,
 * or any generic JSON webhook endpoint without extra dependencies.
 */
function buildWebhookRequest(rawUrl: string, message: string): WebhookRequestPayload {
  const parsed = new URL(rawUrl);
  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname.toLowerCase();

  // Telegram Bot API: https://api.telegram.org/bot<TOKEN>/sendMessage?chat_id=<CHAT_ID>
  if (host === 'api.telegram.org' && path.endsWith('/sendmessage')) {
    const chatId = parsed.searchParams.get('chat_id');
    const cleanUrl = new URL(parsed.origin + parsed.pathname);
    const payload: Record<string, string> = { text: message };
    if (chatId) {
      payload.chat_id = chatId;
    }

    return {
      url: cleanUrl.toString(),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    };
  }

  // Discord Webhook: https://discord.com/api/webhooks/<ID>/<TOKEN>
  if (
    (host === 'discord.com' || host === 'discordapp.com') &&
    path.startsWith('/api/webhooks/')
  ) {
    return {
      url: rawUrl,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: message }),
    };
  }

  // ntfy.sh: https://ntfy.sh/<topic>
  if (host === 'ntfy.sh' || host.endsWith('.ntfy.sh')) {
    return {
      url: rawUrl,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        Title: 'Birthday Sanctuary',
      },
      body: message,
    };
  }

  // Generic JSON webhook fallback
  return {
    url: rawUrl,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: message,
      content: message,
      message,
      timestamp: new Date().toISOString(),
    }),
  };
}

/**
 * Sends a fire-and-forget phone notification via native fetch.
 * Guarantees it never throws or blocks the caller's HTTP response:
 * - No-ops silently if WEBHOOK_URL is unset.
 * - Enforces a strict 4-second AbortSignal timeout.
 * - Catches all network, timeout, and HTTP errors internally.
 */
export async function notifyPhone(message: string): Promise<void> {
  const webhookUrl = env.WEBHOOK_URL;
  if (!webhookUrl) {
    return;
  }

  try {
    const { url, headers, body } = buildWebhookRequest(webhookUrl, message);
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body,
      signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
    });

    if (!response.ok && env.NODE_ENV !== 'test') {
      console.warn(
        `[notifyPhone] Webhook responded with HTTP ${response.status} ${response.statusText}`,
      );
    }
  } catch (error: unknown) {
    if (env.NODE_ENV !== 'test') {
      const reason = error instanceof Error ? error.message : 'Unknown error';
      console.warn(`[notifyPhone] Failed to dispatch notification: ${reason}`);
    }
  }
}
