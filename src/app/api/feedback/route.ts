import { createRateLimiter, handleFeedback } from "@/lib/feedbackServer";

const allow = createRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 });

export async function POST(request: Request): Promise<Response> {
  return handleFeedback(request, {
    apiKey: process.env.RESEND_API_KEY,
    to: process.env.FEEDBACK_TO_EMAIL,
    allow,
    send: (url, init) => fetch(url, init),
    log: (message) => console.error(message),
  });
}
