import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { WORKFLOW_GENERATION_PROMPT } from "@/lib/system-prompt";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(request: NextRequest) {
  try {
    const { conversationHistory } = await request.json();

    if (!conversationHistory || !Array.isArray(conversationHistory)) {
      return NextResponse.json(
        { error: "Conversation history is required" },
        { status: 400 }
      );
    }

    // Build a summary of the intake from the conversation
    const summaryCompletion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `Analyseer het volgende gesprek en maak een gestructureerde samenvatting van de intake-informatie. Geef de samenvatting in het volgende formaat:

**Proces:** [beschrijving]
**Trigger:** [wat start het proces]
**Apps:** [lijst van apps]
**Stappen:** [genummerde lijst van stappen]
**Foutafhandeling:** [wat moet er gebeuren bij fouten]
**Tone-of-Voice:** [beschrijving van de toon]
**Extra:** [eventuele extra wensen]`,
        },
        ...conversationHistory.map((msg: { role: string; content: string }) => ({
          role: msg.role as "user" | "assistant",
          content: msg.content,
        })),
        {
          role: "user",
          content:
            "Maak nu de gestructureerde samenvatting van alle verzamelde informatie.",
        },
      ],
      temperature: 0.3,
      max_tokens: 1500,
    });

    const summary = summaryCompletion.choices[0]?.message?.content || "";

    // Generate the n8n workflow JSON
    const workflowCompletion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: WORKFLOW_GENERATION_PROMPT,
        },
        {
          role: "user",
          content: `${summary}\n\nGenereer nu de complete n8n workflow JSON. Antwoord ALLEEN met valide JSON, geen uitleg of markdown codeblokken.`,
        },
      ],
      temperature: 0.2,
      max_tokens: 4000,
    });

    let workflowContent =
      workflowCompletion.choices[0]?.message?.content || "{}";

    // Clean up potential markdown code blocks
    workflowContent = workflowContent
      .replace(/```json\n?/g, "")
      .replace(/```\n?/g, "")
      .trim();

    let workflowJson: object;
    try {
      workflowJson = JSON.parse(workflowContent);
    } catch {
      // If parsing fails, wrap in a basic structure
      workflowJson = {
        name: "Gegenereerde Workflow",
        nodes: [],
        connections: {},
        active: false,
        settings: { executionOrder: "v1" },
        error:
          "De workflow JSON kon niet correct worden gegenereerd. Probeer opnieuw.",
      };
    }

    return NextResponse.json({
      workflow: workflowJson,
      summary,
    });
  } catch (error: unknown) {
    console.error("Generate API error:", error);
    const message =
      error instanceof Error ? error.message : "Er ging iets mis";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
