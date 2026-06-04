import { NextRequest } from "next/server";
import {
  PokerAnalysisError,
  analyzePokerScreenshot,
} from "@/lib/gemini/poker-analyzer";
import type { AnalyzeRequestBody, AnalyzeResponse } from "@/types/poker";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

function json(body: AnalyzeResponse, status: number) {
  return Response.json(body, { status });
}

export async function POST(req: NextRequest) {
  let payload: Partial<AnalyzeRequestBody>;
  try {
    payload = (await req.json()) as Partial<AnalyzeRequestBody>;
  } catch {
    return json({ ok: false, error: "Request body must be JSON." }, 400);
  }

  const image = payload?.image;
  if (typeof image !== "string" || image.trim() === "") {
    return json({ ok: false, error: "Field 'image' is required (base64 PNG)." }, 400);
  }
  if (image.length > MAX_IMAGE_BYTES) {
    return json({ ok: false, error: "Image is too large." }, 413);
  }

  try {
    const data = await analyzePokerScreenshot(image);
    return json({ ok: true, data }, 200);
  } catch (err) {
    if (process.env.NODE_ENV !== "production") {
      console.error("[analyze] Gemini error:", err);
    }
    if (err instanceof PokerAnalysisError) {
      return json({ ok: false, error: err.message, raw: err.raw }, 502);
    }
    const message = err instanceof Error ? err.message : "Unknown error";
    return json({ ok: false, error: message }, 500);
  }
}
