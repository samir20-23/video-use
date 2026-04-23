import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const VIDEO_EXTS = new Set([".mp4", ".MP4", ".mov", ".MOV", ".mkv", ".MKV", ".avi", ".AVI", ".m4v"]);

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectPath = searchParams.get("path");

  if (!projectPath) {
    return NextResponse.json({ error: "Path is required" }, { status: 400 });
  }

  try {
    const resolvedPath = path.resolve(projectPath);
    if (!fs.existsSync(resolvedPath) || !fs.lstatSync(resolvedPath).isDirectory()) {
      return NextResponse.json({ error: "Invalid directory" }, { status: 400 });
    }

    const editDir = path.join(resolvedPath, "edit");
    const transcriptsDir = path.join(editDir, "transcripts");

    const files = fs.readdirSync(resolvedPath);
    const videos = files
      .filter((f) => VIDEO_EXTS.has(path.extname(f)))
      .map((f) => {
        const transcriptPath = path.join(transcriptsDir, `${path.parse(f).name}.json`);
        return {
          name: f,
          path: path.join(resolvedPath, f),
          hasTranscript: fs.existsSync(transcriptPath),
        };
      });

    const status = {
      path: resolvedPath,
      videoCount: videos.length,
      videos,
      hasEditDir: fs.existsSync(editDir),
      hasPackedTranscript: fs.existsSync(path.join(editDir, "takes_packed.md")),
      hasEDL: fs.existsSync(path.join(editDir, "edl.json")),
      hasPreview: fs.existsSync(path.join(editDir, "preview.mp4")),
      hasFinal: fs.existsSync(path.join(editDir, "final.mp4")),
    };

    return NextResponse.json(status);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
