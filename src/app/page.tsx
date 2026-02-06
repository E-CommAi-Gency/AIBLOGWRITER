"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { v4 as uuidv4 } from "uuid";
import ChatMessage from "@/components/ChatMessage";
import ChatInput from "@/components/ChatInput";
import TypingIndicator from "@/components/TypingIndicator";
import EmailModal from "@/components/EmailModal";
import WorkflowPreview from "@/components/WorkflowPreview";
import { Message } from "@/lib/types";

type AppPhase = "chat" | "generating" | "complete";

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [phase, setPhase] = useState<AppPhase>("chat");
  const [intakeComplete, setIntakeComplete] = useState(false);
  const [workflow, setWorkflow] = useState<object | null>(null);
  const [summary, setSummary] = useState("");
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Send initial greeting
  const initChat = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [] }),
      });
      const data = await res.json();
      if (data.message) {
        setMessages([
          {
            id: uuidv4(),
            role: "assistant",
            content: data.message,
            timestamp: new Date(),
          },
        ]);
      }
    } catch (error) {
      console.error("Init error:", error);
      setMessages([
        {
          id: uuidv4(),
          role: "assistant",
          content:
            "Welkom! Ik ben je n8n automatiseringsexpert. Vertel me over het proces dat je wilt automatiseren, dan help ik je om de perfecte workflow samen te stellen.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      initChat();
    }
  }, [initChat]);

  const sendMessage = async (content: string) => {
    const userMessage: Message = {
      id: uuidv4(),
      role: "user",
      content,
      timestamp: new Date(),
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = await res.json();

      if (data.error) {
        throw new Error(data.error);
      }

      const assistantMessage: Message = {
        id: uuidv4(),
        role: "assistant",
        content: data.message,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);

      if (data.isComplete) {
        setIntakeComplete(true);
      }
    } catch (error) {
      console.error("Chat error:", error);
      const errorMessage: Message = {
        id: uuidv4(),
        role: "assistant",
        content:
          "Er ging iets mis bij het verwerken van je bericht. Probeer het opnieuw.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const generateWorkflow = async () => {
    setPhase("generating");

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationHistory: messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = await res.json();

      if (data.error) {
        throw new Error(data.error);
      }

      setWorkflow(data.workflow);
      setSummary(data.summary);
      setPhase("complete");
      setShowEmailModal(true);
    } catch (error) {
      console.error("Generate error:", error);
      setPhase("chat");
      const errorMessage: Message = {
        id: uuidv4(),
        role: "assistant",
        content:
          "Er ging iets mis bij het genereren van de workflow. Probeer het opnieuw.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    }
  };

  const handleDownload = () => {
    if (!workflow) return;
    const blob = new Blob([JSON.stringify(workflow, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const name =
      (workflow as { name?: string }).name || "n8n-workflow";
    a.download = `${name.replace(/\s+/g, "-").toLowerCase()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSendEmail = async (email: string) => {
    if (!workflow) return;
    setSendingEmail(true);

    try {
      const res = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, workflow, summary }),
      });

      const data = await res.json();

      if (data.error) {
        throw new Error(data.error);
      }

      setEmailSent(true);
      setShowEmailModal(false);
    } catch (error) {
      console.error("Email error:", error);
      alert("Er ging iets mis bij het versturen van de e-mail. Probeer het opnieuw of download het bestand.");
    } finally {
      setSendingEmail(false);
    }
  };

  const handleReset = () => {
    setMessages([]);
    setPhase("chat");
    setIntakeComplete(false);
    setWorkflow(null);
    setSummary("");
    setShowEmailModal(false);
    setEmailSent(false);
    initializedRef.current = false;
    initChat();
  };

  const nodeCount =
    workflow && typeof workflow === "object" && "nodes" in workflow
      ? (workflow as { nodes: unknown[] }).nodes?.length || 0
      : 0;

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-white">
              n8n Intake Tool
            </h1>
            <p className="text-xs text-gray-500">
              Intelligente workflow automatisering
            </p>
          </div>
          <div className="flex items-center gap-3">
            {phase === "complete" && (
              <button
                onClick={() => setShowEmailModal(true)}
                className="text-sm bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-3 py-1.5 transition-colors"
              >
                Workflow bekijken
              </button>
            )}
            <button
              onClick={handleReset}
              className="text-sm text-gray-500 hover:text-gray-300 transition-colors"
            >
              Nieuw gesprek
            </button>
          </div>
        </div>
      </header>

      {/* Chat area */}
      <main className="flex-1 overflow-y-auto chat-scrollbar">
        <div className="max-w-3xl mx-auto py-4">
          {messages.map((message) => (
            <ChatMessage key={message.id} message={message} />
          ))}

          {isLoading && <TypingIndicator />}

          {phase === "complete" && workflow && (
            <WorkflowPreview summary={summary} nodeCount={nodeCount} />
          )}

          {emailSent && (
            <div className="mx-4 my-3 bg-emerald-900/30 border border-emerald-700/50 rounded-xl p-4 text-emerald-300 text-sm">
              De workflow is succesvol naar je e-mail verzonden!
            </div>
          )}

          <div ref={chatEndRef} />
        </div>
      </main>

      {/* Generate button bar */}
      {intakeComplete && phase === "chat" && (
        <div className="border-t border-gray-800 bg-gray-900 px-4 py-3">
          <div className="max-w-3xl mx-auto">
            <button
              onClick={generateWorkflow}
              className="w-full bg-gradient-to-r from-brand-600 to-emerald-600 hover:from-brand-700 hover:to-emerald-700 text-white rounded-xl px-6 py-3 text-sm font-semibold transition-all shadow-lg shadow-brand-500/20"
            >
              Genereer Workflow
            </button>
          </div>
        </div>
      )}

      {/* Generating state */}
      {phase === "generating" && (
        <div className="border-t border-gray-800 bg-gray-900 px-4 py-3">
          <div className="max-w-3xl mx-auto flex items-center justify-center gap-3 py-2">
            <div className="w-4 h-4 border-2 border-brand-400 border-t-transparent rounded-full animate-spin" />
            <span className="text-gray-400 text-sm">
              Workflow wordt gegenereerd...
            </span>
          </div>
        </div>
      )}

      {/* Input bar */}
      {phase !== "generating" && (
        <ChatInput
          onSend={sendMessage}
          disabled={isLoading}
          placeholder={
            phase === "complete"
              ? "Stel een vervolgvraag..."
              : "Beschrijf je automatiseringsproces..."
          }
        />
      )}

      {/* Email Modal */}
      {showEmailModal && workflow && (
        <EmailModal
          onSubmit={handleSendEmail}
          onDownload={handleDownload}
          onClose={() => setShowEmailModal(false)}
          sending={sendingEmail}
        />
      )}
    </div>
  );
}
