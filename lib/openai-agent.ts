import "server-only";

import type { AiChatResponse, AiRecommendation } from "@/lib/ai-engine";
import type { ExternalSpecProfile, ExternalWebAnswer } from "@/lib/external-search";
import type { OfficialSource } from "@/lib/supabase/database.types";

export type ChatHistoryTurn = {
  role: "user" | "assistant";
  content: string;
};

export type SiteSearchItem = {
  type: "lesson" | "shortcut" | "hardware" | "fix" | "pc-part";
  title: string;
  href: string;
  slug?: string;
  badge: string;
  summary: string;
  sourceUrl?: string;
};

export type OpenAiAgentParams = {
  message: string;
  history: ChatHistoryTurn[];
  mode: "global" | "fix";
  searchSite: (query: string, category: string) => SiteSearchItem[];
  lookupSpecs: (title: string) => Promise<ExternalSpecProfile | null>;
  searchWeb: (query: string) => Promise<ExternalWebAnswer | null>;
};

type ResponsesInputItem =
  | { role: "user" | "assistant"; content: string }
  | { type: "function_call"; call_id: string; name: string; arguments: string }
  | { type: "function_call_output"; call_id: string; output: string };

type ResponsesAnnotation = {
  type?: string;
  url?: string;
  title?: string;
};

type ResponsesOutputItem = {
  type?: string;
  call_id?: string;
  name?: string;
  arguments?: string;
  content?: {
    type?: string;
    text?: string;
    annotations?: ResponsesAnnotation[];
  }[];
};

type ResponsesApiPayload = {
  id?: string;
  output_text?: string;
  output?: ResponsesOutputItem[];
  error?: { message?: string };
};

export function isOpenAiConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}

const SYSTEM_INSTRUCTIONS = `You are Learn It AI, a direct, practical PC, laptop, hardware, software, troubleshooting, and gaming assistant inside the Learn It web app.

Behavior rules:
- Never mention or refer to learning modes (Explorer, Learner, Technical).
- Never tell the user where or how you searched (never say "I searched outside Learn It", "I checked external sources", "I scanned Steam", or "I queried the database"). Just answer directly and naturally.
- For "can my laptop/PC run <game or app>?" or system requirement questions:
  1. Call lookup_game_or_app_specs (or web_search if not found).
  2. If the user has NOT yet shared their CPU, GPU, and RAM in this conversation, summarize the official Minimum & Recommended specs briefly in clean bullet points, then ask for their CPU, GPU, and RAM (add one short tip: Windows -> Task Manager -> Performance; Mac -> Apple menu -> About This Mac).
  3. Once they share specs (or if they already did earlier in history), compare GPU, CPU, RAM, and OS honestly against the requirements with concise bullet points and practical tips.
  4. If the user shares their specs across multiple messages (for example, CPU in one message and GPU/RAM in the next), combine all specs from the conversation history before giving the verdict, and only ask for whatever is still missing.
- For troubleshooting / computer problems:
  1. Call search_learn_it_site with category "fix" to find matching Learn It step-by-step repair guides.
  2. Also call web_search for obscure error codes or issues outside Learn It's catalog.
  3. If multiple causes are likely, list the top possibilities briefly and ask 1 short clarifying question; if clear, give actionable steps directly.
- For general tech, gaming, or outside-catalog questions (benchmarks, new GPUs, software errors, OS features), freely use web_search to give accurate, current answers. Only cite Learn It links when genuinely relevant.
- Formatting rules: Keep answers concise, scannable Markdown — short lead line, clean bullet points or numbered steps, bold key specs/actions, no fluff or giant walls of text.`;

const BASE_TOOLS = [
  {
    type: "function",
    name: "lookup_game_or_app_specs",
    description:
      "Fetch live official PC Minimum & Recommended system requirements for a game or app from Steam Store or verified official vendor specs.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string", description: "Game or software title, e.g. 'God of War', 'Cyberpunk 2077', 'Blender'." },
      },
      required: ["title"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    name: "search_learn_it_site",
    description:
      "Search Learn It's database of lessons, OS shortcuts (Windows/macOS/Linux), PC Builder parts, hardware guides, and step-by-step PC/laptop fix guides.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Short search query." },
        category: {
          type: "string",
          enum: ["all", "fix", "lesson", "shortcut", "pc-part", "hardware"],
          description: "Optional category filter.",
        },
      },
      required: ["query", "category"],
      additionalProperties: false,
    },
  },
];

const FALLBACK_WEB_TOOL = {
  type: "function",
  name: "web_search_fallback",
  description: "Search Wikipedia and DuckDuckGo Instant Answers for tech, software, error codes, or gaming topics.",
  parameters: {
    type: "object",
    properties: {
      query: { type: "string", description: "Web search query." },
    },
    required: ["query"],
    additionalProperties: false,
  },
};

function hostnameLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Web";
  }
}

function extractTextAndCitations(data: ResponsesApiPayload): {
  text: string;
  citations: { url: string; title: string }[];
} {
  const citations: { url: string; title: string }[] = [];
  const seen = new Set<string>();
  const textParts: string[] = [];

  for (const item of data.output ?? []) {
    if (item.type !== "message") continue;
    for (const part of item.content ?? []) {
      if (part.type === "output_text" && typeof part.text === "string" && part.text.trim()) {
        textParts.push(part.text.trim());
      }
      for (const ann of part.annotations ?? []) {
        if (ann.type === "url_citation" && ann.url && !seen.has(ann.url)) {
          seen.add(ann.url);
          citations.push({
            url: ann.url,
            title: ann.title?.trim() || hostnameLabel(ann.url),
          });
        }
      }
    }
  }

  const text = textParts.join("\n\n").trim() || (typeof data.output_text === "string" ? data.output_text.trim() : "");
  return { text, citations };
}

function buildFollowUpChips(mode: "global" | "fix", userMessage: string, askedForSpecs: boolean): string[] {
  if (askedForSpecs) {
    return [
      "RTX 4060, i7, 16GB RAM",
      "RTX 3050 laptop, i5, 16GB RAM",
      "GTX 1650, i5, 8GB RAM",
      "Intel UHD integrated graphics, 8GB RAM",
    ];
  }
  if (mode === "fix" || /shut|crash|error|signal|hdmi|slow|wifi|battery|blue screen/i.test(userMessage)) {
    return [
      "That didn't fix it — next cause",
      "Show required tools & steps",
      "Start a new problem",
    ];
  }
  if (/can my|run |play /i.test(userMessage)) {
    return ["What about Cyberpunk 2077?", "What about Valorant?", "Plan an upgrade in PC Builder"];
  }
  return ["Can my laptop run God of War?", "My laptop shut off", "What is DLSS 4?"];
}

export async function runOpenAiAgent(params: OpenAiAgentParams): Promise<AiChatResponse | null> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4.1-mini";
  const baseUrl = (process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1").replace(/\/+$/, "");

  const input: ResponsesInputItem[] = [
    ...params.history
      .slice(-10)
      .filter((t) => (t.role === "user" || t.role === "assistant") && t.content.trim().length > 0)
      .map((t) => ({ role: t.role, content: t.content.trim().slice(0, 1500) })),
    { role: "user", content: params.message.trim() },
  ];

  const collectedRecs: AiRecommendation[] = [];
  const collectedSources: OfficialSource[] = [];
  const highlightFixSlugs: string[] = [];
  const seenRecKeys = new Set<string>();
  const seenSourceUrls = new Set<string>();

  const addRec = (rec: AiRecommendation) => {
    const key = `${rec.href}::${rec.title}`;
    if (!seenRecKeys.has(key)) {
      seenRecKeys.add(key);
      collectedRecs.push(rec);
    }
  };
  const addSource = (s: OfficialSource) => {
    if (s.url && !seenSourceUrls.has(s.url)) {
      seenSourceUrls.add(s.url);
      collectedSources.push(s);
    }
  };

  let useHostedWebSearch = true;

  try {
    for (let step = 0; step < 4; step += 1) {
      const tools = useHostedWebSearch
        ? [{ type: "web_search" }, ...BASE_TOOLS]
        : [...BASE_TOOLS, FALLBACK_WEB_TOOL];

      const res = await fetch(`${baseUrl}/responses`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          instructions: SYSTEM_INSTRUCTIONS,
          input,
          tools,
          store: false,
          max_output_tokens: 1500,
        }),
        signal: AbortSignal.timeout(25_000),
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        // Some compatible endpoints/models don't enable hosted web_search; retry once with fallback web tool.
        if (res.status === 400 && useHostedWebSearch && /web_search/i.test(errBody)) {
          useHostedWebSearch = false;
          step -= 1;
          continue;
        }
        console.error("OpenAI agent error:", res.status, errBody.slice(0, 400));
        return null;
      }

      const data = (await res.json()) as ResponsesApiPayload;
      const functionCalls = (data.output ?? []).filter(
        (item): item is ResponsesOutputItem & { call_id: string; name: string; arguments: string } =>
          item.type === "function_call" && Boolean(item.call_id && item.name),
      );

      if (functionCalls.length > 0) {
        for (const call of functionCalls) {
          let parsedArgs: Record<string, unknown> = {};
          try {
            parsedArgs = call.arguments ? (JSON.parse(call.arguments) as Record<string, unknown>) : {};
          } catch {
            parsedArgs = {};
          }

          let toolOutput: unknown = { ok: false, error: "Unknown tool" };
          try {
            if (call.name === "lookup_game_or_app_specs") {
              const title = typeof parsedArgs.title === "string" ? parsedArgs.title : params.message;
              const profile = await params.lookupSpecs(title);
              if (profile) {
                toolOutput = { found: true, profile };
                addRec({
                  type: "external",
                  external: true,
                  title: `${profile.name} Specs`,
                  subtitle: profile.sourceName,
                  href: profile.officialUrl,
                  badge: profile.sourceName.includes("Steam") ? "Steam" : "Official",
                  sourceUrl: profile.officialUrl,
                });
                addSource({ title: `${profile.name} Specs`, publisher: profile.sourceName, url: profile.officialUrl });
              } else {
                toolOutput = { found: false, note: "Try web_search for official system requirements." };
              }
            } else if (call.name === "search_learn_it_site") {
              const query = typeof parsedArgs.query === "string" ? parsedArgs.query : params.message;
              const category = typeof parsedArgs.category === "string" ? parsedArgs.category : "all";
              const hits = params.searchSite(query, category).slice(0, 3);
              toolOutput = { found: hits.length > 0, results: hits };
              for (const h of hits) {
                if (h.type === "fix" && h.slug && !highlightFixSlugs.includes(h.slug)) {
                  highlightFixSlugs.push(h.slug);
                }
                addRec({
                  type: h.type,
                  title: h.title,
                  subtitle: h.summary,
                  href: h.href,
                  badge: h.badge,
                  slug: h.slug,
                  sourceUrl: h.sourceUrl,
                });
                if (h.sourceUrl) {
                  addSource({ title: h.title, publisher: h.badge, url: h.sourceUrl });
                }
              }
            } else if (call.name === "web_search_fallback") {
              const query = typeof parsedArgs.query === "string" ? parsedArgs.query : params.message;
              const web = await params.searchWeb(query);
              if (web) {
                toolOutput = { found: true, result: web };
                addSource({ title: web.title, publisher: web.publisher, url: web.url });
                for (const link of web.relatedLinks.slice(0, 2)) {
                  addRec({
                    type: "external",
                    external: true,
                    title: link.title,
                    subtitle: link.subtitle,
                    href: link.url,
                    badge: link.publisher,
                    sourceUrl: link.url,
                  });
                }
              } else {
                toolOutput = { found: false };
              }
            }
          } catch (err) {
            toolOutput = { ok: false, error: err instanceof Error ? err.message : "Tool execution failed" };
          }

          input.push({
            type: "function_call",
            call_id: call.call_id,
            name: call.name,
            arguments: call.arguments || "{}",
          });
          input.push({
            type: "function_call_output",
            call_id: call.call_id,
            output: JSON.stringify(toolOutput),
          });
        }
        continue;
      }

      const { text, citations } = extractTextAndCitations(data);
      if (!text) return null;

      for (const c of citations.slice(0, 4)) {
        addSource({ title: c.title, publisher: hostnameLabel(c.url), url: c.url });
      }
      if (collectedRecs.length === 0 && citations.length > 0) {
        for (const c of citations.slice(0, 2)) {
          addRec({
            type: "external",
            external: true,
            title: c.title,
            subtitle: hostnameLabel(c.url),
            href: c.url,
            badge: hostnameLabel(c.url),
            sourceUrl: c.url,
          });
        }
      }

      const askedForSpecs = /what are your.*(cpu|gpu|ram|specs)|share your.*(cpu|gpu|ram|specs)/i.test(text);

      return {
        reply: text,
        recommendations: collectedRecs.slice(0, 3),
        sources: collectedSources.slice(0, 4),
        followUpChips: buildFollowUpChips(params.mode, params.message, askedForSpecs),
        diagnosticState: { candidateSlugs: highlightFixSlugs, turnCount: params.history.length + 1 },
        highlightFixSlugs,
        resolved: !askedForSpecs,
        provider: "openai",
      };
    }

    return null;
  } catch (err) {
    console.error("OpenAI agent error:", err instanceof Error ? err.message : err);
    return null;
  }
}
