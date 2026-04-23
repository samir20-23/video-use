"use client";

import { FileVideo, CheckCircle2, Circle } from "lucide-react";
import { motion } from "framer-motion";

interface VideoFile {
  name: string;
  path: string;
  hasTranscript: boolean;
}

interface FileBrowserProps {
  videos: VideoFile[];
}

export function FileBrowser({ videos }: FileBrowserProps) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-zinc-400 uppercase tracking-wider px-2">Source Videos</h3>
      <div className="grid gap-2">
        {videos.map((video, idx) => (
          <motion.div
            key={video.name}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="flex items-center justify-between p-3 rounded-lg glass hover:bg-white/5 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded bg-zinc-800 group-hover:bg-primary/20 transition-colors">
                <FileVideo className="w-4 h-4 text-primary" />
              </div>
              <span className="text-sm font-medium truncate max-w-[200px]">{video.name}</span>
            </div>
            <div className="flex items-center gap-2">
              {video.hasTranscript ? (
                <div className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Transcribed</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-xs text-zinc-500 bg-zinc-500/10 px-2 py-0.5 rounded-full">
                  <Circle className="w-3 h-3" />
                  <span>Pending</span>
                </div>
              )}
            </div>
          </motion.div>
        ))}
        {videos.length === 0 && (
          <div className="text-center py-8 text-zinc-500 text-sm">
            No videos found in this directory.
          </div>
        )}
      </div>
    </div>
  );
}
