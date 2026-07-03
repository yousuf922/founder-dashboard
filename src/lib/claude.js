export const CLAUDE_SETTINGS_KEY = "founder-claude-settings";

export function loadClaudeSettings(fallback = {}) {
  try {
    const stored = JSON.parse(
      localStorage.getItem(CLAUDE_SETTINGS_KEY) || "{}",
    );
    return {
      apiKey: String(stored.apiKey || fallback.apiKey || "").trim(),
      model: String(
        stored.model || fallback.model || "claude-haiku-4-5",
      ).trim(),
      connected: Boolean(stored.connected ?? fallback.connected),
    };
  } catch (error) {
    console.error("Unable to read Claude settings", error);
    return {
      apiKey: String(fallback.apiKey || "").trim(),
      model: String(fallback.model || "claude-haiku-4-5").trim(),
      connected: Boolean(fallback.connected),
    };
  }
}

export function saveClaudeSettings(settings = {}) {
  const safe = {
    apiKey: String(settings.apiKey || "").trim(),
    model: String(settings.model || "claude-haiku-4-5").trim(),
    connected: Boolean(settings.connected),
  };
  try {
    localStorage.setItem(CLAUDE_SETTINGS_KEY, JSON.stringify(safe));
  } catch (error) {
    console.error("Unable to save Claude settings", error);
  }
  return safe;
}

async function requestClaude({
  apiKey,
  model,
  question,
  context,
  maxTokens = 350,
}) {
  console.log("requestClaude called with:", {
    hasApiKey: !!apiKey,
    apiKeyLength: apiKey?.length,
    model,
    question,
  });
  if (!apiKey) return { ok: false, error: "missing_key", text: null };
  try {
    console.log("Making request to Anthropic API...");
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model: model || "claude-haiku-4-5",
        max_tokens: maxTokens,
        system:
          "You are a concise, encouraging reflection partner for a solo founder. Use only the supplied activity. Be practical, never grandiose. Reply in 2-4 short paragraphs.",
        messages: [
          {
            role: "user",
            content: `${question}\n\nToday activity:\n${JSON.stringify(context)}`,
          },
        ],
      }),
    });
    console.log("Response status:", response.status, response.statusText);
    if (!response.ok) {
      const errorText = await response.text();
      console.error("Claude API request failed", {
        status: response.status,
        statusText: response.statusText,
        errorText,
      });
      return { ok: false, error: "request_failed", text: null };
    }
    const json = await response.json();
    console.log("Response JSON:", json);
    const text =
      json.content
        ?.map((block) => block.text)
        .filter(Boolean)
        .join("\n") || null;
    return text
      ? { ok: true, error: null, text }
      : { ok: false, error: "empty_response", text: null };
  } catch (error) {
    console.error("Claude API request error", error);
    return { ok: false, error: "network_error", text: null };
  }
}

export async function askClaude(options) {
  const result = await requestClaude(options);
  if (result.ok) return result.text;
  console.error("Claude API call failed:", result.error);
  return null;
}

export async function testClaudeConnection({ apiKey, model }) {
  const result = await requestClaude({
    apiKey,
    model,
    question: "Reply with only: Connected",
    context: {},
    maxTokens: 12,
  });
  return result.ok
    ? { ok: true, message: "Claude connected" }
    : {
        ok: false,
        message:
          result.error === "missing_key"
            ? "Save a Claude API key first."
            : "Claude could not connect. Check the key and model, then try again.",
      };
}

export function automaticAnswer(question = "Summarize my day.", context = {}) {
  const {
    completedTasks = [],
    events = [],
    drafts = [],
    posts = [],
    connections = 0,
    comments = 0,
    streaks = [],
  } = context;
  const base = `Today you completed ${completedTasks.length} task${completedTasks.length === 1 ? "" : "s"}, had ${events.length} calendar event${events.length === 1 ? "" : "s"}, and published ${posts.length} LinkedIn post${posts.length === 1 ? "" : "s"}. You made ${comments} comments and sent ${connections} connections.`;
  const q = String(question || "").toLowerCase();
  if (q.includes("tomorrow") || q.includes("focus"))
    return `${base}\n\nTomorrow, choose one meaningful build outcome first. Then protect a short block for your next LinkedIn draft${drafts.length ? `—you already have ${drafts.length} in progress` : ""}.`;
  if (q.includes("achievement"))
    return completedTasks.length
      ? `Your biggest achievement was moving “${completedTasks[0]}” across the finish line. That is concrete progress, not busywork.`
      : `Your strongest signal was consistency: ${comments} comments and ${connections} connections kept your public momentum alive.`;
  if (q.includes("productive") || q.includes("feedback"))
    return `${base}\n\nThe day looks ${completedTasks.length + posts.length >= 2 ? "focused and productive" : "steady but intentionally light"}. Your current streaks—${streaks.join(", ")}—show where consistency is becoming a system.`;
  return `${base}\n\n${completedTasks.length || posts.length ? "You moved the work forward. Keep tomorrow simple: continue the most important thread." : "A quiet day still gives you information. Make tomorrow’s first action obvious tonight."}`;
}
