const MODEL = "claude-sonnet-4-6";
const MAX_TOKENS = 1000;
const MAX_BODY_CHARS = 1_500_000;
const MAX_MESSAGES = 20;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return res.status(500).json({ error: "Server not configured" });

  const { system, messages } = req.body || {};
  const validMessages =
    Array.isArray(messages) &&
    messages.length > 0 &&
    messages.length <= MAX_MESSAGES &&
    messages.every(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.length > 0
    );
  if (!validMessages || (system !== undefined && typeof system !== "string")) {
    return res.status(400).json({ error: "Invalid request" });
  }
  if (JSON.stringify({ system, messages }).length > MAX_BODY_CHARS) {
    return res.status(413).json({ error: "Request too large" });
  }

  try {
    const upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({ model: MODEL, max_tokens: MAX_TOKENS, system, messages }),
    });
    const data = await upstream.json();
    return res.status(upstream.status).json(data);
  } catch {
    return res.status(502).json({ error: "Upstream error" });
  }
}
