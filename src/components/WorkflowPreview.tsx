"use client";

interface WorkflowPreviewProps {
  summary: string;
  nodeCount: number;
}

export default function WorkflowPreview({
  summary,
  nodeCount,
}: WorkflowPreviewProps) {
  return (
    <div className="mx-4 my-3 bg-gray-800/50 border border-gray-700 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-2 h-2 bg-emerald-400 rounded-full" />
        <span className="text-emerald-400 text-sm font-medium">
          Workflow gegenereerd
        </span>
        <span className="text-gray-500 text-xs">
          ({nodeCount} nodes)
        </span>
      </div>
      <div className="text-gray-300 text-sm leading-relaxed whitespace-pre-line">
        {summary}
      </div>
    </div>
  );
}
