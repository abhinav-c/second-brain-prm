import { NextRequest } from "next/server";
import {
  getOpenAIClient,
  buildWikiContext,
  buildSystemPrompt,
  type AskRequest,
} from "@/lib/ai";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as AskRequest;
    const { question, history } = body;

    if (!question || question.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: "No question provided" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Limit question length
    if (question.length > 4000) {
      return new Response(
        JSON.stringify({ error: "Question too long (max 4000 chars)" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const client = getOpenAIClient();
    const wikiContext = buildWikiContext();
    const systemPrompt = buildSystemPrompt(wikiContext);

    const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
      { role: "system", content: systemPrompt },
    ];

    // Add conversation history (limit to last 10 exchanges)
    if (history) {
      const recentHistory = history.slice(-20);
      for (const msg of recentHistory) {
        messages.push({ role: msg.role, content: msg.content });
      }
    }

    messages.push({ role: "user", content: question });

    const stream = await client.chat.completions.create({
      model: process.env.AZURE_OPENAI_DEPLOYMENT || "gpt-5",
      messages,
      stream: true,
      temperature: 0.3,
      max_tokens: 16000,
    });

    // Return as SSE stream
    const encoder = new TextEncoder();
    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content;
            if (content) {
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ content })}\n\n`)
              );
            }
          }
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Stream error";
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ error: message })}\n\n`
            )
          );
          controller.close();
        }
      },
    });

    return new Response(readableStream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
