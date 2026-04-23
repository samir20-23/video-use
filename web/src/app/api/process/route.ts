import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import path from "path";

export async function POST(req: NextRequest) {
  const { command, projectPath, args = [] } = await req.json();

  if (!command || !projectPath) {
    return NextResponse.json({ error: "Command and projectPath are required" }, { status: 400 });
  }

  const repoRoot = path.resolve(process.cwd(), "..");
  const helperPath = path.join(repoRoot, "helpers", `${command}.py`);

  // Map commands to their script names
  const commandMap: Record<string, string> = {
    transcribe: "transcribe_batch.py",
    pack: "pack_transcripts.py",
    render: "render.py",
  };

  const scriptName = commandMap[command];
  if (!scriptName) {
    return NextResponse.json({ error: "Invalid command" }, { status: 400 });
  }

  const scriptPath = path.join(repoRoot, "helpers", scriptName);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      const processArgs = [scriptPath, projectPath, ...args];
      console.log(`Running: python3 ${processArgs.join(" ")}`);
      
      const child = spawn("python3", processArgs, {
        cwd: repoRoot,
        env: { ...process.env, PYTHONPATH: repoRoot },
      });

      child.stdout.on("data", (data) => {
        controller.enqueue(encoder.encode(`data: ${data.toString()}\n\n`));
      });

      child.stderr.on("data", (data) => {
        controller.enqueue(encoder.encode(`error: ${data.toString()}\n\n`));
      });

      child.on("close", (code) => {
        controller.enqueue(encoder.encode(`event: close\ndata: ${code}\n\n`));
        controller.close();
      });

      child.on("error", (err) => {
        controller.enqueue(encoder.encode(`error: ${err.message}\n\n`));
        controller.close();
      });
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
