import assert from "node:assert/strict";
import { test } from "node:test";
import { FEEDBACK_LIMITS, parseFeedback } from "../src/lib/feedback.ts";
import {
  createRateLimiter,
  handleFeedback,
  type FeedbackDeps,
} from "../src/lib/feedbackServer.ts";

interface SentMail {
  url: string;
  body: Record<string, unknown>;
}

function makeDeps(
  overrides: Partial<FeedbackDeps> = {}
): FeedbackDeps & { sent: SentMail[] } {
  const sent: SentMail[] = [];
  return {
    sent,
    apiKey: "test-key",
    to: "owner@example.test",
    allow: () => true,
    send: async (url, init) => {
      sent.push({ url, body: JSON.parse(init.body) });
      return { ok: true, status: 200 };
    },
    log: () => {},
    ...overrides,
  };
}

function post(body: unknown, raw = false): Request {
  return new Request("http://localhost/api/feedback", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": "203.0.113.7, 10.0.0.1",
    },
    body: raw ? String(body) : JSON.stringify(body),
  });
}

const VALID = { kind: "bug", message: "The notch does not open.", email: "" };

test("parseFeedback accepts a valid message and trims it", () => {
  const result = parseFeedback({
    kind: "idea",
    message: "  Add folders please.  ",
    email: " me@example.test ",
  });
  assert.deepEqual(result, {
    ok: true,
    value: {
      kind: "idea",
      message: "Add folders please.",
      email: "me@example.test",
    },
  });
});

test("parseFeedback rejects bad input", () => {
  const cases: unknown[] = [
    null,
    "text",
    { ...VALID, kind: "spam" },
    { ...VALID, message: "short" },
    { ...VALID, message: "x".repeat(FEEDBACK_LIMITS.messageMax + 1) },
    { ...VALID, email: "not-an-email" },
    { ...VALID, email: "a@b.co\r\nBcc: x@y.co" },
  ];
  for (const input of cases) {
    assert.equal(parseFeedback(input).ok, false, JSON.stringify(input));
  }
});

test("sends one email with reply_to when an address is given", async () => {
  const deps = makeDeps();
  const res = await handleFeedback(
    post({ ...VALID, email: "me@example.test" }),
    deps
  );
  assert.equal(res.status, 200);
  assert.equal(deps.sent.length, 1);
  assert.equal(deps.sent[0].url, "https://api.resend.com/emails");
  assert.deepEqual(deps.sent[0].body.to, ["owner@example.test"]);
  assert.equal(deps.sent[0].body.reply_to, "me@example.test");
  assert.match(String(deps.sent[0].body.text), /The notch does not open\./);
});

test("omits reply_to without an address", async () => {
  const deps = makeDeps();
  await handleFeedback(post(VALID), deps);
  assert.equal("reply_to" in deps.sent[0].body, false);
});

test("honeypot submissions succeed silently and send nothing", async () => {
  const deps = makeDeps();
  const res = await handleFeedback(
    post({ ...VALID, website: "http://spam.test" }),
    deps
  );
  assert.equal(res.status, 200);
  assert.equal(deps.sent.length, 0);
});

test("maps failures to status codes", async () => {
  const invalid = await handleFeedback(post("{", true), makeDeps());
  assert.equal(invalid.status, 400);

  const huge = await handleFeedback(post("x".repeat(20_000), true), makeDeps());
  assert.equal(huge.status, 413);

  const limited = await handleFeedback(
    post(VALID),
    makeDeps({ allow: () => false })
  );
  assert.equal(limited.status, 429);

  const unset = await handleFeedback(
    post(VALID),
    makeDeps({ apiKey: undefined })
  );
  assert.equal(unset.status, 503);

  const rejected = await handleFeedback(
    post(VALID),
    makeDeps({ send: async () => ({ ok: false, status: 403 }) })
  );
  assert.equal(rejected.status, 502);

  const offline = await handleFeedback(
    post(VALID),
    makeDeps({
      send: async () => {
        throw new Error("network down");
      },
    })
  );
  assert.equal(offline.status, 502);
});

test("rate limiter keys on the first forwarded address", async () => {
  const keys: string[] = [];
  await handleFeedback(
    post(VALID),
    makeDeps({
      allow: (key) => {
        keys.push(key);
        return true;
      },
    })
  );
  assert.deepEqual(keys, ["203.0.113.7"]);
});

test("createRateLimiter blocks after the limit and resets after the window", () => {
  let now = 0;
  const allow = createRateLimiter({ limit: 2, windowMs: 1000, now: () => now });
  assert.equal(allow("a"), true);
  assert.equal(allow("a"), true);
  assert.equal(allow("a"), false);
  assert.equal(allow("b"), true);
  now = 1001;
  assert.equal(allow("a"), true);
});
