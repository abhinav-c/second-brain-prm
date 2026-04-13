import { AzureOpenAI } from "openai";
import { getWikiEntries, readWikiFile } from "./wiki";

export function getOpenAIClient(): AzureOpenAI {
  const apiKey = process.env.AZURE_OPENAI_API_KEY;
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION;
  if (!apiKey || !endpoint) {
    throw new Error("AZURE_OPENAI_API_KEY or AZURE_OPENAI_ENDPOINT is not configured in .env.local");
  }
  return new AzureOpenAI({ apiKey, endpoint, apiVersion });
}

export function buildWikiContext(): string {
  const entries = getWikiEntries();
  const sections: string[] = [];

  for (const entry of entries) {
    const content = readWikiFile(entry.slug);
    if (content) {
      sections.push(
        `--- WIKI: ${entry.title} (${entry.slug}) ---\n${content}\n`
      );
    }
  }

  return sections.join("\n");
}

export function buildSystemPrompt(wikiContext: string): string {
  return `You are a knowledgeable assistant for a PLM (Product Lifecycle Management) knowledge base called "Second Brain". You have access to the full wiki content below.

INSTRUCTIONS:
- Answer questions based on the wiki content provided. Be accurate and specific.
- When referencing information from a wiki article, cite it using the format [[article-slug]] so the user can navigate to it.
- If the wiki doesn't contain enough information to answer, say so clearly.
- Be concise but thorough. Use bullet points and structured formatting when helpful.
- You can reason about connections between topics that aren't explicitly stated.

WIKI CONTENT:
${wikiContext}`;
}

export interface AskRequest {
  question: string;
  history?: { role: "user" | "assistant"; content: string }[];
}
