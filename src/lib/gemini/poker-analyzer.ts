import { genai, VISION_MODEL } from "./client";
import {
  TABLE_STAGES,
  type PokerPlayer,
  type PokerTableState,
  type TableStage,
} from "@/types/poker";

export const POKER_SYSTEM_INSTRUCTION = `You are a poker table state extraction engine.

Analyze the screenshot and return ONLY valid JSON.

Extract:
- players
- player chip counts
- current bets
- dealer position
- pot size
- community cards
- visible hole cards
- active player
- table stage

Table stage must be one of:
preflop
flop
turn
river
showdown

If a value cannot be determined, return null.

Do not return markdown.
Do not return explanations.
Return JSON only.

Output shape:
{
  "players": [
    { "name": string|null, "chips": number|null, "currentBet": number|null, "isDealer": boolean|null, "isActive": boolean|null }
  ],
  "pot": number|null,
  "communityCards": string[],
  "holeCards": string[],
  "stage": "preflop"|"flop"|"turn"|"river"|"showdown"|null,
  "confidence": number
}

Cards use rank+suit shorthand: ranks 2-9, T, J, Q, K, A; suits s/h/d/c (e.g. "Ah", "Td", "7c").
"confidence" is a number between 0 and 1 representing your overall certainty.`;

export class PokerAnalysisError extends Error {
  readonly raw?: string;
  constructor(message: string, raw?: string) {
    super(message);
    this.name = "PokerAnalysisError";
    this.raw = raw;
  }
}

const DATA_URL_PREFIX = /^data:image\/(png|jpe?g|webp);base64,/i;

export function stripDataUrlPrefix(input: string): {
  mimeType: string;
  data: string;
} {
  const match = input.match(DATA_URL_PREFIX);
  if (match) {
    const subtype = match[1].toLowerCase();
    const mimeType = subtype === "jpg" ? "image/jpeg" : `image/${subtype}`;
    return { mimeType, data: input.replace(DATA_URL_PREFIX, "") };
  }
  return { mimeType: "image/png", data: input };
}

export function extractJson(text: string): string {
  let cleaned = text.trim();

  const fenceMatch = cleaned.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  } else {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  }

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }
  return cleaned;
}

export function safeParseTableState(text: string): PokerTableState {
  const json = extractJson(text);
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (err) {
    throw new PokerAnalysisError(
      `Model output was not valid JSON: ${(err as Error).message}`,
      text,
    );
  }
  if (!parsed || typeof parsed !== "object") {
    throw new PokerAnalysisError("Model output was not a JSON object.", text);
  }
  return coerceTableState(parsed as Record<string, unknown>);
}

function coerceTableState(obj: Record<string, unknown>): PokerTableState {
  const stage = coerceStage(obj.stage);
  return {
    players: coercePlayers(obj.players),
    pot: coerceNumber(obj.pot),
    communityCards: coerceStringArray(obj.communityCards),
    holeCards: coerceStringArray(obj.holeCards),
    stage,
    confidence: coerceNumber(obj.confidence),
  };
}

function coercePlayers(value: unknown): PokerPlayer[] {
  if (!Array.isArray(value)) return [];
  return value.map((raw): PokerPlayer => {
    const p = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    return {
      name: coerceString(p.name),
      chips: coerceNumber(p.chips),
      currentBet: coerceNumber(p.currentBet),
      isDealer: coerceBoolean(p.isDealer),
      isActive: coerceBoolean(p.isActive),
    };
  });
}

function coerceStage(value: unknown): TableStage | null {
  if (typeof value !== "string") return null;
  const lower = value.toLowerCase();
  return (TABLE_STAGES as readonly string[]).includes(lower)
    ? (lower as TableStage)
    : null;
}

function coerceNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function coerceString(value: unknown): string | null {
  if (typeof value === "string" && value.trim() !== "") return value.trim();
  return null;
}

function coerceBoolean(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  return null;
}

function coerceStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string" && v.trim() !== "");
}

export async function analyzePokerScreenshot(
  imageBase64: string,
): Promise<PokerTableState> {
  const { mimeType, data } = stripDataUrlPrefix(imageBase64);

  const result = await genai().models.generateContent({
    model: VISION_MODEL,
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: { mimeType, data } },
          { text: "Extract the current poker table state from this screenshot." },
        ],
      },
    ],
    config: {
      systemInstruction: { parts: [{ text: POKER_SYSTEM_INSTRUCTION }] },
      responseMimeType: "application/json",
      temperature: 0.1,
    },
  });

  const text = result.text ?? "";
  if (!text.trim()) {
    throw new PokerAnalysisError("Model returned an empty response.");
  }
  return safeParseTableState(text);
}
