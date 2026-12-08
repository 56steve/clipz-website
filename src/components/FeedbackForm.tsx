"use client";

import { useId, useState, type FormEvent } from "react";
import {
  FEEDBACK_KINDS,
  FEEDBACK_KIND_LABELS,
  FEEDBACK_LIMITS,
  parseFeedback,
  type FeedbackKind,
} from "@/lib/feedback";

type Status =
  | { state: "idle" }
  | { state: "sending" }
  | { state: "sent" }
  | { state: "error"; message: string };

const FIELD_CLASS =
  "w-full rounded-xl border border-[var(--border)] bg-white/[0.04] px-4 py-3 text-[1rem] text-text placeholder:text-faint transition-colors focus:border-violet focus:outline-none";

const OFFLINE_ERROR = "Couldn't send that. Check your connection and try again.";

async function readError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: unknown };
    if (typeof data.error === "string") return data.error;
  } catch {
    // The server answered with something other than JSON.
  }
  return "Couldn't send that. Please try again in a moment.";
}

export function FeedbackForm() {
  const id = useId();
  const [kind, setKind] = useState<FeedbackKind>("idea");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<Status>({ state: "idle" });

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const parsed = parseFeedback({ kind, message, email });
    if (!parsed.ok) {
      setStatus({ state: "error", message: parsed.error });
      return;
    }

    setStatus({ state: "sending" });
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...parsed.value, website }),
      });
      if (!res.ok) {
        setStatus({ state: "error", message: await readError(res) });
        return;
      }
      setMessage("");
      setStatus({ state: "sent" });
    } catch {
      setStatus({ state: "error", message: OFFLINE_ERROR });
    }
  };

  if (status.state === "sent") {
    return (
      <div
        role="status"
        className="flex flex-col items-center gap-4 rounded-2xl border border-[var(--border)] bg-white/[0.03] p-6"
      >
        <p className="text-[1.125rem]">Thanks, your message is on its way.</p>
        <button
          type="button"
          onClick={() => setStatus({ state: "idle" })}
          className="btn-depth-soft inline-flex min-h-11 items-center px-5 text-[0.875rem] font-medium"
        >
          Send another
        </button>
      </div>
    );
  }

  const sending = status.state === "sending";

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <fieldset className="flex justify-center gap-2">
        <legend className="sr-only">Type of feedback</legend>
        {FEEDBACK_KINDS.map((value) => (
          <label
            key={value}
            className="cursor-pointer rounded-full border border-[var(--border)] px-4 py-2 text-[0.875rem] text-muted transition-colors hover:text-text has-[:checked]:border-violet has-[:checked]:bg-violet/15 has-[:checked]:text-text has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-violet"
          >
            <input
              type="radio"
              name={`${id}-kind`}
              value={value}
              checked={kind === value}
              onChange={() => setKind(value)}
              className="sr-only"
            />
            {FEEDBACK_KIND_LABELS[value]}
          </label>
        ))}
      </fieldset>

      <label htmlFor={`${id}-message`} className="sr-only">
        Your message
      </label>
      <textarea
        id={`${id}-message`}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        maxLength={FEEDBACK_LIMITS.messageMax}
        rows={4}
        required
        placeholder="What happened, or what would you like Clipz to do?"
        className={`${FIELD_CLASS} resize-y`}
      />

      {/* Honeypot for bots; hidden from people and assistive technology. */}
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor={`${id}-email`} className="sr-only">
          Your email (optional)
        </label>
        <input
          id={`${id}-email`}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          maxLength={FEEDBACK_LIMITS.emailMax}
          autoComplete="email"
          placeholder="Email (optional, if you want a reply)"
          className={`${FIELD_CLASS} sm:flex-1`}
        />
        <button
          type="submit"
          disabled={sending}
          className="btn-depth inline-flex min-h-12 items-center justify-center px-6 text-[0.875rem] font-medium disabled:opacity-60"
        >
          {sending ? "Sending…" : "Send feedback"}
        </button>
      </div>

      <p role="alert" className="min-h-5 text-[0.875rem] text-amber">
        {status.state === "error" ? status.message : ""}
      </p>
    </form>
  );
}
