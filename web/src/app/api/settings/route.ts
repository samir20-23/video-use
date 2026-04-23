import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const ENV_PATH = path.resolve(process.cwd(), "..", ".env");

export async function GET() {
  try {
    let elevenLabsKey = "";
    if (fs.existsSync(ENV_PATH)) {
      const envContent = fs.readFileSync(ENV_PATH, "utf-8");
      const match = envContent.match(/^ELEVENLABS_API_KEY=(.*)$/m);
      if (match && match[1]) {
        // Just return a masked version to indicate it exists
        elevenLabsKey = "sk_..." + match[1].slice(-4);
      }
    }
    return NextResponse.json({ hasElevenLabsKey: !!elevenLabsKey, maskedKey: elevenLabsKey });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { elevenLabsKey } = await req.json();
    if (typeof elevenLabsKey !== "string") {
      return NextResponse.json({ error: "Invalid key format" }, { status: 400 });
    }

    let envContent = "";
    if (fs.existsSync(ENV_PATH)) {
      envContent = fs.readFileSync(ENV_PATH, "utf-8");
    }

    if (envContent.includes("ELEVENLABS_API_KEY=")) {
      envContent = envContent.replace(/^ELEVENLABS_API_KEY=.*$/m, `ELEVENLABS_API_KEY=${elevenLabsKey.trim()}`);
    } else {
      envContent += `\nELEVENLABS_API_KEY=${elevenLabsKey.trim()}\n`;
    }

    fs.writeFileSync(ENV_PATH, envContent.trim() + "\n", "utf-8");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
