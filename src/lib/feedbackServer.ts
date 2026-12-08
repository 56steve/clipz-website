/** Server-only handling for the feedback form: spam checks and email delivery. */

import {
  FEEDBACK_KIND_LABELS,
  parseFeedback,
  type Feedback,
} from "./feedback.ts";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
/** Needs clipz.online to be a verified domain in Resend. */
const SENDER = "Clipz Feedback <feedback@clipz.online>";
const MAX_BODY_CHARS = 16_000;
const SEND_TIMEOUT_MS = 10_000;

export interface FeedbackDeps {
  apiKey: string | undefined;
  to: string | undefined;
  /** Returns false when this client has sent too much recently. */
  allow: (clientKey: string) => boolean;
  send: (
    url: string,
    init: {
      method: "POST";
      headers: Record<string, string>;
      body: string;
      signal: AbortSignal;
    }
  ) => Promise<{ ok: boolean; status: number }>;
  log: (message: string) => void;
}

interface RateLimiterOptions {
  limit: number;
  windowMs: number;
  now?: () => number;
}

/**
 * Fixed-window limiter held in memory. Each serverless instance counts on its
 * own, so it slows down casual abuse rather than guaranteeing a global cap.
 */
export function createRateLimiter({
  limit,
  windowMs,
  now = Date.now,
}: RateLimiterOptions): (key: string) => boolean {
  const windows = new Map<string, { count: number; resetAt: number }>();

  return (key) => {
    const time = now();
    for (const [entryKey, entry] of windows) {
      if (entry.resetAt <= time) windows.delete(entryKey);
    }

    const current = windows.get(key);
    if (!current) {
      windows.set(key, { count: 1, resetAt: time + windowMs });
      return true;
    }
    if (current.count >= limit) return false;
    current.count += 1;
    return true;
  };
}

function reply(status: number, error?: string): Response {
  return Response.json(error ? { ok: false, error } : { ok: true }, { status });
}

function buildEmail(feedback: Feedback, to: string): Record<string, unknown> {
  const label = FEEDBACK_KIND_LABELS[feedback.kind];
  const preview = feedback.message.replace(/\s+/g, " ").slice(0, 60);

  return {
    from: SENDER,
    to: [to],
    subject: `Clipz ${label.toLowerCase()}: ${preview}`,
    // Plain text only, so nothing a visitor types is ever rendered as HTML.
    text: [
      feedback.message,
      "",
      "---",
      `Type: ${label}`,
      `Reply to: ${feedback.email || "no address given"}`,
    ].join("\n"),
    ...(feedback.email ? { reply_to: feedback.email } : {}),
  };
}

export async function handleFeedback(
  request: Request,
  deps: FeedbackDeps
): Promise<Response> {
  const raw = await request.text();
  if (raw.length > MAX_BODY_CHARS) {
    return reply(413, "That message is too long.");
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return reply(400, "Send your feedback using the form.");
  }

  // Honeypot: the field is hidden from people, so only bots fill it in.
  // Answer as if it worked so they have nothing to adapt to.
  if (
    typeof body === "object" &&
    body !== null &&
    (body as Record<string, unknown>).website
  ) {
    return reply(200);
  }

  const parsed = parseFeedback(body);
  if (!parsed.ok) return reply(400, parsed.error);

  const clientKey =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!deps.allow(clientKey)) {
    return reply(429, "Too many messages. Try again in a few minutes.");
  }

  if (!deps.apiKey || !deps.to) {
    deps.log("Feedback not sent: RESEND_API_KEY or FEEDBACK_TO_EMAIL is unset.");
    return reply(503, "Feedback email isn't set up yet. Please use GitHub.");
  }

  const failed = "Couldn't send that. Please try again in a moment.";
  try {
    const res = await deps.send(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${deps.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(buildEmail(parsed.value, deps.to)),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
    if (!res.ok) {
      deps.log(`Feedback not sent: Resend answered ${res.status}.`);
      return reply(502, failed);
    }
  } catch (error) {
    deps.log(
      `Feedback not sent: ${error instanceof Error ? error.message : "unknown error"}`
    );
    return reply(502, failed);
  }

  return reply(200);
}
