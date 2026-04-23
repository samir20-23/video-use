"use client";

import { useState, useEffect, useCallback } from "react";
import { 
  FolderOpen, 
  RefreshCcw, 
  Play, 
  Mic, 
  Box, 
  Scissors, 
  Video,
  ChevronRight,
  Settings,
  AlertCircle,
  Code
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { FileBrowser } from "@/components/FileBrowser";
import { ProcessLog } from "@/components/ProcessLog";
import { TranscriptView } from "@/components/TranscriptView";
import { EDLEditor } from "@/components/EDLEditor";

interface ProjectStatus {
  path: string;
  videoCount: number;
  videos: any[];
  hasEditDir: boolean;
  hasPackedTranscript: boolean;
  hasEDL: boolean;
  hasPreview: boolean;
  hasFinal: boolean;
}

export default function Home() {
  const [projectPath, setProjectPath] = useState("");
  const [status, setStatus] = useState<ProjectStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"inventory" | "transcript" | "edl" | "render">("inventory");
  const [transcriptContent, setTranscriptContent] = useState("");
  const [edlContent, setEdlContent] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [apiKeyStatus, setApiKeyStatus] = useState<{hasElevenLabsKey: boolean, maskedKey: string} | null>(null);

  const fetchApiKeyStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/settings");
      const data = await res.json();
      setApiKeyStatus(data);
    } catch (err) {
      console.error("Error fetching API key status:", err);
    }
  }, []);

  useEffect(() => {
    fetchApiKeyStatus();
  }, [fetchApiKeyStatus]);

  const saveApiKey = async () => {
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ elevenLabsKey: apiKeyInput }),
      });
      if (res.ok) {
        setApiKeyInput("");
        fetchApiKeyStatus();
        setShowSettings(false);
      }
    } catch (err) {
      console.error("Error saving API key:", err);
    }
  };

  const fetchStatus = useCallback(async (path: string) => {
    if (!path) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/project?path=${encodeURIComponent(path)}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setStatus(data);
      setError(null);
    } catch (err: any) {
      setError(err.message);
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchFile = async (fileName: string) => {
    if (!status) return "";
    try {
      const filePath = `${status.path}/edit/${fileName}`;
      const res = await fetch(`/api/files?path=${encodeURIComponent(filePath)}`);
      const data = await res.json();
      return data.content || "";
    } catch (err) {
      console.error(`Error fetching ${fileName}:`, err);
      return "";
    }
  };

  const saveFile = async (fileName: string, content: string) => {
    if (!status) return;
    try {
      const filePath = `${status.path}/edit/${fileName}`;
      const res = await fetch("/api/files", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: filePath, content }),
      });
      const data = await res.json();
      if (data.success) {
        fetchStatus(projectPath);
      }
    } catch (err) {
      console.error(`Error saving ${fileName}:`, err);
    }
  };

  useEffect(() => {
    if (activeTab === "transcript" && status?.hasPackedTranscript) {
      fetchFile("takes_packed.md").then(setTranscriptContent);
    } else if (activeTab === "edl" && status?.hasEDL) {
      fetchFile("edl.json").then(setEdlContent);
    }
  }, [activeTab, status]);

  const runProcess = async (command: string, args: string[] = []) => {
    if (!status) return;
    setIsProcessing(true);
    setLogs([]);
    setActiveTab("inventory"); // Switch to inventory to see logs better or stay put? Let's show logs overlay.
    
    try {
      const res = await fetch("/api/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command, projectPath: status.path, args }),
      });

      const reader = res.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n\n");
        
        lines.forEach(line => {
          if (line.startsWith("data: ")) {
            setLogs(prev => [...prev, { type: "stdout", message: line.replace("data: ", "") }]);
          } else if (line.startsWith("error: ")) {
            setLogs(prev => [...prev, { type: "stderr", message: line.replace("error: ", "") }]);
          } else if (line.startsWith("event: close")) {
             setIsProcessing(false);
             fetchStatus(projectPath);
          }
        });
      }
    } catch (err: any) {
      setLogs(prev => [...prev, { type: "error", message: err.message }]);
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground bg-gradient-main flex flex-col">
      {/* Header */}
      <header className="border-b border-white/5 bg-black/20 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center shadow-lg shadow-primary/20">
              <Video className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">Video Use <span className="text-primary">Studio</span></h1>
              <p className="text-[10px] text-zinc-500 font-medium uppercase tracking-widest leading-none">AI-Native Video Editing</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex bg-zinc-900/50 p-1 rounded-lg border border-zinc-800">
              <input
                type="text"
                value={projectPath}
                onChange={(e) => setProjectPath(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && fetchStatus(projectPath)}
                placeholder="Paste project directory path..."
                className="bg-transparent border-none outline-none text-xs px-3 w-64 text-zinc-300 placeholder:text-zinc-600"
              />
              <button 
                onClick={() => fetchStatus(projectPath)}
                disabled={loading || !projectPath}
                className="p-1.5 hover:bg-zinc-800 rounded-md transition-colors text-zinc-400 hover:text-primary disabled:opacity-50"
              >
                <FolderOpen className="w-4 h-4" />
              </button>
            </div>
            <button 
              onClick={() => setShowSettings(true)}
              className="p-2 hover:bg-white/5 rounded-full text-zinc-400 transition-colors relative"
            >
              <Settings className="w-5 h-5" />
              {!apiKeyStatus?.hasElevenLabsKey && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-6 grid grid-cols-12 gap-6">
        {/* Sidebar Controls */}
        <aside className="col-span-3 space-y-6">
          <div className="glass rounded-2xl p-5 space-y-4">
            <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">Pipeline</h2>
            
            <div className="space-y-2">
              <button 
                onClick={() => {
                  if (!apiKeyStatus?.hasElevenLabsKey) {
                     setShowSettings(true);
                     return;
                  }
                  runProcess("transcribe")
                }}
                disabled={!status || isProcessing}
                className={`w-full flex items-center gap-3 p-3 rounded-xl bg-zinc-900/50 hover:bg-primary/10 hover:text-primary transition-all group disabled:opacity-50 border border-zinc-800 ${!apiKeyStatus?.hasElevenLabsKey ? "ring-1 ring-red-500/50" : ""}`}
              >
                <div className="p-2 rounded-lg bg-zinc-800 group-hover:bg-primary/20 transition-colors">
                  <Mic className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold">Transcribe</p>
                  <p className={`text-[10px] ${!apiKeyStatus?.hasElevenLabsKey ? "text-red-400" : "text-zinc-500 group-hover:text-primary/70"}`}>
                    {!apiKeyStatus?.hasElevenLabsKey ? "Missing API Key" : "Batch Scribe ASR"}
                  </p>
                </div>
                <ChevronRight className="w-3 h-3 ml-auto opacity-30" />
              </button>

              <button 
                onClick={() => runProcess("pack")}
                disabled={!status || isProcessing}
                className="w-full flex items-center gap-3 p-3 rounded-xl bg-zinc-900/50 hover:bg-primary/10 hover:text-primary transition-all group disabled:opacity-50 border border-zinc-800"
              >
                <div className="p-2 rounded-lg bg-zinc-800 group-hover:bg-primary/20 transition-colors">
                  <Box className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold">Pack</p>
                  <p className="text-[10px] text-zinc-500 group-hover:text-primary/70">Flatten transcripts</p>
                </div>
                <ChevronRight className="w-3 h-3 ml-auto opacity-30" />
              </button>

              <button 
                onClick={() => runProcess("render", ["--preview"])}
                disabled={!status?.hasEDL || isProcessing}
                className="w-full flex items-center gap-3 p-3 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all group disabled:opacity-50 shadow-lg shadow-primary/10"
              >
                <div className="p-2 rounded-lg bg-black/10">
                  <Play className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold">Render Preview</p>
                  <p className="text-[10px] opacity-70">720p Fast Draft</p>
                </div>
                <ChevronRight className="w-3 h-3 ml-auto opacity-50" />
              </button>
            </div>
          </div>

          {/* Project Info */}
          <AnimatePresence>
            {status && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">Project Info</h2>
                  <button onClick={() => fetchStatus(projectPath)} className="text-zinc-500 hover:text-zinc-300">
                    <RefreshCcw className="w-3 h-3" />
                  </button>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-500">Source Files</span>
                    <span className="font-mono text-zinc-300">{status.videoCount}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-500">Packed</span>
                    <span className={status.hasPackedTranscript ? "text-emerald-400" : "text-zinc-600"}>
                      {status.hasPackedTranscript ? "Ready" : "None"}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-500">EDL</span>
                    <span className={status.hasEDL ? "text-emerald-400" : "text-zinc-600"}>
                      {status.hasEDL ? "Found" : "Missing"}
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </aside>

        {/* Content Area */}
        <section className="col-span-9 flex flex-col gap-6">
          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}

          {!status && !loading && (
            <div className="flex-1 glass rounded-2xl flex flex-col items-center justify-center p-12 text-center animate-fade-in">
              <div className="w-16 h-16 bg-zinc-900 rounded-2xl flex items-center justify-center mb-6 shadow-inner">
                <FolderOpen className="w-8 h-8 text-primary/50" />
              </div>
              <h2 className="text-xl font-bold mb-2">Welcome to Video Use Studio</h2>
              <p className="text-zinc-500 text-sm max-w-md mb-10 leading-relaxed">
                Transform raw footage into professional edits using the AI-native pipeline. 
                Follow these steps to get started:
              </p>
              
              <div className="grid grid-cols-3 gap-4 w-full max-w-2xl mb-12">
                <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-2">
                  <div className="text-primary font-bold text-lg">01</div>
                  <p className="text-xs font-bold">Set Path</p>
                  <p className="text-[10px] text-zinc-500">Enter the absolute path to your source video folder.</p>
                </div>
                <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-2">
                  <div className="text-primary font-bold text-lg">02</div>
                  <p className="text-xs font-bold">Process</p>
                  <p className="text-[10px] text-zinc-500">Transcribe audio and pack transcripts for editing.</p>
                </div>
                <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-2">
                  <div className="text-primary font-bold text-lg">03</div>
                  <p className="text-xs font-bold">Edit & Render</p>
                  <p className="text-[10px] text-zinc-500">Define your EDL and render the final masterpiece.</p>
                </div>
              </div>

              <button 
                onClick={() => {
                  const example = "/home/devgenius/Main-Dev/TOOLS_GIT/video-use/example_project";
                  setProjectPath(example);
                  fetchStatus(example);
                }}
                className="group flex items-center gap-2 px-6 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all"
              >
                <span className="text-sm font-medium text-zinc-300">Try with example project</span>
                <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          )}

          {status && (
            <>
              {/* Tabs */}
              <div className="flex gap-1 p-1 bg-zinc-900/50 rounded-xl border border-zinc-800 w-fit">
                {[
                  { id: "inventory", label: "Inventory", icon: Scissors },
                  { id: "transcript", label: "Transcript", icon: Mic },
                  { id: "edl", label: "EDL", icon: Code },
                  { id: "render", label: "Render", icon: Video }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`
                      flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all
                      ${activeTab === tab.id 
                        ? "bg-zinc-800 text-white shadow-sm" 
                        : "text-zinc-500 hover:text-zinc-300 hover:bg-white/5"}
                    `}
                  >
                    <tab.icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              <div className="flex-1 min-h-[500px]">
                <AnimatePresence mode="wait">
                  {activeTab === "inventory" && (
                    <motion.div
                      key="inventory"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="h-full grid grid-cols-2 gap-6"
                    >
                      <div className="flex flex-col gap-6">
                        <div className="glass rounded-2xl p-6">
                          <FileBrowser videos={status.videos} />
                        </div>
                      </div>
                      <div className="h-full">
                        <ProcessLog logs={logs} isProcessing={isProcessing} />
                      </div>
                    </motion.div>
                  )}

                  {activeTab === "transcript" && (
                    <motion.div
                      key="transcript"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="h-full"
                    >
                      <TranscriptView content={transcriptContent} />
                    </motion.div>
                  )}

                  {activeTab === "edl" && (
                    <motion.div
                      key="edl"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="h-full"
                    >
                      <EDLEditor 
                        content={edlContent} 
                        onSave={(content) => saveFile("edl.json", content)} 
                      />
                    </motion.div>
                  )}

                  {activeTab === "render" && (
                    <motion.div
                      key="render"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="h-full flex flex-col gap-6"
                    >
                      <div className="glass rounded-2xl p-6 flex flex-col items-center justify-center min-h-[300px]">
                         {status.hasPreview ? (
                            <div className="w-full space-y-4">
                               <div className="aspect-video w-full bg-black rounded-lg overflow-hidden border border-zinc-800 shadow-2xl">
                                  <video 
                                    src={`/api/files?path=${encodeURIComponent(status.path + "/edit/preview.mp4")}`} 
                                    controls 
                                    className="w-full h-full"
                                  />
                               </div>
                               <div className="flex justify-between items-center">
                                  <div>
                                     <h3 className="text-sm font-bold">Preview Rendered</h3>
                                     <p className="text-[10px] text-zinc-500 uppercase tracking-widest">ready for review</p>
                                  </div>
                                  <button 
                                    onClick={() => runProcess("render")}
                                    className="px-4 py-2 bg-emerald-500 text-black text-xs font-bold rounded-lg hover:bg-emerald-400 transition-colors"
                                  >
                                    Final High-Quality Export
                                  </button>
                               </div>
                            </div>
                         ) : (
                            <div className="text-center">
                               <div className="w-12 h-12 bg-zinc-900 rounded-xl flex items-center justify-center mx-auto mb-4">
                                  <Video className="w-6 h-6 text-zinc-700" />
                               </div>
                               <p className="text-sm text-zinc-500">No preview rendered yet.</p>
                               <button 
                                  onClick={() => runProcess("render", ["--preview"])}
                                  className="mt-4 text-xs text-primary hover:underline"
                                >
                                  Trigger Draft Render
                               </button>
                            </div>
                         )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              {/* Settings Modal */}
              <AnimatePresence>
                {showSettings && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-6"
                  >
                    <motion.div
                      initial={{ scale: 0.95, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.95, opacity: 0 }}
                      className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl"
                    >
                      <div className="flex items-center justify-between p-4 border-b border-zinc-800 bg-zinc-900/50">
                        <div className="flex items-center gap-2">
                          <Settings className="w-5 h-5 text-zinc-400" />
                          <h3 className="font-bold">Settings</h3>
                        </div>
                        <button onClick={() => setShowSettings(false)} className="text-zinc-500 hover:text-white">
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                      <div className="p-6 space-y-4">
                        <div>
                          <label className="block text-xs font-semibold text-zinc-400 mb-2">ElevenLabs API Key</label>
                          <input
                            type="password"
                            placeholder={apiKeyStatus?.hasElevenLabsKey ? apiKeyStatus.maskedKey : "sk_..."}
                            value={apiKeyInput}
                            onChange={(e) => setApiKeyInput(e.target.value)}
                            className="w-full bg-black/50 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-300 focus:outline-none focus:border-primary/50"
                          />
                          <p className="mt-2 text-[10px] text-zinc-500">
                            Required for the "Transcribe" step. Your key is saved locally in `.env`.
                          </p>
                        </div>
                        <div className="flex justify-end pt-4">
                          <button
                            onClick={saveApiKey}
                            disabled={!apiKeyInput}
                            className="px-4 py-2 bg-primary text-primary-foreground text-sm font-bold rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors"
                          >
                            Save Settings
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

            </>
          )}
        </section>
      </main>

      <footer className="border-t border-white/5 py-4 px-6 bg-black/20 text-center">
        <p className="text-[10px] text-zinc-600 font-medium uppercase tracking-[0.2em]">
          Video Use Framework &bull; Built with Next.js &bull; &copy; 2026
        </p>
      </footer>
    </div>
  );
}
