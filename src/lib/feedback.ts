/** Feedback rules shared by the form in the browser and the API route. */

export const FEEDBACK_KINDS = ["bug", "idea", "other"] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

export const FEEDBACK_KIND_LABELS: Record<FeedbackKind, string> = {
  bug: "Bug",
  idea: "Idea",
  other: "Other",
};

export const FEEDBACK_LIMITS = {
  messageMin: 10,
  messageMax: 4000,
  emailMax: 254,
} as const;

export interface Feedback {
  kind: FeedbackKind;
  message: string;
  /** Empty when the sender does not want a reply. */
  email: string;
}

export type FeedbackParseResult =
  | { ok: true; value: Feedback }
  | { ok: false; error: string };

const EMAIL_PATTERN = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/;

function isFeedbackKind(value: unknown): value is FeedbackKind {
  return FEEDBACK_KINDS.some((kind) => kind === value);
}

export function parseFeedback(input: unknown): FeedbackParseResult {
  if (typeof input !== "object" || input === null) {
    return { ok: false, error: "Send your feedback using the form." };
  }
  const { kind, message, email } = input as Record<string, unknown>;

  if (!isFeedbackKind(kind)) {
    return { ok: false, error: "Choose bug, idea or other." };
  }

  const text = typeof message === "string" ? message.trim() : "";
  if (text.length < FEEDBACK_LIMITS.messageMin) {
    return {
      ok: false,
      error: `Write at least ${FEEDBACK_LIMITS.messageMin} characters.`,
    };
  }
  if (text.length > FEEDBACK_LIMITS.messageMax) {
    return {
      ok: false,
      error: `Keep it under ${FEEDBACK_LIMITS.messageMax} characters.`,
    };
  }

  const address = typeof email === "string" ? email.trim() : "";
  if (
    address &&
    (address.length > FEEDBACK_LIMITS.emailMax || !EMAIL_PATTERN.test(address))
  ) {
    return { ok: false, error: "That email address doesn't look right." };
  }

  return { ok: true, value: { kind, message: text, email: address } };
}
