import { GoogleGenAI } from "@google/genai";

export const PROJECT =
  process.env.GOOGLE_CLOUD_PROJECT ?? "glowing-furnace-430917-f2";
export const LOCATION = process.env.GOOGLE_CLOUD_LOCATION ?? "global";

export const VISION_MODEL = process.env.VISION_MODEL ?? "gemini-3-flash-preview";

let client: GoogleGenAI | null = null;
export function genai(): GoogleGenAI {
  if (!client) {
    client = new GoogleGenAI({
      vertexai: true,
      project: PROJECT,
      location: LOCATION,
    });
  }
  return client;
}
