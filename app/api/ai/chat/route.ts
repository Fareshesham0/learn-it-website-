import { NextResponse } from "next/server";
import { runLearnItAi, type AiChatRequest } from "@/lib/ai-engine";

export async function POST(request: Request) {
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

    const result = await runLearnItAi({
      message,
      mode,
      learningMode,
      diagnosticState: body.diagnosticState ?? null,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("AI chat route error:", err);
    return NextResponse.json(
      { error: "The assistant could not query the knowledge base right now. Please try again." },
      { status: 500 },
    );
  }
}
