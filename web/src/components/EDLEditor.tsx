"use client";

import { useState, useEffect } from "react";
import { Code, Save, AlertTriangle, List, Plus, Trash2, SlidersHorizontal } from "lucide-react";

interface EDLEditorProps {
  content: string;
  onSave: (content: string) => void;
}

export function EDLEditor({ content, onSave }: EDLEditorProps) {
  const [code, setCode] = useState(content);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"visual" | "code">("visual");
  const [parsedData, setParsedData] = useState<any>(null);

  useEffect(() => {
    setCode(content);
    try {
      if (content) {
         setParsedData(JSON.parse(content));
         setError(null);
      } else {
         // Default empty EDL
         setParsedData({ version: 1, sources: {}, ranges: [], grade: "none" });
      }
    } catch (e) {
      setViewMode("code"); // Fallback to code if invalid JSON
      setParsedData(null);
    }
  }, [content]);

  const handleSaveCode = () => {
    try {
      const data = JSON.parse(code);
      setParsedData(data);
      setError(null);
      onSave(code);
    } catch (e: any) {
      setError("Invalid JSON format: " + e.message);
    }
  };

  const handleSaveVisual = (newData: any) => {
    setParsedData(newData);
    const newCode = JSON.stringify(newData, null, 2);
    setCode(newCode);
    onSave(newCode);
  };

  const updateRange = (index: number, field: string, value: any) => {
    const newData = { ...parsedData };
    newData.ranges[index] = { ...newData.ranges[index], [field]: value };
    handleSaveVisual(newData);
  };

  const addRange = () => {
    const newData = { ...parsedData };
    if (!newData.ranges) newData.ranges = [];
    newData.ranges.push({ source: "", start: 0, end: 0, beat: "" });
    handleSaveVisual(newData);
  };

  const removeRange = (index: number) => {
    const newData = { ...parsedData };
    newData.ranges.splice(index, 1);
    handleSaveVisual(newData);
  };

  const updateGrade = (grade: string) => {
    const newData = { ...parsedData, grade };
    handleSaveVisual(newData);
  };

  return (
    <div className="flex flex-col h-full glass rounded-xl overflow-hidden border-zinc-800">
      <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 bg-zinc-900/50">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-zinc-400" />
            <span className="text-xs font-medium text-zinc-400">Edit Decision List</span>
          </div>
          <div className="flex items-center bg-black/40 rounded-lg p-0.5 border border-zinc-800">
            <button
               onClick={() => parsedData && setViewMode("visual")}
               className={`px-3 py-1 text-[10px] font-bold rounded-md transition-colors ${viewMode === "visual" ? "bg-zinc-800 text-white" : "text-zinc-500 hover:text-zinc-300"}`}
               disabled={!parsedData}
            >
               Visual
            </button>
            <button
               onClick={() => setViewMode("code")}
               className={`px-3 py-1 text-[10px] font-bold rounded-md transition-colors ${viewMode === "code" ? "bg-zinc-800 text-white" : "text-zinc-500 hover:text-zinc-300"}`}
            >
               Code
            </button>
          </div>
        </div>
        <button
          onClick={() => viewMode === "code" ? handleSaveCode() : handleSaveVisual(parsedData)}
          className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
        >
          <Save className="w-3.5 h-3.5" />
          Save Changes
        </button>
      </div>

      <div className="flex-1 relative bg-black/40 overflow-y-auto">
        {viewMode === "code" ? (
           <>
             <textarea
               value={code}
               onChange={(e) => setCode(e.target.value)}
               className="absolute inset-0 w-full h-full p-6 bg-transparent text-zinc-300 font-mono text-sm outline-none resize-none focus:ring-1 focus:ring-primary/30"
               placeholder='{"version": 1, ...}'
             />
             {error && (
               <div className="absolute bottom-4 left-4 right-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg flex items-start gap-2 text-xs text-red-400 animate-fade-in">
                 <AlertTriangle className="w-4 h-4 shrink-0" />
                 <span>{error}</span>
               </div>
             )}
           </>
        ) : (
           <div className="p-6 space-y-6">
             {/* Grade Selection */}
             <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Global Color Grade</label>
                <select 
                   value={parsedData?.grade || "none"} 
                   onChange={(e) => updateGrade(e.target.value)}
                   className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-300 outline-none focus:border-primary"
                >
                   <option value="none">None (Original)</option>
                   <option value="warm_cinematic">Warm Cinematic</option>
                   <option value="neutral_punch">Neutral Punch</option>
                </select>
             </div>

             {/* Clips List */}
             <div className="space-y-4">
                <div className="flex items-center justify-between">
                   <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Timeline Clips (Ranges)</label>
                   <button 
                     onClick={addRange}
                     className="flex items-center gap-1 text-[10px] text-primary hover:text-primary/80 font-bold bg-primary/10 px-2 py-1 rounded-md"
                   >
                     <Plus className="w-3 h-3" /> Add Clip
                   </button>
                </div>

                <div className="space-y-2">
                   {parsedData?.ranges?.map((range: any, idx: number) => (
                      <div key={idx} className="flex items-start gap-3 p-3 bg-zinc-900/50 border border-zinc-800 rounded-xl group relative">
                         <div className="text-xs font-bold text-zinc-600 mt-2 w-4 text-right">{idx + 1}.</div>
                         <div className="flex-1 grid grid-cols-12 gap-3">
                            <div className="col-span-3">
                               <label className="block text-[9px] text-zinc-500 mb-1">Source</label>
                               <input 
                                 type="text" 
                                 value={range.source || ""} 
                                 onChange={(e) => updateRange(idx, "source", e.target.value)}
                                 placeholder="e.g. video1"
                                 className="w-full bg-black/50 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-300 outline-none focus:border-primary/50"
                               />
                            </div>
                            <div className="col-span-2">
                               <label className="block text-[9px] text-zinc-500 mb-1">Start (s)</label>
                               <input 
                                 type="number" 
                                 step="0.01"
                                 value={range.start || 0} 
                                 onChange={(e) => updateRange(idx, "start", parseFloat(e.target.value) || 0)}
                                 className="w-full bg-black/50 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-300 outline-none focus:border-primary/50"
                               />
                            </div>
                            <div className="col-span-2">
                               <label className="block text-[9px] text-zinc-500 mb-1">End (s)</label>
                               <input 
                                 type="number" 
                                 step="0.01"
                                 value={range.end || 0} 
                                 onChange={(e) => updateRange(idx, "end", parseFloat(e.target.value) || 0)}
                                 className="w-full bg-black/50 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-300 outline-none focus:border-primary/50"
                               />
                            </div>
                            <div className="col-span-5">
                               <label className="block text-[9px] text-zinc-500 mb-1">Beat / Note</label>
                               <input 
                                 type="text" 
                                 value={range.beat || ""} 
                                 onChange={(e) => updateRange(idx, "beat", e.target.value)}
                                 placeholder="e.g. Intro Hook"
                                 className="w-full bg-black/50 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-300 outline-none focus:border-primary/50"
                               />
                            </div>
                         </div>
                         <button 
                           onClick={() => removeRange(idx)}
                           className="p-1.5 text-zinc-600 hover:text-red-400 hover:bg-red-500/10 rounded-md transition-colors mt-4 opacity-0 group-hover:opacity-100"
                         >
                           <Trash2 className="w-3.5 h-3.5" />
                         </button>
                      </div>
                   ))}
                   {(!parsedData?.ranges || parsedData.ranges.length === 0) && (
                      <div className="text-center py-8 text-sm text-zinc-500 border border-dashed border-zinc-800 rounded-xl">
                         No clips added yet. Use the transcript timestamps to build your edit.
                      </div>
                   )}
                </div>
             </div>
           </div>
        )}
      </div>
    </div>
  );
}
