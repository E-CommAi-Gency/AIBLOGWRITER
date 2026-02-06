"use client";

import { useState } from "react";

interface EmailModalProps {
  onSubmit: (email: string) => void;
  onDownload: () => void;
  onClose: () => void;
  sending: boolean;
}

export default function EmailModal({
  onSubmit,
  onDownload,
  onClose,
  sending,
}: EmailModalProps) {
  const [email, setEmail] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      onSubmit(email.trim());
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-md shadow-2xl">
        <h2 className="text-xl font-bold text-white mb-2">
          Workflow is gegenereerd!
        </h2>
        <p className="text-gray-400 text-sm mb-6">
          Vul je e-mailadres in om de n8n workflow JSON te ontvangen, of download
          het bestand direct.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-300 mb-1.5"
            >
              E-mailadres
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jouw@email.nl"
              required
              className="w-full bg-gray-800 text-gray-100 rounded-xl px-4 py-3 text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={sending || !email.trim()}
              className="flex-1 bg-brand-600 hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl px-4 py-3 text-sm font-medium transition-colors"
            >
              {sending ? "Versturen..." : "Verstuur per e-mail"}
            </button>
            <button
              type="button"
              onClick={onDownload}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl px-4 py-3 text-sm font-medium transition-colors"
            >
              Download JSON
            </button>
          </div>
        </form>

        <button
          onClick={onClose}
          className="mt-4 w-full text-gray-500 hover:text-gray-300 text-sm transition-colors"
        >
          Annuleren
        </button>
      </div>
    </div>
  );
}
