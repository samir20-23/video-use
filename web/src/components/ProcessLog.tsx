"use client";

import { useEffect, useRef } from "react";
import { Terminal } from "lucide-react";

interface LogEntry {
  type: "stdout" | "stderr" | "error" | "info";
  message: string;
}

interface ProcessLogProps {
  logs: LogEntry[];
  isProcessing: boolean;
}

export function ProcessLog({ logs, isProcessing }: ProcessLogProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="flex flex-col h-full glass rounded-xl overflow-hidden border-zinc-800">
      <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 bg-zinc-900/50">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-zinc-400" />
          <span className="text-xs font-medium text-zinc-400">Process Output</span>
        </div>
        {isProcessing && (
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            <span className="text-[10px] text-primary animate-pulse">Running...</span>
          </div>
        )}
      </div>
      <div 
        ref={scrollRef}
        className="flex-1 p-4 overflow-y-auto font-mono text-[11px] leading-relaxed space-y-1 bg-black/40"
      >
        {logs.map((log, i) => (
          <div 
            key={i} 
            className={`
              ${log.type === "stderr" || log.type === "error" ? "text-red-400" : ""}
              ${log.type === "info" ? "text-blue-400" : "text-zinc-300"}
            `}
          >
            <span className="opacity-30 mr-2">[{new Date().toLocaleTimeString([], { hour12: false })}]</span>
            {log.message}
          </div>
        ))}
        {logs.length === 0 && (
          <div className="text-zinc-600 italic">Waiting for process start...</div>
        )}
      </div>
    </div>
  );
}
