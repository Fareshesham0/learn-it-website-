import { NextResponse } from "next/server";
import { runLearnItAi, type AiChatRequest } from "@/lib/ai-engine";
import { allowBurst, takePaidAiRequest } from "@/lib/ai-quota";

export async function POST(request: Request) {
  if (!allowBurst(request)) {
    return NextResponse.json(
      { error: "You're sending messages very quickly. Wait a minute, then try again." },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  try {
    const body = (await request.json()) as Partial<AiChatRequest>;
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 600) : "";

    if (!message) {
      return NextResponse.json(
        { error: "Please type a question or symptom first." },
        { status: 400 },
      );
    }

    const mode = body.mode === "fix" ? "fix" : "global";
    const learningMode =
      body.learningMode === "Explorer" || body.learningMode === "Technical"
        ? body.learningMode
        : "Learner";

    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const history = rawHistory
      .filter(
        (item): item is { role: "user" | "assistant"; content: string } =>
          Boolean(item) &&
          (item.role === "user" || item.role === "assistant") &&
          typeof item.content === "string" &&
          item.content.trim().length > 0,
      )
      .slice(-12)
      .map((item) => ({
        role: item.role,
        content: item.content.trim().slice(0, 1500),
      }));

    const result = await runLearnItAi(
      { message, mode, learningMode, diagnosticState: body.diagnosticState ?? null, history },
      () => takePaidAiRequest(request),
    );

    return NextResponse.json(result);
  } catch (err) {
    console.error("AI chat route error:", err);
    return NextResponse.json(
      { error: "The assistant could not query the knowledge base right now. Please try again." },
      { status: 500 },
    );
  }
}
