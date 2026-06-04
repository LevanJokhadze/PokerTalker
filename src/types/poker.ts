export type TableStage = "preflop" | "flop" | "turn" | "river" | "showdown";

export const TABLE_STAGES: readonly TableStage[] = [
  "preflop",
  "flop",
  "turn",
  "river",
  "showdown",
] as const;

export interface PokerPlayer {
  name: string | null;
  chips: number | null;
  currentBet: number | null;
  isDealer: boolean | null;
  isActive: boolean | null;
}

export interface PokerTableState {
  players: PokerPlayer[];
  pot: number | null;
  communityCards: string[];
  holeCards: string[];
  stage: TableStage | null;
  confidence: number | null;
}

export interface AnalyzeRequestBody {
  image: string;
}

export type AnalyzeResponse =
  | { ok: true; data: PokerTableState }
  | { ok: false; error: string; raw?: string };
