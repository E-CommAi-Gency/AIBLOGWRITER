import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { INTAKE_SYSTEM_PROMPT } from "@/lib/system-prompt";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(request: NextRequest) {
  try {
    const { messages } = await request.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: "Messages array is required" },
        { status: 400 }
      );
    }

    const openaiMessages = [
      { role: "system" as const, content: INTAKE_SYSTEM_PROMPT },
      ...messages.map((msg: { role: string; content: string }) => ({
        role: msg.role as "user" | "assistant",
        content: msg.content,
      })),
    ];

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: openaiMessages,
      temperature: 0.7,
      max_tokens: 1000,
    });

    const responseContent = completion.choices[0]?.message?.content || "";
    const isComplete = responseContent.includes("[INTAKE_COMPLETE]");
    const cleanContent = responseContent.replace("[INTAKE_COMPLETE]", "").trim();

    return NextResponse.json({
      message: cleanContent,
      isComplete,
    });
  } catch (error: unknown) {
    console.error("Chat API error:", error);
    const message =
      error instanceof Error ? error.message : "Er ging iets mis";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
