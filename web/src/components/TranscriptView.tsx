"use client";

import { FileText } from "lucide-react";

interface TranscriptViewProps {
  content: string;
}

export function TranscriptView({ content }: TranscriptViewProps) {
  if (!content) return null;

  return (
    <div className="flex flex-col h-full glass rounded-xl overflow-hidden border-zinc-800">
      <div className="flex items-center gap-2 px-4 py-2 border-b border-zinc-800 bg-zinc-900/50">
        <FileText className="w-4 h-4 text-zinc-400" />
        <span className="text-xs font-medium text-zinc-400">Packed Transcript (takes_packed.md)</span>
      </div>
      <div className="flex-1 p-6 overflow-y-auto bg-black/20 prose prose-invert prose-sm max-w-none">
        <pre className="whitespace-pre-wrap break-words bg-transparent !p-0 !m-0 !border-0 text-zinc-300">
          {content}
        </pre>
      </div>
    </div>
  );
}
